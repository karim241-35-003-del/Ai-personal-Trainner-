import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { USE_MOCK } from "../api/client.js";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const onLogout = () => { logout(); navigate("/login"); };

  return (
    <aside className="sidebar-nav" aria-label="Main navigation">
      {USE_MOCK && (
        <div className="demo-bar">
          Demo mode (no backend)
        </div>
      )}
      <NavLink to="/" className="brand">
        <span>💪</span>
        <span>AI Personal Trainer</span>
      </NavLink>
      <div className="nav-links">
        <NavLink to="/" end>🗺️ Muscle Map</NavLink>
        {user ? (
          <>
            <NavLink to="/dashboard">📊 Dashboard</NavLink>
            <NavLink to="/profile">👤 Profile</NavLink>
            <NavLink to="/exercises">🏋️ Exercises</NavLink>
            <NavLink to="/form-check">📸 Form check</NavLink>
            <NavLink to="/workouts">📝 Workout log</NavLink>
            <NavLink to="/progress">📈 Progress</NavLink>
            <NavLink to="/recommendations">💡 Tips</NavLink>
            <button className="link-btn logout-btn" onClick={onLogout}>🚪 Logout ({user.name})</button>
          </>
        ) : (
          <>
            <NavLink to="/login">🔑 Login</NavLink>
            <NavLink to="/register">✨ Register</NavLink>
          </>
        )}
      </div>
    </aside>
  );
}
