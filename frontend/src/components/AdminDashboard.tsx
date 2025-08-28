import React, { useState, useEffect } from 'react';
import { adminAPI, bookingAPI } from '../services/api';
import { toast } from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { Booking, BookingStatus, CreateBookingData } from '../types';

interface NewBookingForm {
  service: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  durationMinutes: number;
  notes: string;
}

const AdminDashboard: React.FC = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [updateLoading, setUpdateLoading] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState<boolean>(false);
  const [createLoading, setCreateLoading] = useState<boolean>(false);
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof NewBookingForm, string>>>({});
  const [newBooking, setNewBooking] = useState<NewBookingForm>({
    service: '',
    date: '',
    startTime: '',
    durationMinutes: 60,
    notes: ''
  });
  const { isAdmin } = useAuth();

  useEffect(() => {
    if (isAdmin()) {
      fetchAllBookings();
    }
  }, [isAdmin]);

  const fetchAllBookings = async (): Promise<void> => {
    try {
      const response = await adminAPI.getAllBookings();
      const bookingsData = response.data.data.bookings || [];
      setBookings(bookingsData);
    } catch (err: any) {
      setError('Failed to fetch bookings');
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  // (services fetching removed)

  const handleStatusUpdate = async (bookingId: string, newStatus: BookingStatus): Promise<void> => {
    setUpdateLoading(bookingId);
    try {
      await adminAPI.updateBookingStatus(bookingId, newStatus);
      setBookings(bookings.map(booking => 
        booking._id === bookingId 
          ? { ...booking, status: newStatus }
          : booking
      ));
      toast.success(`Booking ${bookingId} updated to ${newStatus}`);
      setError('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update booking status');
    } finally {
      setUpdateLoading(null);
    }
  };

  const handleDeleteBooking = async (bookingId: string): Promise<void> => {
    const bookingToDelete = bookings.find(b => b._id === bookingId);
    if (!bookingToDelete?.user?.name || !window.confirm('Are you sure you want to delete this booking?')) {
      return;
    }

    setUpdateLoading(bookingId);
    try {
      await adminAPI.deleteBooking(bookingId);
      setBookings(bookings.filter(booking => booking._id !== bookingId));
      toast.success(`Booking for ${bookingToDelete.user.name} on ${new Date(bookingToDelete.startTime).toLocaleDateString()} deleted`);
      setError('');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to delete booking');
    } finally {
      setUpdateLoading(null);
    }
  };

  const handleCreateBooking = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    // Inline validation
    const errs: Partial<Record<keyof NewBookingForm, string>> = {};
    if (!newBooking.service.trim()) errs.service = 'Service is required';
    if (!newBooking.date) errs.date = 'Date is required';
    if (!newBooking.startTime) errs.startTime = 'Start time is required';
    if (
      typeof newBooking.durationMinutes !== 'number' ||
      isNaN(newBooking.durationMinutes) ||
      newBooking.durationMinutes < 15 ||
      newBooking.durationMinutes > 480
    ) {
      errs.durationMinutes = 'Duration must be between 15 and 480 minutes';
    }
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) {
      setError('Please fix the highlighted fields');
      return;
    }

    setCreateLoading(true);
    try {
      const createData: CreateBookingData = {
        service: newBooking.service,
        date: newBooking.date,
        startTime: newBooking.startTime,
        durationMinutes: newBooking.durationMinutes,
        notes: newBooking.notes,
        status: 'available' as BookingStatus,
      };
      const response = await bookingAPI.createBooking(createData);
      const newBookingData = response.data.data.booking;
      setBookings([newBookingData, ...bookings]);
      setNewBooking({ service: '', date: '', startTime: '', durationMinutes: 60, notes: '' });
      setShowCreateForm(false);
      toast.success('New booking slot created successfully');
      setError('');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create booking');
    } finally {
      setCreateLoading(false);
    }
  };

  const formatDate = (dateString: string): string => {
    if (!dateString) return 'Invalid Date';
    const date = new Date(dateString);
    return isNaN(date.getTime()) ? 'Invalid Date' : date.toLocaleDateString();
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

  if (!isAdmin()) {
    return (
      <div className="container">
        <div className="card">
          <p style={{ textAlign: 'center', color: '#dc3545' }}>
            Access denied. Admin privileges required.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2>Admin Dashboard</h2>
        <button 
          className="btn btn-primary"
          onClick={() => setShowCreateForm(!showCreateForm)}
        >
          {showCreateForm ? 'Cancel' : 'Create New Slot'}
        </button>
      </div>
      
      {error && (
        <div className="alert alert-error">
          <span>{error}</span>
          <button className="close" onClick={() => setError('')}>×</button>
        </div>
      )}

      {showCreateForm && (
        <div className="card" style={{ marginBottom: '24px' }}>
          <h3 style={{ marginBottom: '16px' }}>Create New Booking Slot</h3>
          <form onSubmit={handleCreateBooking}>
            <div className="grid grid-2">
              <div className="form-group">
              <label className="form-label">Service</label>
              <input
                type="text"
                className="form-input"
                value={newBooking.service}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setNewBooking({ ...newBooking, service: e.target.value })
                }
                required
              />
              {formErrors.service && <small style={{ color: '#dc3545' }}>{formErrors.service}</small>}
            </div>
            <div className="form-group">
              <label className="form-label">Date</label>
              <input
                type="date"
                className="form-input"
                value={newBooking.date}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setNewBooking({ ...newBooking, date: e.target.value })}
                required
              />
              {formErrors.date && <small style={{ color: '#dc3545' }}>{formErrors.date}</small>}
            </div>
            <div className="form-group">
              <label className="form-label">Start Time</label>
              <input
                type="time"
                className="form-input"
                value={newBooking.startTime}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setNewBooking({ ...newBooking, startTime: e.target.value })}
                step={900}
                required
              />
              {formErrors.startTime && <small style={{ color: '#dc3545' }}>{formErrors.startTime}</small>}
            </div>
            <div className="form-group">
              <label className="form-label">Duration (minutes)</label>
              <input
                type="number"
                className="form-input"
                value={newBooking.durationMinutes}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setNewBooking({ ...newBooking, durationMinutes: parseInt(e.target.value || '0', 10) })}
                min={15}
                max={480}
                step={15}
                required
              />
              {formErrors.durationMinutes && <small style={{ color: '#dc3545' }}>{formErrors.durationMinutes}</small>}
            </div>
            </div>
            <div className="form-group">
              <label className="form-label">Notes (Optional)</label>
              <textarea
                className="form-input"
                rows={3}
                value={newBooking.notes}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => 
                  setNewBooking({...newBooking, notes: e.target.value})}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={createLoading}>
              {createLoading ? 'Creating...' : 'Create Slot'}
            </button>
          </form>
        </div>
      )}

      <div className="grid grid-2">
        {bookings.map((booking) => (
          <div key={booking._id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ color: 'var(--primary)', margin: 0 }}>{booking.service}</h3>
              <span className={`badge badge-${booking.status || 'unknown'}`}>{booking.status}</span>
            </div>
            
            <p style={{ marginBottom: '8px' }}>
              <strong>Date:</strong> {formatDate(booking.date)}
            </p>
            <p style={{ marginBottom: '8px' }}>
              <strong>Time:</strong> {booking.startTime} - {('endTime' in booking && booking.endTime) ? booking.endTime : calcEndTime(booking.startTime, booking.durationMinutes)}
            </p>
            
            {booking.user && (
              <p style={{ marginBottom: '8px' }}>
                <strong>User:</strong> {booking.user.name} ({booking.user.email})
              </p>
            )}
            
            {booking.notes && (
              <p style={{ marginBottom: '16px', color: '#666' }}>
                <strong>Notes:</strong> {booking.notes}
              </p>
            )}

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {booking.status === 'pending' && (
                <button
                  className="btn btn-primary"
                  onClick={() => handleStatusUpdate(booking._id, 'confirmed')}
                  disabled={updateLoading === booking._id}
                  style={{ flex: 1 }}
                >
                  Confirm
                </button>
              )}
              
              {(booking.status === 'pending' || booking.status === 'confirmed') && (
                <button
                  className="btn btn-secondary"
                  onClick={() => handleStatusUpdate(booking._id, 'cancelled')}
                  disabled={updateLoading === booking._id}
                  style={{ flex: 1 }}
                >
                  Cancel
                </button>
              )}
              
              <button
                className="btn btn-danger"
                onClick={() => handleDeleteBooking(booking._id)}
                disabled={updateLoading === booking._id}
                style={{ flex: 1 }}
              >
                {updateLoading === booking._id ? 'Loading...' : 'Delete'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {bookings.length === 0 && (
        <div className="card">
          <p style={{ textAlign: 'center', color: '#666' }}>
            No bookings found. Create some booking slots to get started.
          </p>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
