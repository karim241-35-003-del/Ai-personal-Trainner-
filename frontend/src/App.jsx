import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { USE_MOCK } from "./api/client.js";
import Navbar, { Topbar } from "./components/Navbar.jsx";
import FormCheck from "./pages/FormCheck.jsx";
import WorkoutLog from "./pages/WorkoutLog.jsx";
import DailyMeal from "./pages/DailyMeal.jsx";
import Progress from "./pages/Progress.jsx";
import Recommendations from "./pages/Recommendations.jsx";

export default function App() {
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleToggleSidebar = () => {
    if (window.innerWidth <= 860) {
      setMobileOpen((prev) => !prev);
    } else {
      setDesktopCollapsed((prev) => !prev);
    }
  };

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <div className="app-shell">
      {USE_MOCK && (
        <div className="demo-bar">
          Demo mode: data is saved only in this browser (no backend connected).
        </div>
      )}

      <Topbar
        onToggleSidebar={handleToggleSidebar}
        isSidebarOpen={mobileOpen || !desktopCollapsed}
      />

      <div className="app-body">
        <Navbar
          desktopCollapsed={desktopCollapsed}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />

        <main className="main-content">
          <div className="container">
            <Routes>
              <Route path="/" element={<Navigate to="/form-check" replace />} />
              <Route path="/form-check" element={<FormCheck />} />
              <Route path="/workouts" element={<WorkoutLog />} />
              <Route path="/daily-meal" element={<DailyMeal />} />
              <Route path="/progress" element={<Progress />} />
              <Route path="/recommendations" element={<Recommendations />} />
              <Route path="*" element={<Navigate to="/form-check" replace />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  );
}
