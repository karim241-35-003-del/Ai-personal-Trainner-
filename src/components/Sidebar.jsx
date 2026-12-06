import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

function NavIcon({ name }) {
  switch (name) {
    case "muscle":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="5" r="2.2" />
          <path d="M9 10h6l1.5 5.5-2.5.5-.8-3h-2.4l-.8 3-2.5-.5L9 10Z" />
          <path d="M9.5 16 8 21" />
          <path d="M14.5 16 16 21" />
        </svg>
      );
    case "dashboard":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case "profile":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20a8 8 0 0 1 16 0" />
        </svg>
      );
    case "exercises":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6.5 6.5v11" />
          <path d="M17.5 6.5v11" />
          <path d="M3.5 9v6" />
          <path d="M20.5 9v6" />
          <path d="M6.5 12h11" />
        </svg>
      );
    case "diet":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 2v7c0 1.66 1.34 3 3 3h1v10" />
          <path d="M7 2v7" />
          <path d="M11 2v7c0 1.66-1.34 3-3 3" />
          <path d="M18 2v20" />
          <path d="M18 2c2.2 0 3.5 2 3.5 5.5S20.2 13 18 13" />
        </svg>
      );
    case "formCheck":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      );
    case "workoutLog":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
          <rect x="8" y="2" width="8" height="4" rx="1" />
          <line x1="8" y1="11" x2="16" y2="11" />
          <line x1="8" y1="15" x2="13" y2="15" />
        </svg>
      );
    case "progress":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
          <polyline points="16 7 22 7 22 13" />
        </svg>
      );
    case "tips":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 18h6" />
          <path d="M10 22h4" />
          <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14" />
        </svg>
      );
    case "logout":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
      );
    case "login":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
          <polyline points="10 17 15 12 10 7" />
          <line x1="15" y1="12" x2="3" y2="12" />
        </svg>
      );
    case "register":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2 20a7 7 0 0 1 14 0" />
          <line x1="19" y1="8" x2="19" y2="14" />
          <line x1="16" y1="11" x2="22" y2="11" />
        </svg>
      );
    default:
      return null;
  }
}

export default function Sidebar({ isDesktopOpen, isMobileOpen, onCloseMobile }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const onLogout = () => {
    logout();
    onCloseMobile?.();
    navigate("/login");
  };

  const userInitial = user?.name ? user.name.trim().charAt(0).toUpperCase() : "U";
  const isMuscleMapActive = pathname === "/" || pathname === "/home";

  const sidebarClasses = [
    "app-sidebar",
    !isDesktopOpen ? "is-collapsed" : "",
    isMobileOpen ? "is-mobile-open" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <aside className={sidebarClasses} aria-label="Main navigation">
      <div className="sidebar-inner">
        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Navigation</div>

          <NavLink
            to="/"
            end
            onClick={onCloseMobile}
            className={() => `sidebar-link${isMuscleMapActive ? " active" : ""}`}
          >
            <span className="sidebar-icon"><NavIcon name="muscle" /></span>
            <span>Muscle Map</span>
          </NavLink>

          {user ? (
            <>
              <NavLink
                to="/profile"
                onClick={onCloseMobile}
                className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
              >
                <span className="sidebar-icon"><NavIcon name="profile" /></span>
                <span>Profile</span>
              </NavLink>

              <NavLink
                to="/dashboard"
                onClick={onCloseMobile}
                className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
              >
                <span className="sidebar-icon"><NavIcon name="dashboard" /></span>
                <span>Dashboard</span>
              </NavLink>

              <NavLink
                to="/diet-plan"
                onClick={onCloseMobile}
                className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
              >
                <span className="sidebar-icon"><NavIcon name="diet" /></span>
                <span>Diet Plan</span>
              </NavLink>

              <NavLink
                to="/exercises"
                onClick={onCloseMobile}
                className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
              >
                <span className="sidebar-icon"><NavIcon name="exercises" /></span>
                <span>Exercises</span>
              </NavLink>

              <NavLink
                to="/form-check"
                onClick={onCloseMobile}
                className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
              >
                <span className="sidebar-icon"><NavIcon name="formCheck" /></span>
                <span>Form Check</span>
              </NavLink>

              <NavLink
                to="/workouts"
                onClick={onCloseMobile}
                className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
              >
                <span className="sidebar-icon"><NavIcon name="workoutLog" /></span>
                <span>Workout Log</span>
              </NavLink>

              <NavLink
                to="/daily-meal"
                onClick={onCloseMobile}
                className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
              >
                <span className="sidebar-icon"><NavIcon name="diet" /></span>
                <span>Daily Meal</span>
              </NavLink>

              <NavLink
                to="/progress"
                onClick={onCloseMobile}
                className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
              >
                <span className="sidebar-icon"><NavIcon name="progress" /></span>
                <span>Progress</span>
              </NavLink>

              <NavLink
                to="/recommendations"
                onClick={onCloseMobile}
                className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
              >
                <span className="sidebar-icon"><NavIcon name="tips" /></span>
                <span>Tips</span>
              </NavLink>
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                onClick={onCloseMobile}
                className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
              >
                <span className="sidebar-icon"><NavIcon name="login" /></span>
                <span>Login</span>
              </NavLink>

              <NavLink
                to="/register"
                onClick={onCloseMobile}
                className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
              >
                <span className="sidebar-icon"><NavIcon name="register" /></span>
                <span>Register</span>
              </NavLink>
            </>
          )}
        </nav>

        {user && (
          <div className="sidebar-footer">
            <div className="sidebar-user-badge" title={user.name}>
              <span className="sidebar-user-avatar" aria-hidden="true">{userInitial}</span>
              <div className="sidebar-user-info">
                <span className="sidebar-user-name">{user.name}</span>
                <span className="sidebar-user-role">Signed in</span>
              </div>
            </div>
            <button
              type="button"
              className="sidebar-logout-btn"
              onClick={onLogout}
              title={`Logout (${user.name})`}
            >
              <span className="sidebar-icon"><NavIcon name="logout" /></span>
              <span className="sidebar-logout-text">Logout</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
