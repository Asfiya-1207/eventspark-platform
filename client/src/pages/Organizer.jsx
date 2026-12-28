import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

const API_URL = `${import.meta.env.VITE_API_URL || "http://127.0.0.1:5001"}/api`;

const categories = [
  "Workshop",
  "Music",
  "Networking",
  "Wellness",
  "Conference",
  "Technology",
  "Other",
];

function formatDate(value) {
  if (!value) return "Date TBA";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date TBA";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function displayStatus(status) {
  if (status === "published") return "Published";
  if (status === "cancelled") return "Cancelled";
  if (status === "confirmed") return "Confirmed";
  if (status === "waitlisted") return "Waitlisted";
  if (status === "cancelled") return "Cancelled";
  return "Draft";
}

export default function Organizer() {
  const [eventList, setEventList] = useState([]);
  const [attendees, setAttendees] = useState([]);
  const [tab, setTab] = useState("Events");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const [eventName, setEventName] = useState("");
  const [description, setDescription] = useState("");
  const [eventCategory, setEventCategory] = useState("Workshop");
  const [eventDate, setEventDate] = useState("");
  const [venue, setVenue] = useState("");
  const [city, setCity] = useState("Bengaluru");
  const [capacity, setCapacity] = useState("100");
  const [ticketPrice, setTicketPrice] = useState("0");
  const [eventStatus, setEventStatus] = useState("published");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/events`);

      if (!response.ok) {
        throw new Error("Could not load events from the server.");
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("The server returned an unexpected event list.");
      }

      setEventList(
        data.map((event) => ({
          id: event.id,
          name: event.title,
          date: formatDate(event.event_date),
          category: event.category || "Other",
          booked: Math.max(
            0,
            Number(event.total_seats) - Number(event.available_seats),
          ),
          capacity: Number(event.total_seats),
          available: Number(event.available_seats),
          price: Number(event.ticket_price || 0),
          status: displayStatus(event.status),
          availability: event.availability_status,
        })),
      );

      // Load registrants for each event.
      const attendeeResults = await Promise.all(
        data.map(async (event) => {
          const response = await fetch(
            `${API_URL}/events/${event.id}/bookings`,
          );

          if (!response.ok) {
            throw new Error(
              "Could not load attendee records. Check the server.",
            );
          }

          const bookings = await response.json();

          return bookings.map((booking) => ({
            id: booking.id,
            name: booking.attendee_name,
            email: booking.attendee_email,
            event: event.title,
            status: displayStatus(booking.status),
            seats: Number(booking.seats),
            reference: booking.booking_reference,
          }));
        }),
      );

      setAttendees(attendeeResults.flat());
    } catch (err) {
      setError(
        err.message ||
          "Could not connect to EventSpark. Check that the backend is running.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const dashboardTimer = window.setTimeout(() => {
      void loadDashboard();
    }, 0);

    return () => window.clearTimeout(dashboardTimer);
  }, [loadDashboard]);

  const totalCapacity = eventList.reduce(
    (sum, event) => sum + event.capacity,
    0,
  );

  const totalBooked = eventList.reduce((sum, event) => sum + event.booked, 0);

  async function addEvent(e) {
    e.preventDefault();
    setFeedback("");
    setError("");

    if (!eventName.trim() || !eventDate || !city.trim()) {
      setError("Please complete the required event details.");
      return;
    }

    if (
      !Number.isInteger(Number(capacity)) ||
      Number(capacity) < 1 ||
      !Number.isFinite(Number(ticketPrice)) ||
      Number(ticketPrice) < 0
    ) {
      setError("Enter a valid capacity and non-negative ticket price.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`${API_URL}/events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: eventName.trim(),
          description: description.trim(),
          category: eventCategory,
          venue: venue.trim(),
          city: city.trim(),
          event_date: eventDate,
          total_seats: Number(capacity),
          ticket_price: Number(ticketPrice),
          status: eventStatus,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not create the event.");
      }

      setEventName("");
      setDescription("");
      setEventCategory("Workshop");
      setEventDate("");
      setVenue("");
      setCity("Bengaluru");
      setCapacity("100");
      setTicketPrice("0");
      setEventStatus("published");
      setShowForm(false);

      setFeedback("Your event has been saved to the database!");

      await loadDashboard();
    } catch (err) {
      setError(
        err.message ||
          "Could not save the event. Check your server connection.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="dashboard-page">
      <div className="dashboard-container">
        <div className="dashboard-topline">
          <div className="eyebrow">
            <span className="live-dot" /> ORGANIZER SPACE
          </div>
          <span className="demo-pill">LIVE DATABASE</span>
        </div>

        <div className="dashboard-heading">
          <div>
            <h1>
              Your ideas.
              <br />
              <span>Your next big thing.</span>
            </h1>
            <p>Keep your events moving and your community growing.</p>
          </div>

          <button
            className="button button-primary"
            onClick={() => {
              setShowForm((value) => !value);
              setFeedback("");
              setError("");
            }}
            type="button"
          >
            {showForm ? "Close form −" : "+ Create an event"}
          </button>
        </div>

        {feedback && (
          <p className="dashboard-feedback" role="status">
            {feedback}
          </p>
        )}

        {error && (
          <div className="dashboard-feedback" role="alert">
            {error}
            <button
              type="button"
              className="table-action"
              onClick={() => {
                setError("");
                loadDashboard();
              }}
            >
              Retry ↗
            </button>
          </div>
        )}

        {showForm && (
          <form className="create-event-form" onSubmit={addEvent}>
            <div>
              <label htmlFor="event-name">Event name *</label>
              <input
                id="event-name"
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                placeholder="Give your event a name"
                maxLength={200}
                required
              />
            </div>

            <div>
              <label htmlFor="event-category">Category *</label>
              <select
                id="event-category"
                value={eventCategory}
                onChange={(e) => setEventCategory(e.target.value)}
                required
              >
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="event-date">Event date and time *</label>
              <input
                id="event-date"
                type="datetime-local"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                required
              />
            </div>

            <div>
              <label htmlFor="event-venue">Venue</label>
              <input
                id="event-venue"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="e.g. Community Hall"
                maxLength={200}
              />
            </div>

            <div>
              <label htmlFor="event-city">City *</label>
              <input
                id="event-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Bengaluru"
                maxLength={100}
                required
              />
            </div>

            <div>
              <label htmlFor="event-capacity">Total seats *</label>
              <input
                id="event-capacity"
                type="number"
                min="1"
                step="1"
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                required
              />
            </div>

            <div>
              <label htmlFor="event-price">Ticket price (₹) *</label>
              <input
                id="event-price"
                type="number"
                min="0"
                step="0.01"
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                required
              />
            </div>

            <div>
              <label htmlFor="event-status">Publication status</label>
              <select
                id="event-status"
                value={eventStatus}
                onChange={(e) => setEventStatus(e.target.value)}
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>

            <div>
              <label htmlFor="event-description">Description</label>
              <textarea
                id="event-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell people what makes this event special"
                rows="3"
              />
            </div>

            <button
              className="button button-primary"
              type="submit"
              disabled={saving}
            >
              {saving ? "Saving event..." : "Save event ↗"}
            </button>
          </form>
        )}

        <div className="stats-grid">
          <article className="stat-card stat-dark">
            <span className="stat-label">TOTAL EVENTS</span>
            <strong>
              {loading ? "—" : String(eventList.length).padStart(2, "0")}
            </strong>
            <span className="stat-foot">Events in your database ✳</span>
            <span className="stat-decoration">✳</span>
          </article>

          <article className="stat-card">
            <span className="stat-label">BOOKED SEATS</span>
            <strong>
              {loading ? "—" : totalBooked.toLocaleString("en-IN")}
            </strong>
            <span className="stat-foot">
              {loading
                ? "Loading records..."
                : `${attendees.length} booking records`}
            </span>
            <span className="stat-icon">↗</span>
          </article>

          <article className="stat-card stat-lime">
            <span className="stat-label">CAPACITY USED</span>
            <strong>
              {loading
                ? "—"
                : totalCapacity
                  ? `${Math.round((totalBooked / totalCapacity) * 100)}%`
                  : "0%"}
            </strong>
            <span className="stat-foot">Based on event seat counts</span>
            <span className="stat-icon">◎</span>
          </article>
        </div>

        <div className="dashboard-workspace">
          <div className="workspace-heading">
            <div>
              <div className="eyebrow">YOUR WORKSPACE</div>
              <h2>Manage the magic.</h2>
            </div>

            <div className="dashboard-tabs">
              {["Events", "Attendees"].map((item) => (
                <button
                  key={item}
                  type="button"
                  className={
                    tab === item ? "dashboard-tab active" : "dashboard-tab"
                  }
                  onClick={() => setTab(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <p className="table-note">Loading your live records...</p>
          ) : error ? (
            <p className="table-note">
              Records could not be loaded. Resolve the error above and retry.
            </p>
          ) : tab === "Events" ? (
            <div className="table-wrap">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>EVENT</th>
                    <th>DATE</th>
                    <th>BOOKINGS</th>
                    <th>STATUS</th>
                    <th>VIEW</th>
                  </tr>
                </thead>

                <tbody>
                  {eventList.map((event) => (
                    <tr key={event.id}>
                      <td>
                        <div className="table-event">
                          <span className="table-event-icon">✳</span>
                          <div>
                            <strong>{event.name}</strong>
                            <small>{event.category}</small>
                          </div>
                        </div>
                      </td>

                      <td>{event.date}</td>

                      <td>
                        <div className="booking-progress">
                          <span>
                            {event.booked}/{event.capacity}
                          </span>
                          <div>
                            <span
                              style={{
                                width: `${
                                  event.capacity
                                    ? Math.min(
                                        100,
                                        (event.booked / event.capacity) * 100,
                                      )
                                    : 0
                                }%`,
                              }}
                            />
                          </div>
                        </div>
                      </td>

                      <td>
                        <span
                          className={`status-pill ${
                            event.status !== "Published" ? "status-draft" : ""
                          }`}
                        >
                          {event.status}
                        </span>
                      </td>

                      <td>
                        <Link
                          className="table-action"
                          to={`/events/${event.id}`}
                          aria-label={`View ${event.name}`}
                        >
                          ↗
                        </Link>
                      </td>
                    </tr>
                  ))}

                  {eventList.length === 0 && (
                    <tr>
                      <td colSpan="5">
                        No published events yet. Create your first event above.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>ATTENDEE</th>
                    <th>EVENT</th>
                    <th>SEATS</th>
                    <th>BOOKING STATUS</th>
                  </tr>
                </thead>

                <tbody>
                  {attendees.map((attendee) => (
                    <tr key={attendee.id}>
                      <td>
                        <div className="attendee-cell">
                          <span>
                            {attendee.name?.charAt(0)?.toUpperCase() || "A"}
                          </span>
                          <div>
                            <strong>{attendee.name}</strong>
                            <small>{attendee.email}</small>
                          </div>
                        </div>
                      </td>

                      <td>{attendee.event}</td>
                      <td>{attendee.seats}</td>

                      <td>
                        <span
                          className={`status-pill ${
                            attendee.status !== "Confirmed"
                              ? "status-draft"
                              : ""
                          }`}
                        >
                          {attendee.status}
                        </span>
                      </td>
                    </tr>
                  ))}

                  {attendees.length === 0 && (
                    <tr>
                      <td colSpan="4">
                        No booking records found for the published events.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          <p className="table-note">
            Live event and booking records are loaded from the EventSpark API.
          </p>
        </div>

        <div className="dashboard-bottom-note">
          <span>✳</span>
          <p>
            <strong>Every great event starts somewhere.</strong>
            <br />
            You're building the place where it happens.
          </p>
          <Link to="/">Explore the public site ↗</Link>
        </div>
      </div>
    </section>
  );
}
