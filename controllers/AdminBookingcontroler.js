const asyncHandler = require("express-async-handler");
const Booking = require("../models/BookingModel");
const ApiError = require("../utils/apiError");
const User = require("../models/userModel");
const sendEmail = require("../utils/sendEmail");

// @desc    Get all bookings (Admin only)
// @route   GET /api/admin/bookings/:id
// @access  Protected (admin)
exports.getAllBookings = asyncHandler(async (req, res) => {
  const queryObj = {};

  // فلترة بالتاريخ
  if (req.query.date) {
    const date = new Date(req.query.date);
    const nextDay = new Date(date);
    nextDay.setDate(date.getDate() + 1);

    queryObj.date = {
      $gte: date,
      $lt: nextDay,
    };
  }

  // فلترة بالخدمة
  if (req.query.service) {
    queryObj.service = { $regex: req.query.service, $options: "i" }; // non-case sensitive
  }

  if (req.query.status) {
    queryObj.status = req.query.status;
  }

  const bookings = await Booking.find(queryObj).populate("user", "name email");

  res.status(200).json({
    status: "success",
    results: bookings.length,
    data: { bookings },
  });
});

// @desc    Update booking status (Admin only)
// @route   PATCH /api/admin/bookings/:id
// @access  Protected (admin)
exports.updateBookingStatus = asyncHandler(async (req, res, next) => {
  const { status } = req.body;

  const validStatuses = ["confirmed", "cancelled", "pending", "available"];
  if (!validStatuses.includes(status)) {
    return next(new ApiError("Invalid status value", 400));
  }

  const booking = await Booking.findById(req.params.id).populate("user", "name email");
  
  if (!booking) {
    return next(new ApiError("Booking not found", 404));
  }

  const oldStatus = booking.status;
  booking.status = status;
  await booking.save();

  // Send email notification to user when status changes
  if (booking.user && oldStatus !== status) {
    let emailSubject = "";
    let emailMessage = "";

    if (status === "confirmed") {
      emailSubject = "Appointment Confirmed ✅";
      emailMessage = `Hello ${booking.user.name},\n\nGreat news! Your appointment for "${booking.service}" on ${booking.date} has been confirmed by our team.\n\nWe look forward to seeing you!\n\nThank you!`;
    } else if (status === "cancelled") {
      emailSubject = "Appointment Cancelled ❌";
      emailMessage = `Hello ${booking.user.name},\n\nWe regret to inform you that your appointment for "${booking.service}" on ${booking.date} has been cancelled.\n\nPlease contact us if you have any questions or would like to reschedule.\n\nWe apologize for any inconvenience.`;
    }

    if (emailSubject && emailMessage) {
      try {
        await sendEmail({
          email: booking.user.email,
          subject: emailSubject,
          message: emailMessage,
        });
      } catch (error) {
        console.log("Email sending failed:", error.message);
      }
    }
  }

  res.status(200).json({
    status: "success",
    message: `Booking status updated to ${status}${booking.user ? " and user notified" : ""}`,
    data: { booking },
  });
});

// @desc    Delete a booking (Admin only)
// @route   DELETE /api/admin/bookings/:id
// @access  Protected (admin)
exports.deleteBooking = asyncHandler(async (req, res, next) => {
  const booking = await Booking.findByIdAndDelete(req.params.id);

  if (!booking) {
    return next(new ApiError("Booking not found", 404));
  }

  res.status(200).json({
    status: "success",
    message: "Booking deleted successfully",
  });
});

// @desc   AdminDashboard (Admin only)
// @route   GET /api/admin/bookings/:id
// @access  Protected (admin)
exports.getAdminDashboard = asyncHandler(async (req, res, next) => {
  const totalBookings = await Booking.countDocuments();
  const confirmedBookings = await Booking.countDocuments({
    status: "confirmed",
  });
  const cancelledBookings = await Booking.countDocuments({
    status: "cancelled",
  });
  const totalUsers = await User.countDocuments();

  res.status(200).json({
    status: "success",
    data: {
      totalBookings,
      confirmedBookings,
      cancelledBookings,
      totalUsers,
    },
  });
});

exports.searchBookings = asyncHandler(async (req, res, next) => {
  const queryObj = {};

  if (req.query.date) {
    queryObj.date = req.query.date;
  }

  if (req.query.service) {
    queryObj.service = req.query.service;
  }

  if (req.query.status) {
    queryObj.status = req.query.status;
  }

  const bookings = await Booking.find(queryObj).populate("user", "name email");

  res.status(200).json({
    status: "success",
    results: bookings.length,
    data: {
      bookings,
    },
  });
});
