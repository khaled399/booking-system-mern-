import React, { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import { bookingAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { Booking } from "../types";

const AvailableBookings: React.FC = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  const [bookingLoading, setBookingLoading] = useState<string | null>(null);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    fetchAvailableBookings();
  }, []);

  const fetchAvailableBookings = async (showToast?: boolean): Promise<void> => {
    setLoading(true);
    try {
      const response = await bookingAPI.getAvailableBookings();
      const bookingsData = response.data.data.bookings || [];
      setBookings(bookingsData);
      setError("");

      if (showToast) {
        toast.success("Available bookings refreshed", { icon: "🔄" });
      }
    } catch (err: any) {
      const errorMsg = "Failed to fetch available bookings";
      toast.error(errorMsg);
      setError(errorMsg);
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const handleBookAppointment = async (bookingId: string): Promise<void> => {
    const booking = bookings.find((b) => b._id === bookingId);
    if (!isAuthenticated()) {
      toast.error("Please login to book an appointment");
      return;
    }

    setBookingLoading(bookingId);
    try {
      await bookingAPI.bookAppointment(bookingId);
      // Remove from available bookings since it's now pending
      setBookings(bookings.filter((booking) => booking._id !== bookingId));
      setError("");

      // Show success toast
      toast.success(
        (t) => (
          <div>
            <div className="font-bold">Appointment Requested!</div>

            <div className="text-xs mt-1">
              You'll receive an email once approved
            </div>
          </div>
        ),
        { duration: 5000 }
      );
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.message || "Failed to book appointment";
      toast.error(errorMsg);
      setError(errorMsg);
    } finally {
      setBookingLoading(null);
    }
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString();
  };

  const calcEndTime = (start?: string, duration?: number): string => {
    if (!start || typeof duration !== "number" || isNaN(duration))
      return "--:--";
    const parts = start.split(":");
    if (parts.length !== 2) return "--:--";
    const [h, m] = parts.map((n) => parseInt(n, 10));
    if (isNaN(h) || isNaN(m)) return "--:--";
    const total = h * 60 + m + duration;
    const endH = Math.floor((total % (24 * 60)) / 60);
    const endM = total % 60;
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${pad(endH)}:${pad(endM)}`;
  };

  if (loading) {
    return (
      <div className="container">
        <h2 style={{ marginBottom: "24px" }}>Available Bookings</h2>
        <div className="grid grid-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card">
              <div className="skeleton skeleton-title" />
              <div className="skeleton skeleton-line" />
              <div className="skeleton skeleton-line" />
              <div className="skeleton skeleton-btn" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <h2 style={{ marginBottom: "24px" }}>Available Bookings</h2>

      {error && (
        <div className="alert alert-error">
          <span>{error}</span>
          <div>
            <button
              className="btn btn-secondary"
              onClick={() => fetchAvailableBookings()}
            >
              Retry
            </button>
            <button className="close" onClick={() => setError("")}>
              ×
            </button>
          </div>
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="card" style={{ textAlign: "center" }}>
          <p style={{ color: "#666", marginBottom: 12 }}>
            No available bookings at the moment.
          </p>
          <button
            className="btn btn-primary"
            onClick={() => fetchAvailableBookings(true)}
          >
            Refresh
          </button>
        </div>
      ) : (
        <div className="grid grid-2">
          {bookings.map((booking) => (
            <div key={booking._id} className="card">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 12,
                }}
              >
                <h3 style={{ color: "var(--primary)" }}>{booking.service}</h3>
                <span className={`badge badge-${booking.status}`}>
                  {booking.status}
                </span>
              </div>
              <p style={{ marginBottom: "8px" }}>
                <strong>Date:</strong> {formatDate(booking.date)}
              </p>
              <p style={{ marginBottom: "8px" }}>
                <strong>Time:</strong> {booking.startTime} -{" "}
                {"endTime" in booking && booking.endTime
                  ? booking.endTime
                  : calcEndTime(booking.startTime, booking.durationMinutes)}
              </p>
              <p style={{ marginBottom: "8px" }}>
                <strong>Duration:</strong> {booking.durationMinutes} min
              </p>
              {booking.notes && (
                <p style={{ marginBottom: "16px", color: "#666" }}>
                  <strong>Notes:</strong> {booking.notes}
                </p>
              )}

              {isAuthenticated() && booking.status === "available" && (
                <button
                  className="btn btn-primary"
                  onClick={() => handleBookAppointment(booking._id)}
                  disabled={bookingLoading === booking._id}
                  style={{ width: "100%" }}
                >
                  {bookingLoading === booking._id
                    ? "Booking..."
                    : "Book Appointment"}
                </button>
              )}

              {!isAuthenticated() && (
                <p style={{ color: "#666", fontStyle: "italic" }}>
                  Please login to book this appointment
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AvailableBookings;
