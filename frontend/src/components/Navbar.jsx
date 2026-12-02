import { NavLink } from "react-router-dom";

export default function Navbar({ showToggle = false, isOpen = true, onToggle }) {
  return (
    <header className="top-header">
      <div className="top-header-left">
        {showToggle && (
          <button
            type="button"
            className="sidebar-toggle-btn"
            onClick={onToggle}
            aria-label={isOpen ? "Toggle navigation sidebar" : "Open navigation sidebar"}
            aria-expanded={isOpen}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
        )}
        <NavLink to="/" className="top-header-brand">
          <span>💪</span>
          <span>AI Powered Personal Trainer</span>
        </NavLink>
      </div>
    </header>
  );
}
