import { useState, useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Sidebar from "./components/Sidebar.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Profile from "./pages/Profile.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import ExerciseLibrary from "./pages/ExerciseLibrary.jsx";
import FormCheck from "./pages/FormCheck.jsx";
import WorkoutLog from "./pages/WorkoutLog.jsx";
import Progress from "./pages/Progress.jsx";
import Recommendations from "./pages/Recommendations.jsx";
import DailyMeal from "./pages/DailyMeal.jsx";
import DietPlan from "./pages/DietPlan.jsx";
import "./styles/layout.css";

export default function App() {
  const { pathname } = useLocation();
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const isAuthPage = pathname === "/login" || pathname === "/register";
  const showSidebar = !isAuthPage;

  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 900) {
        setMobileSidebarOpen(false);
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const handleToggleSidebar = () => {
    if (window.innerWidth <= 900) {
      setMobileSidebarOpen((prev) => !prev);
    } else {
      setDesktopSidebarOpen((prev) => !prev);
    }
  };

  return (
    <div className="app-shell">
      <Navbar
        showToggle={showSidebar}
        isOpen={mobileSidebarOpen || desktopSidebarOpen}
        onToggle={handleToggleSidebar}
      />

      <div className="app-body">
        {showSidebar && (
          <>
            <Sidebar
              isDesktopOpen={desktopSidebarOpen}
              isMobileOpen={mobileSidebarOpen}
              onCloseMobile={() => setMobileSidebarOpen(false)}
            />
            {mobileSidebarOpen && (
              <div
                className="sidebar-backdrop"
                onClick={() => setMobileSidebarOpen(false)}
                aria-hidden="true"
              />
            )}
          </>
        )}

        <div className="app-main">
          <main className="container">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/home" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="/exercises" element={<ProtectedRoute><ExerciseLibrary /></ProtectedRoute>} />
              <Route path="/form-check" element={<ProtectedRoute><FormCheck /></ProtectedRoute>} />
              <Route path="/workouts" element={<ProtectedRoute><WorkoutLog /></ProtectedRoute>} />
              <Route path="/progress" element={<ProtectedRoute><Progress /></ProtectedRoute>} />
              <Route path="/recommendations" element={<ProtectedRoute><Recommendations /></ProtectedRoute>} />
              <Route path="/daily-meal" element={<ProtectedRoute><DailyMeal /></ProtectedRoute>} />
              <Route path="/diet-plan" element={<ProtectedRoute><DietPlan /></ProtectedRoute>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </div>
  );
}
