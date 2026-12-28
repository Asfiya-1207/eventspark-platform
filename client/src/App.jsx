import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import Events from "./pages/Events";
import EventDetails from "./pages/EventDetails";
import Organizer from "./pages/Organizer";

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <Navbar />
        <main>
          <Routes>
            <Route path="/" element={<Events />} />
            <Route path="/events/:id" element={<EventDetails />} />
            <Route path="/organizer" element={<Organizer />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <footer className="site-footer">
          <span className="footer-brand">✳ EventSpark</span>
          <span>Make room for something unforgettable.</span>
          <span>© 2026 EventSpark</span>
        </footer>
      </div>
    </BrowserRouter>
  );
}
