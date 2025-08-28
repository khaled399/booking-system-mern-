// User types
export interface User {
  _id: string;
  name: string;
  email: string;
  role: "user" | "admin" | "manager";
  token?: string;
}

// Booking types
export type BookingStatus = "available" | "pending" | "confirmed" | "cancelled";

export interface Booking {
  _id: string;
  user?: User;

  service: string;
  date: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm (computed in backend)
  durationMinutes: number;
  status: BookingStatus;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

// API Response types
export interface ApiResponse<T> {
  status: string;
  data: T;
  message?: string;
  results?: number;
}

export interface BookingsResponse {
  bookings: Booking[];
}

export interface BookingResponse {
  booking: Booking;
}

export interface UserResponse {
  user: User;
}

// Form types
export interface LoginFormData {
  email: string;
  password: string;
}

export interface RegisterFormData {
  name: string;
  email: string;
  password: string;
  passwordConfirm: string;
}

export interface BookingFormData {
  service: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  durationMinutes: number;
  notes: string;
}

export interface CreateBookingData {
  service: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  durationMinutes: number;
  notes: string;
  status: BookingStatus;
}

// Auth Context types
export interface AuthContextType {
  user: User | null;
  login: (userData: User, token: string) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
  isAdmin: () => boolean;
  loading: boolean;
}
