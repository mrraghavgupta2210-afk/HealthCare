import React, { useState, useEffect } from "react";
import {
  Routes,
  Route,
  Navigate,
  useNavigate, // Keep useNavigate for RequireAuth
} from "react-router-dom";

// Import your page components
import LandingPage from "./LandingPage";
import LoginPage from "./LoginPage";
import DoctorDashboard from "./DoctorDashboard";
import PatientDashboard from "./PatientDashboard";

// Create an authentication context to share auth state
export const AuthContext = React.createContext();

function App() {
  // Initialize auth state from localStorage to persist login
  const [auth, setAuth] = useState(
    () => JSON.parse(localStorage.getItem("auth")) || null
  );

  // Effect to update localStorage whenever auth state changes
  useEffect(() => {
    if (auth) {
      localStorage.setItem("auth", JSON.stringify(auth));
    } else {
      localStorage.removeItem("auth");
    }
  }, [auth]);

  return (
    <AuthContext.Provider value={{ auth, setAuth }}>
      {/* The <Router> is now in index.js, so we only need <Routes> here */}
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />

        {/* Protected Doctor Route */}
        <Route
          path="/doctor"
          element={
            <RequireAuth role="doctor">
              <DoctorDashboard />
            </RequireAuth>
          }
        />

        {/* Protected Patient Route */}
        <Route
          path="/patient"
          element={
            <RequireAuth role="patient">
              <PatientDashboard />
            </RequireAuth>
          }
        />

        {/* Fallback route to redirect any unknown paths to the homepage */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthContext.Provider>
  );
}

// Component to protect routes based on authentication and role
function RequireAuth({ children, role }) {
  const { auth } = React.useContext(AuthContext);

  // If user is not logged in OR their role doesn't match, redirect to login
  if (!auth || auth.role !== role) {
    return <Navigate to="/login" replace />;
  }

  // If authenticated and authorized, render the child component (the dashboard)
  return children;
}

export default App;