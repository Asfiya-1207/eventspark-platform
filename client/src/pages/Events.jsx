import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

const categories = [
  "All events",
  "Music",
  "Workshop",
  "Networking",
  "Wellness",
];

const API_URL = `${import.meta.env.VITE_API_URL || "http://127.0.0.1:5001"}/api`;

const colors = {
  Music: "peach",
  Workshop: "lavender",
  Networking: "lime",
  Wellness: "blue",
};

const emojis = {
  Music: "🎧",
  Workshop: "🎨",
  Networking: "🚀",
  Wellness: "🌿",
};

function formatEvent(event) {
  const date = new Date(event.event_date);
  const category = event.category || "Other";

  return {
    id: String(event.id),
    title: event.title,
    category,
    date: Number.isNaN(date.getTime())
      ? "DATE TBA"
      : date
          .toLocaleDateString("en-IN", {
            month: "short",
            day: "2-digit",
          })
          .toUpperCase(),
    time: Number.isNaN(date.getTime())
      ? "Time TBA"
      : date.toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
        }),
    location:
      [event.venue, event.city].filter(Boolean).join(", ") ||
      "Location to be announced",
    price: Number(event.ticket_price || 0),
    spots: Number(event.available_seats || 0),
    color: colors[category] || "lavender",
    emoji: emojis[category] || "✳️",
    tag:
      event.availability_status === "full"
        ? "FULL"
        : event.availability_status === "waitlist"
          ? "JOIN WAITLIST"
          : "AVAILABLE",
    description: event.description || "",
    availability: event.availability_status,
  };
}

export default function Events() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All events");
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadEvents() {
      try {
        const response = await fetch(`${API_URL}/events`, {
          signal: controller.signal,
        });
        ``;
        if (!response.ok) {
          throw new Error("Unable to load events.");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("Unexpected response from the server.");
        }

        setEvents(data.map(formatEvent));
        setError("");
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(
            "Couldn't load events. Make sure the EventSpark backend and MySQL are running.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadEvents();

    return () => controller.abort();
  }, []);

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return events.filter((event) => {
      const matchesCategory =
        category === "All events" || event.category === category;

      const matchesSearch = [
        event.title,
        event.category,
        event.location,
        event.description,
      ].some((value) => value.toLowerCase().includes(query));

      return matchesCategory && matchesSearch;
    });
  }, [events, search, category]);

  return (
    <div className="events-page">
      <section className="hero section-container">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="live-dot" />
            YOUR NEXT STORY STARTS HERE
          </div>

          <h1>
            Less scrolling.
            <br />
            <span>More living.</span>
          </h1>

          <p className="hero-description">
            Find your people, discover your thing, and turn an ordinary day into
            a story worth telling.
          </p>

          <div className="hero-actions">
            <a href="#discover" className="button button-primary">
              Explore experiences <span>↘</span>
            </a>
            <Link to="/organizer" className="button button-quiet">
              I'm an organizer <span>↗</span>
            </Link>
          </div>

          <div className="hero-social-proof">
            <div className="avatar-stack" aria-hidden="true">
              <span>🎨</span>
              <span>🎧</span>
              <span>🌿</span>
              <span>✦</span>
            </div>
            <p>
              <strong>Find your kind of crowd.</strong>
              <br />
              Discover something different this week.
            </p>
          </div>
        </div>

        <div className="hero-art">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />

          <div className="hero-sticker sticker-top">
            GOOD THINGS
            <br />
            HAPPEN HERE ✳
          </div>

          <div className="hero-poster">
            <div className="poster-topline">A LITTLE OUT OF THE ORDINARY</div>
            <div className="poster-shape">✳</div>
            <div className="poster-title">
              MAKE
              <br />
              SOME
              <br />
              <span>MEMORIES.</span>
            </div>
            <div className="poster-bottom">
              <span>MEET. MAKE. MOVE.</span>
              <span>EST. 2026</span>
            </div>
          </div>

          <div className="hero-sticker sticker-bottom">
            YOUR PEOPLE
            <br />
            ARE OUT THERE ↗
          </div>

          <span className="sparkle sparkle-one">✳</span>
          <span className="sparkle sparkle-two">✦</span>
        </div>
      </section>

      <section className="discovery-section section-container" id="discover">
        <div className="section-heading">
          <div>
            <div className="eyebrow">CURATED FOR YOUR CURIOSITY</div>
            <h2>
              Make plans. <span>Feel alive.</span>
            </h2>
            <p className="muted">
              Good events. Great people. Stories for later.
            </p>
          </div>

          <div className="event-count">
            <span className="count-number">
              {filteredEvents.length.toString().padStart(2, "0")}
            </span>
            <span>
              experiences
              <br />
              to explore
            </span>
          </div>
        </div>

        <div className="discovery-controls">
          <div className="category-list" aria-label="Filter by category">
            {categories.map((item) => (
              <button
                key={item}
                className={`category-chip ${
                  category === item ? "selected" : ""
                }`}
                onClick={() => setCategory(item)}
                type="button"
              >
                {item === "All events" ? "✳ " : ""}
                {item}
              </button>
            ))}
          </div>

          <label className="search-box">
            <span>⌕</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Find your next thing..."
              aria-label="Search events"
            />
            <kbd>↵</kbd>
          </label>
        </div>

        {loading && (
          <div className="empty-state">
            <h3>Finding your next experience...</h3>
            <p>Loading events from EventSpark.</p>
          </div>
        )}

        {!loading && error && (
          <div className="empty-state">
            <span>✳</span>
            <h3>Events couldn't load</h3>
            <p>{error}</p>
            <button
              className="button button-primary"
              onClick={() => window.location.reload()}
              type="button"
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && (
          <>
            <div className="events-grid">
              {filteredEvents.map((event, index) => (
                <article
                  className="event-card"
                  key={event.id}
                  style={{ "--card-index": index }}
                >
                  <Link
                    to={`/events/${event.id}`}
                    className={`event-art ${event.color}`}
                    aria-label={`View ${event.title}`}
                  >
                    <span className="event-tag">{event.tag}</span>
                    <span className="event-emoji">{event.emoji}</span>
                    <span className="art-orbit" />
                    <span className="art-date">{event.date}</span>
                    <span className="art-arrow">↗</span>
                  </Link>

                  <div className="event-card-content">
                    <div className="event-category">{event.category}</div>

                    <Link
                      to={`/events/${event.id}`}
                      className="event-title-link"
                    >
                      <h3>{event.title}</h3>
                    </Link>

                    <p className="event-location">⌖ {event.location}</p>

                    <div className="event-card-bottom">
                      <div>
                        <span className="price-label">STARTING AT</span>
                        <div className="event-price">
                          ₹{event.price.toLocaleString("en-IN")}
                        </div>
                        <small>
                          {event.availability === "available"
                            ? `${event.spots} seats available`
                            : event.availability === "waitlist"
                              ? "Join the waitlist"
                              : event.availability === "full"
                                ? "Bookings closed"
                                : ""}
                        </small>
                      </div>

                      <Link
                        to={`/events/${event.id}`}
                        className="round-arrow"
                        aria-label={`View ${event.title}`}
                      >
                        ↗
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {filteredEvents.length === 0 && (
              <div className="empty-state">
                <span>✳</span>
                <h3>
                  {events.length === 0
                    ? "No events published yet."
                    : "No matches just yet."}
                </h3>
                <p>
                  {events.length === 0
                    ? "New experiences will appear here when an organizer publishes an event."
                    : "Try another search or switch up your category."}
                </p>

                {events.length > 0 && (
                  <button
                    className="button button-primary"
                    onClick={() => {
                      setSearch("");
                      setCategory("All events");
                    }}
                    type="button"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </section>

      <section className="organizer-banner section-container">
        <div className="banner-symbol">✳</div>
        <div>
          <div className="eyebrow">GOT SOMETHING TO SHARE?</div>
          <h2>
            Your event. <span>Your people.</span>
          </h2>
          <p>
            Bring an idea to life and give people something to look forward to.
          </p>
        </div>
        <Link to="/organizer" className="button button-dark">
          Meet your dashboard ↗
        </Link>
      </section>
    </div>
  );
}
