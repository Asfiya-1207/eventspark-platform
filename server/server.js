const express = require("express");
const nodemailer = require("nodemailer");
const cors = require("cors");
const crypto = require("crypto");
const db = require("./db");
require("dotenv").config();
const emailTransporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_APP_PASSWORD,
  },
});

const app = express();

app.use(cors());
app.use(express.json());

function availability(event) {
  if (event.status !== "published") return event.status;

  if (Number(event.available_seats) <= 0) return "full";

  return "available";
}

function eventResponse(event) {
  return {
    ...event,
    availability_status: availability(event),
  };
}

// Health check
app.get("/api/ping", (req, res) => {
  res.json({ message: "EventSpark server responds correctly!" });
});

// List published events
app.get("/api/events", async (req, res) => {
  try {
    const [events] = await db.query(
      `SELECT * FROM events
       WHERE status = 'published'
       ORDER BY event_date ASC`,
    );

    res.json(events.map(eventResponse));
  } catch (error) {
    console.error("List events failed:", error.message);
    res.status(500).json({ error: "Could not load events." });
  }
});

// Get one event
app.get("/api/events/:id", async (req, res) => {
  try {
    const [events] = await db.query("SELECT * FROM events WHERE id = ?", [
      req.params.id,
    ]);

    if (!events.length) {
      return res.status(404).json({ error: "Event not found." });
    }

    res.json(eventResponse(events[0]));
  } catch (error) {
    console.error("Get event failed:", error.message);
    res.status(500).json({ error: "Could not load event." });
  }
});

// Create an event
app.post("/api/events", async (req, res) => {
  const {
    title,
    description,
    category,
    venue,
    city,
    event_date,
    total_seats,
    ticket_price = 0,
    status = "published",
  } = req.body;

  if (
    !title?.trim() ||
    !event_date ||
    !Number.isInteger(Number(total_seats)) ||
    Number(total_seats) < 1 ||
    !Number.isFinite(Number(ticket_price)) ||
    Number(ticket_price) < 0 ||
    !["draft", "published", "cancelled"].includes(status)
  ) {
    return res.status(400).json({
      error:
        "Provide a title, valid date, positive seat count, valid price and status.",
    });
  }

  if (Number.isNaN(Date.parse(event_date))) {
    return res.status(400).json({ error: "Invalid event date." });
  }

  try {
    const [result] = await db.query(
      `INSERT INTO events
       (title, description, category, venue, city, event_date,
        total_seats, available_seats, ticket_price, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title.trim(),
        description || null,
        category || null,
        venue || null,
        city || null,
        event_date,
        Number(total_seats),
        Number(total_seats),
        Number(ticket_price),
        status,
      ],
    );

    const [events] = await db.query("SELECT * FROM events WHERE id = ?", [
      result.insertId,
    ]);

    return res.status(201).json(eventResponse(events[0]));
  } catch (error) {
    console.error("Create event failed:", error.message);
    return res.status(500).json({ error: "Could not create event." });
  }
});

// Create a booking with event-level locking
app.post("/api/events/:id/bookings", async (req, res) => {
  const attendeeName = req.body.attendee_name?.trim();
  const attendeeEmail = req.body.attendee_email?.trim().toLowerCase();
  const seats = Number(req.body.seats ?? 1);

  if (
    !attendeeName ||
    !attendeeEmail ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(attendeeEmail) ||
    !Number.isInteger(seats) ||
    seats < 1 ||
    seats > 2
  ) {
    return res.status(400).json({
      error: "Enter a valid name, email and a seat count of 1 or 2.",
    });
  }

  let connection;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    const [events] = await connection.query(
      "SELECT * FROM events WHERE id = ? FOR UPDATE",
      [req.params.id],
    );

    if (!events.length) {
      await connection.rollback();
      return res.status(404).json({ error: "Event not found." });
    }

    const event = events[0];

    if (event.status !== "published") {
      await connection.rollback();
      return res.status(400).json({
        error: "This event is not open for booking.",
      });
    }

    const [existing] = await connection.query(
      `SELECT COALESCE(SUM(seats), 0) AS total
       FROM bookings
       WHERE event_id = ?
         AND LOWER(attendee_email) = ?
         AND status IN ('confirmed', 'waitlisted')`,
      [event.id, attendeeEmail],
    );

    if (Number(existing[0].total) + seats > 2) {
      await connection.rollback();
      return res.status(409).json({
        error: "Each attendee can reserve a maximum of 2 seats per event.",
      });
    }

    const bookingStatus =
      Number(event.available_seats) >= seats ? "confirmed" : "waitlisted";

    if (bookingStatus === "confirmed") {
      await connection.query(
        `UPDATE events
         SET available_seats = available_seats - ?
         WHERE id = ?`,
        [seats, event.id],
      );
    }

    const bookingReference =
      "ES-" + crypto.randomBytes(6).toString("hex").toUpperCase();

    const [result] = await connection.query(
      `INSERT INTO bookings
       (event_id, attendee_name, attendee_email, seats, status, booking_reference)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        event.id,
        attendeeName,
        attendeeEmail,
        seats,
        bookingStatus,
        bookingReference,
      ],
    );

    await connection.commit();
    if (bookingStatus === "confirmed") {
      try {
        await emailTransporter.sendMail({
          from: process.env.EMAIL_USER,
          to: attendeeEmail,
          subject: `EventSpark Booking Confirmed - ${event.title}`,
          text: `Hi ${attendeeName},

Your booking is confirmed!

Event: ${event.title}
Date: ${new Date(event.event_date).toLocaleString("en-IN")}
Venue: ${event.venue || "To be announced"}
Tickets: ${seats}
Booking Reference: ${bookingReference}

Thank you for booking with EventSpark!`,
        });

        console.log(`Confirmation email sent to ${attendeeEmail}`);
      } catch (emailError) {
        console.error("Confirmation email failed:", emailError.message);
      }
    }

    return res.status(201).json({
      id: result.insertId,
      event_id: event.id,
      attendee_name: attendeeName,
      attendee_email: attendeeEmail,
      seats,
      status: bookingStatus,
      booking_reference: bookingReference,
      message:
        bookingStatus === "confirmed"
          ? "Booking confirmed."
          : "Event is full for your requested seats. You are on the waitlist.",
    });
  } catch (error) {
    if (connection) await connection.rollback();

    console.error("Booking failed:", error.message);

    return res.status(500).json({
      error: "Could not complete booking.",
    });
  } finally {
    if (connection) connection.release();
  }
});

// Organizer: list registrants for an event
app.get("/api/events/:id/bookings", async (req, res) => {
  try {
    const [events] = await db.query("SELECT id FROM events WHERE id = ?", [
      req.params.id,
    ]);

    if (!events.length) {
      return res.status(404).json({ error: "Event not found." });
    }

    const [bookings] = await db.query(
      `SELECT id, event_id, attendee_name, attendee_email, seats,
              status, booking_reference, created_at
       FROM bookings
       WHERE event_id = ?
       ORDER BY created_at ASC, id ASC`,
      [req.params.id],
    );

    return res.json(bookings);
  } catch (error) {
    console.error("Registrant list failed:", error.message);
    return res.status(500).json({
      error: "Could not load registrants.",
    });
  }
});

// Cancel a booking and promote eligible waitlisted bookings
app.post("/api/bookings/:id/cancel", async (req, res) => {
  let connection;
  let transactionOpen = false;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    transactionOpen = true;

    // First find the event ID without locking the booking.
    const [initialRows] = await connection.query(
      "SELECT event_id FROM bookings WHERE id = ?",
      [req.params.id],
    );

    if (!initialRows.length) {
      await connection.rollback();
      transactionOpen = false;

      return res.status(404).json({
        error: "Booking not found.",
      });
    }

    const eventId = initialRows[0].event_id;

    // Acquire the event lock first, matching the booking route's lock order.
    const [events] = await connection.query(
      "SELECT id FROM events WHERE id = ? FOR UPDATE",
      [eventId],
    );

    if (!events.length) {
      await connection.rollback();
      transactionOpen = false;

      return res.status(404).json({
        error: "Event not found.",
      });
    }

    // Re-read and lock the booking after acquiring the event lock.
    const [bookingRows] = await connection.query(
      "SELECT * FROM bookings WHERE id = ? FOR UPDATE",
      [req.params.id],
    );

    if (!bookingRows.length) {
      await connection.rollback();
      transactionOpen = false;

      return res.status(404).json({
        error: "Booking not found.",
      });
    }

    const booking = bookingRows[0];

    if (booking.event_id !== eventId) {
      await connection.rollback();
      transactionOpen = false;

      return res.status(409).json({
        error: "Booking changed. Please retry.",
      });
    }

    if (booking.status === "cancelled") {
      await connection.rollback();
      transactionOpen = false;

      return res.status(409).json({
        error: "Booking is already cancelled.",
      });
    }

    // Restore seats only for a confirmed booking.
    if (booking.status === "confirmed") {
      await connection.query(
        `UPDATE events
         SET available_seats = available_seats + ?
         WHERE id = ?`,
        [booking.seats, eventId],
      );
    }

    await connection.query(
      "UPDATE bookings SET status = 'cancelled' WHERE id = ?",
      [booking.id],
    );

    const promoted = [];

    if (booking.status === "confirmed") {
      const [seatRows] = await connection.query(
        "SELECT available_seats FROM events WHERE id = ?",
        [eventId],
      );

      let available = Number(seatRows[0].available_seats);

      // Process waitlisted bookings in queue order.
      const [waiting] = await connection.query(
        `SELECT * FROM bookings
         WHERE event_id = ? AND status = 'waitlisted'
         ORDER BY created_at ASC, id ASC
         FOR UPDATE`,
        [eventId],
      );

      for (const candidate of waiting) {
        const seatsNeeded = Number(candidate.seats);

        if (seatsNeeded <= available) {
          await connection.query(
            "UPDATE bookings SET status = 'confirmed' WHERE id = ?",
            [candidate.id],
          );

          available -= seatsNeeded;

          promoted.push({
            booking_id: candidate.id,
            booking_reference: candidate.booking_reference,
          });
        }
      }

      await connection.query(
        "UPDATE events SET available_seats = ? WHERE id = ?",
        [available, eventId],
      );
    }

    await connection.commit();
    transactionOpen = false;

    return res.json({
      message: "Booking cancelled successfully.",
      promoted,
    });
  } catch (error) {
    if (connection && transactionOpen) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Rollback failed:", rollbackError.message);
      }
    }

    console.error("Cancellation failed:", error.message);

    return res.status(500).json({
      error: "Could not cancel booking.",
    });
  } finally {
    if (connection) connection.release();
  }
});

const PORT = Number(process.env.PORT || 5000);

if (require.main === module) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`EventSpark API running on port ${PORT}`);
  });
}

module.exports = app;
