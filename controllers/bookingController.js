const asyncHandler = require("express-async-handler");
const Booking = require("../models/BookingModel");
const ApiError = require("../utils/apiError");
const sendEmail = require("../utils/sendEmail");
const User = require("../models/userModel");

// @desc    Create new booking time slot (admin/manager)
// @route   POST /api/bookings
// @access  Protected (admin, manager)
exports.createBooking = asyncHandler(async (req, res, next) => {
  const { service, date, startTime, durationMinutes, notes } = req.body;
  if (!service || !date || !startTime || durationMinutes == null) {
    return next(new ApiError("service, date, startTime and durationMinutes are required", 400));
  }

  // Normalize date to start of day (00:00) to group all time slots by day
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);

  // Fetch same-day slots to prevent overlapping times
  const sameDay = await Booking.find({
    date: day,
    status: { $in: ["available", "pending", "confirmed"] },
  });

  // Helper to convert HH:mm to minutes since 00:00
  const toMinutes = (hhmm) => {
    const [h, m] = String(hhmm)
      .split(":")
      .map((n) => parseInt(n, 10));
    return h * 60 + m;
  };

  const resolvedDuration = parseInt(durationMinutes, 10);
  if (isNaN(resolvedDuration)) {
    return next(new ApiError("durationMinutes must be a valid number", 400));
  }

  const startMin = toMinutes(startTime);
  const endMin = startMin + resolvedDuration;

  // Overlap check: A.start < B.end && B.start < A.end
  const isOverlap = sameDay.some((b) => {
    const bStart = toMinutes(b.startTime);
    const bEnd = bStart + b.durationMinutes;
    return startMin < bEnd && bStart < endMin;
  });

  if (isOverlap) {
    return next(
      new ApiError(
        "This time overlaps with an existing slot on the same day",
        400
      )
    );
  }

  // (Per-service business hours check removed)

  const booking = await Booking.create({
    service,
    date: day,
    startTime,
    durationMinutes: resolvedDuration,
    notes,
    status: "available",
  });

  res.status(201).json({
    status: "success",
    data: { booking },
  });
});

// @desc    User books an available booking slot
// @route   PATCH /api/bookings/:id/book
// @access  Protected (user)
exports.bookAppointment = asyncHandler(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    return next(new ApiError("Booking slot not found", 404));
  }

  if (booking.user) {
    return next(new ApiError("This slot is already booked", 400));
  }

  // حجز - Set to pending for admin approval
  booking.user = req.user._id;
  booking.status = "pending";
  await booking.save();

  // إرسال إيميل للمستخدم
  const user = await User.findById(req.user._id);

  const message = `Hello ${user.name},\n\nYour appointment request for "${booking.service}" on ${booking.date} has been submitted and is pending approval.\n\nYou will receive another email once it's confirmed by our team.\n\nThank you!`;

  await sendEmail({
    email: user.email,
    subject: "Appointment Request Submitted - Pending Approval ⏳",
    message,
  });

  res.status(200).json({
    status: "success",
    message: "Appointment request submitted and pending approval",
    data: { booking },
  });
});
// @desc    Get all available bookings
// @route   GET /api/bookings/available
// @access  Public or Protected (حسب ما تحب)
exports.getAvailableBookings = asyncHandler(async (req, res) => {
  const availableBookings = await Booking.find({ status: "available" }).sort({
    date: 1,
    startTime: 1,
  });

  res.status(200).json({
    status: "success",
    results: availableBookings.length,
    data: {
      bookings: availableBookings,
    },
  });
});

// @desc    Get logged-in user's bookings
// @route   GET /api/bookings/my-bookings
// @access  Protected (user)
exports.getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id });

  res.status(200).json({
    status: "success",
    results: bookings.length,
    data: { bookings },
  });
});

// @desc    Cancel a booking by the logged-in user
// @route   PATCH /api/bookings/:id/cancel
// @access  Protected (user)
exports.cancelBooking = asyncHandler(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    return next(new ApiError("Booking not found", 404));
  }

  // Ensure the booking belongs to the logged-in user
  if (!booking.user || booking.user.toString() !== req.user._id.toString()) {
    return next(new ApiError("You can only cancel your own bookings", 403));
  }

  // Prevent canceling if already cancelled or completed
  if (["cancelled", "completed"].includes(booking.status)) {
    return next(new ApiError(`Cannot cancel a ${booking.status} booking`, 400));
  }

  // Get user info before removing association
  const user = await User.findById(booking.user);

  // Reset booking status and remove user association
  booking.status = "available";
  booking.user = undefined;

  await booking.save();

  // Send cancellation confirmation email to user
  if (user) {
    const message = `Hello ${user.name},\n\nThis email confirms that you have successfully cancelled your appointment for "${booking.service}" scheduled on ${booking.date}.\n\nThe time slot is now available for other users to book.\n\nIf you need to reschedule, please visit our booking system to select a new appointment time.\n\nThank you!`;

    try {
      await sendEmail({
        email: user.email,
        subject: "Appointment Cancellation Confirmed 🗓️",
        message,
      });
    } catch (error) {
      console.log("Cancellation email sending failed:", error.message);
    }
  }

  res.status(200).json({
    status: "success",
    message: "Booking canceled successfully and confirmation email sent",
    data: { booking },
  });
});
