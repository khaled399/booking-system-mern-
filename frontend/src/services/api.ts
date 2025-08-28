import axios, { AxiosResponse } from "axios";
import {
  ApiResponse,
  BookingsResponse,
  BookingResponse,
  UserResponse,
  LoginFormData,
  RegisterFormData,
  CreateBookingData,
} from "../types";

const API_BASE_URL = "http://localhost:5000/api";

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle response errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (
    userData: RegisterFormData
  ): Promise<AxiosResponse<ApiResponse<UserResponse>>> =>
    api.post("/auth/register", userData),
  login: (
    credentials: LoginFormData
  ): Promise<AxiosResponse<ApiResponse<UserResponse>>> =>
    api.post("/auth/login", credentials),
};

// (serviceAPI removed)

// Booking API
export const bookingAPI = {
  getAvailableBookings: (): Promise<
    AxiosResponse<ApiResponse<BookingsResponse>>
  > => api.get("/bookings/available"),
  getMyBookings: (): Promise<AxiosResponse<ApiResponse<BookingsResponse>>> =>
    api.get("/bookings/my-bookings"),
  bookAppointment: (
    bookingId: string
  ): Promise<AxiosResponse<ApiResponse<BookingResponse>>> =>
    api.patch(`/bookings/${bookingId}/book`),
  cancelBooking: (
    bookingId: string
  ): Promise<AxiosResponse<ApiResponse<BookingResponse>>> =>
    api.patch(`/bookings/${bookingId}/cancel`),
  createBooking: (
    bookingData: CreateBookingData
  ): Promise<AxiosResponse<ApiResponse<BookingResponse>>> =>
    api.post("/bookings", bookingData),
};

// Admin API
export const adminAPI = {
  getAllBookings: (): Promise<AxiosResponse<ApiResponse<BookingsResponse>>> =>
    api.get("/admin/bookings"),
  updateBookingStatus: (
    bookingId: string,
    status: string
  ): Promise<AxiosResponse<ApiResponse<BookingResponse>>> =>
    api.patch(`/admin/bookings/${bookingId}`, { status }),
  deleteBooking: (
    bookingId: string
  ): Promise<AxiosResponse<ApiResponse<{ message: string }>>> =>
    api.delete(`/admin/bookings/${bookingId}`),
};

export default api;
