import { Link, useParams } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";

const API_URL = `${import.meta.env.VITE_API_URL || "http://127.0.0.1:5001"}/api`;

function formatDate(value) {
  if (!value) return "Date to be announced";

  const date = new Date(String(value).replace(" ", "T"));

  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatTime(value) {
  if (!value) return "";

  const date = new Date(String(value).replace(" ", "T"));

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function EventDetails() {
  const { id } = useParams();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [attendeeName, setAttendeeName] = useState("");
  const [attendeeEmail, setAttendeeEmail] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("");
  const [booking, setBooking] = useState(false);

  const loadEvent = useCallback(
    async (signal) => {
      try {
        setLoading(true);
        setLoadError("");

        const response = await fetch(`${API_URL}/events/${id}`, { signal });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Could not load this event.");
        }

        setEvent(data);
      } catch (error) {
        if (error.name !== "AbortError") {
          setLoadError(error.message || "Could not connect to the server.");
        }
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    const controller = new AbortController();

    const timeoutId = setTimeout(() => {
      void loadEvent(controller.signal);
    }, 0);

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [loadEvent]);

  async function handleBooking(e) {
    e.preventDefault();
    setNotice("");
    setNoticeType("");

    if (!attendeeName.trim() || !attendeeEmail.trim()) {
      setNotice("Please enter your name and email.");
      setNoticeType("error");
      return;
    }

    try {
      setBooking(true);

      const response = await fetch(`${API_URL}/events/${id}/bookings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          attendee_name: attendeeName.trim(),
          attendee_email: attendeeEmail.trim(),
          seats: quantity,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Booking could not be completed.");
      }

      setNotice(`${data.message} Reference: ${data.booking_reference}`);
      setNoticeType("success");

      await loadEvent();
    } catch (error) {
      setNotice(error.message || "Could not connect to the booking server.");
      setNoticeType("error");
    } finally {
      setBooking(false);
    }
  }

  if (loading) {
    return (
      <section className="not-found">
        <h1>Loading event...</h1>
        <p>Getting the latest event details.</p>
      </section>
    );
  }

  if (loadError || !event) {
    return (
      <section className="not-found">
        <span>✳</span>
        <h1>Event unavailable.</h1>
        <p>{loadError || "This event could not be found."}</p>
        <Link to="/" className="button button-primary">
          Explore events ↗
        </Link>
      </section>
    );
  }

  const date = formatDate(event.event_date);
  const time = formatTime(event.event_date);
  const price = Number(event.ticket_price || 0);
  const available = Number(event.available_seats || 0);
  const status = event.availability_status;
  const isPublished = event.status === "published";
  const isFull = available === 0;

  return (
    <section className="detail-page section-container">
      <Link to="/" className="back-link">
        ← Back to discovery
      </Link>

      <div className="detail-layout">
        <div className="detail-art event-art lavender">
          <span className="event-tag">
            ✳ {(event.category || "EVENT").toUpperCase()}
          </span>
          <span className="detail-emoji">✳</span>
          <span className="detail-art-title">
            MAKE
            <br />
            IT A<br />
            <span>MOMENT.</span>
          </span>
          <span className="art-date">{date}</span>
        </div>

        <div className="detail-copy">
          <div className="eyebrow">AN EXPERIENCE BY EVENTSPARK</div>

          <h1>
            {event.title}
            <span className="title-period">.</span>
          </h1>

          <p className="detail-description">
            {event.description ||
              "Discover this upcoming EventSpark experience."}
          </p>

          <div className="detail-info-list">
            <div className="detail-info-item">
              <span className="info-icon">◷</span>
              <div>
                <small>WHEN</small>
                <strong>{date}</strong>
                <p>{time || "Time to be confirmed"}</p>
              </div>
            </div>

            <div className="detail-info-item">
              <span className="info-icon">⌖</span>
              <div>
                <small>WHERE</small>
                <strong>{event.venue || "Venue to be announced"}</strong>
                <p>{event.city || "Location to be confirmed"}</p>
              </div>
            </div>

            <div className="detail-info-item">
              <span className="info-icon">✳</span>
              <div>
                <small>AVAILABILITY</small>
                <strong>
                  {!isPublished
                    ? "Not open for booking"
                    : isFull
                      ? "Waitlist"
                      : `${available} seats available`}
                </strong>
                <p>
                  {status === "waitlist"
                    ? "You can join the waitlist."
                    : status === "available"
                      ? "Seat availability is updated by the server."
                      : "Check back with the organizer for updates."}
                </p>
              </div>
            </div>
          </div>

          <div className="booking-panel">
            <div className="booking-price">
              <small>PRICE PER PERSON</small>
              <strong>₹{price.toLocaleString("en-IN")}</strong>
            </div>

            <form onSubmit={handleBooking}>
              <div className="quantity-control">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease tickets"
                  disabled={booking || quantity <= 1}
                >
                  −
                </button>

                <span>{quantity}</span>

                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(2, q + 1))}
                  aria-label="Increase tickets"
                  disabled={booking || quantity >= 2}
                >
                  +
                </button>
              </div>

              <p className="booking-limit">Maximum 2 tickets per person</p>

              <div className="booking-form-fields">
                <label htmlFor="attendee-name">Your name</label>
                <input
                  id="attendee-name"
                  type="text"
                  placeholder="Enter your full name"
                  value={attendeeName}
                  onChange={(e) => setAttendeeName(e.target.value)}
                  required
                  maxLength={150}
                  disabled={booking}
                />

                <label htmlFor="attendee-email">Email address</label>
                <input
                  id="attendee-email"
                  type="email"
                  placeholder="you@example.com"
                  value={attendeeEmail}
                  onChange={(e) => setAttendeeEmail(e.target.value)}
                  required
                  maxLength={255}
                  disabled={booking}
                />
              </div>

              <button
                type="submit"
                className="button button-primary booking-button"
                disabled={booking || !isPublished}
              >
                {booking
                  ? "Processing..."
                  : !isPublished
                    ? "Booking unavailable"
                    : `${isFull ? "Join Waitlist" : "Book Tickets"} · ₹${(price * quantity).toLocaleString("en-IN")} ↗`}
              </button>
            </form>

            {notice && (
              <p
                className="demo-notice"
                role="status"
                aria-live="polite"
                style={{
                  overflowWrap: "anywhere",
                  color: noticeType === "error" ? "#b42318" : "#18794e",
                }}
              >
                {notice}
              </p>
            )}

            <p className="secure-note">
              ✳ Booking requests are processed by the EventSpark server.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
