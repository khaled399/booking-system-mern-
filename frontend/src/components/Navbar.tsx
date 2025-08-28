import React from "react";
import { useAuth } from "../context/AuthContext";

const Navbar: React.FC = () => {
  const { user, logout, isAuthenticated, isAdmin } = useAuth();

  const handleLogout = (): void => {
    logout();
    window.location.href = "/";
  };

  return (
    <nav className="navbar">
      <div className="container">
        <div className="navbar-content">
          <a href="/" className="navbar-brand">
            Booking System
          </a>

          <div className="navbar-nav">
            <a href="/" className="nav-link">
              Available Bookings
            </a>

            {isAuthenticated() ? (
              <>
                <a href="/my-bookings" className="nav-link">
                  My Bookings
                </a>
                {isAdmin() && (
                  <a href="/admin" className="nav-link">
                    Admin Dashboard
                  </a>
                )}
                <span className="badge badge-info">Hi, {user?.name}</span>
                <button onClick={handleLogout} className="btn btn-secondary">
                  Logout
                </button>
              </>
            ) : (
              <>
                <a href="/login" className="nav-link">
                  Login
                </a>
                <a href="/register" className="nav-link">
                  Register
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
