import { NavLink, Link } from "react-router-dom";

export default function Navbar() {
  return (
    <header className="navbar-wrap">
      <nav className="navbar">
        <Link to="/" className="brand">
          <span className="brand-symbol">✳</span>
          <span>
            event<span className="brand-light">spark</span>
          </span>
        </Link>

        <div className="nav-links">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            Discover
          </NavLink>
          <NavLink
            to="/organizer"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            For organizers
          </NavLink>
        </div>

        <Link to="/organizer" className="nav-cta">
          Host an event <span>↗</span>
        </Link>
      </nav>
    </header>
  );
}
