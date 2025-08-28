import React, { useState, useEffect } from 'react';
import { bookingAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Booking, BookingStatus } from '../types';

const MyBookings: React.FC = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [cancelLoading, setCancelLoading] = useState<string | null>(null);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated()) {
      fetchMyBookings();
    }
  }, [isAuthenticated]);

  const fetchMyBookings = async (): Promise<void> => {
    setLoading(true);
    try {
      const response = await bookingAPI.getMyBookings();
      const bookingsData = response.data.data.bookings || [];
      setBookings(bookingsData);
      setError('');
    } catch (err: any) {
      setError('Failed to fetch your bookings');
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = async (bookingId: string): Promise<void> => {
    setCancelLoading(bookingId);
    try {
      await bookingAPI.cancelBooking(bookingId);
      setBookings(bookings.map(booking => 
        booking._id === bookingId 
          ? { ...booking, status: 'cancelled' as BookingStatus }
          : booking
      ));
      setError('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to cancel booking');
    } finally {
      setCancelLoading(null);
    }
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString();
  };

  const calcEndTime = (start?: string, duration?: number): string => {
    if (!start || typeof duration !== 'number' || isNaN(duration)) return '--:--';
    const parts = start.split(':');
    if (parts.length !== 2) return '--:--';
    const [h, m] = parts.map((n) => parseInt(n, 10));
    if (isNaN(h) || isNaN(m)) return '--:--';
    const total = h * 60 + m + duration;
    const endH = Math.floor((total % (24 * 60)) / 60);
    const endM = total % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(endH)}:${pad(endM)}`;
  };

  if (!isAuthenticated()) {
    return (
      <div className="container">
        <div className="card">
          <p style={{ textAlign: 'center' }}>
            Please login to view your bookings.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container">
        <h2 style={{ marginBottom: '24px' }}>My Bookings</h2>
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
      <h2 style={{ marginBottom: '24px' }}>My Bookings</h2>
      
      {error && (
        <div className="alert alert-error">
          <span>{error}</span>
          <div>
            <button className="btn btn-secondary" onClick={fetchMyBookings}>Retry</button>
            <button className="close" onClick={() => setError('')}>×</button>
          </div>
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="card" style={{ textAlign: 'center' }}>
          <p style={{ color: '#666', marginBottom: 12 }}>
            You don't have any bookings yet.
          </p>
          <button className="btn btn-primary" onClick={fetchMyBookings}>Refresh</button>
        </div>
      ) : (
        <div className="grid grid-2">
          {bookings.map((booking) => (
            <div key={booking._id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ color: 'var(--primary)', margin: 0 }}>{booking.service}</h3>
                <span className={`badge badge-${booking.status}`}>{booking.status}</span>
              </div>
              <p style={{ marginBottom: '8px' }}>
                <strong>Date:</strong> {formatDate(booking.date)}
              </p>
              <p style={{ marginBottom: '8px' }}>
                <strong>Time:</strong> {booking.startTime} - {('endTime' in booking && booking.endTime) ? booking.endTime : calcEndTime(booking.startTime, booking.durationMinutes)}
              </p>
              <p style={{ marginBottom: '8px' }}>
                <strong>Duration:</strong> {booking.durationMinutes} min
              </p>
              {booking.notes && (
                <p style={{ marginBottom: '16px', color: '#666' }}>
                  <strong>Notes:</strong> {booking.notes}
                </p>
              )}
              <p style={{ marginBottom: '16px', fontSize: '14px', color: '#666' }}>
                <strong>Booked on:</strong> {booking.createdAt ? formatDate(booking.createdAt) : 'Unknown'}
              </p>
              
              {booking.status === 'pending' && (
                <button
                  className="btn btn-danger"
                  onClick={() => handleCancelBooking(booking._id)}
                  disabled={cancelLoading === booking._id}
                  style={{ width: '100%' }}
                >
                  {cancelLoading === booking._id ? 'Cancelling...' : 'Cancel Booking'}
                </button>
              )}
              
              {booking.status === 'cancelled' && (
                <div style={{ 
                  padding: '8px', 
                  backgroundColor: '#f8d7da', 
                  borderRadius: '4px',
                  textAlign: 'center',
                  color: '#721c24'
                }}>
                  This booking has been cancelled
                </div>
              )}
              
              {booking.status === 'confirmed' && (
                <div style={{ 
                  padding: '8px', 
                  backgroundColor: '#d4edda', 
                  borderRadius: '4px',
                  textAlign: 'center',
                  color: '#155724'
                }}>
                  Booking confirmed
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyBookings;
