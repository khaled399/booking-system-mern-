const { check } = require("express-validator");
const validatorMiddleware = require("../middlewares/validatorMiddleware");

exports.createBookingValidator = [
  check("service")
    .notEmpty()
    .withMessage("Service is required")
    .isLength({ min: 2, max: 100 })
    .withMessage("Service must be between 2 and 100 characters"),

  check("date")
    .notEmpty()
    .withMessage("Date is required")
    .isISO8601()
    .withMessage("Date must be a valid ISO8601 date")
    .custom((value, { req }) => {
      const dateOnly = new Date(value);
      if (isNaN(dateOnly.getTime())) throw new Error("Invalid date value");

      const now = new Date();
      const startTime = req.body.startTime; // HH:mm
      const dur = parseInt(req.body.durationMinutes, 10);

      // If startTime provided, validate date+time is in the future
      if (startTime && !isNaN(dur)) {
        const [h, m] = String(startTime).split(":").map((n) => parseInt(n, 10));
        const startDateTime = new Date(dateOnly);
        startDateTime.setHours(h, m, 0, 0);

        if (startDateTime <= now) {
          throw new Error("Start time must be in the future");
        }
      } else {
        // Fallback: date must be today or future (not in the past day)
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const bookingDay = new Date(dateOnly);
        bookingDay.setHours(0, 0, 0, 0);
        if (bookingDay < today) {
          throw new Error("Booking date must be today or in the future");
        }
      }

      // Limit: within next 1 year
      const oneYearFromNow = new Date();
      oneYearFromNow.setFullYear(now.getFullYear() + 1);
      if (dateOnly > oneYearFromNow) {
        throw new Error("Booking date cannot be more than 1 year in advance");
      }

      return true;
    }),

  // Validate start time in HH:mm (24h)
  check("startTime")
    .notEmpty()
    .withMessage("startTime is required")
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage("startTime must be in HH:mm format"),

  // Validate duration in minutes between 15 and 480
  check("durationMinutes")
    .notEmpty()
    .withMessage("durationMinutes is required")
    .isInt({ min: 15, max: 480 })
    .withMessage("durationMinutes must be between 15 and 480"),

  // Business hours check: 09:00 - 17:00 and end must be within hours
  check(["startTime", "durationMinutes"]).custom((value, { req }) => {
    const start = req.body.startTime;
    const dur = parseInt(req.body.durationMinutes, 10);
    if (!start || isNaN(dur)) return true; // other validators will catch empties

    const toMinutes = (hhmm) => {
      const [h, m] = hhmm.split(":").map((n) => parseInt(n, 10));
      return h * 60 + m;
    };
    const addMinutes = (m1, add) => m1 + add;

    const startMin = toMinutes(start);
    const endMin = addMinutes(startMin, dur);

    const businessStart = toMinutes("09:00");
    const businessEnd = toMinutes("17:00");

    if (startMin < businessStart) {
      throw new Error("Start time cannot be before business hours (09:00)");
    }
    if (endMin > businessEnd) {
      throw new Error("End time must be within business hours (until 17:00)");
    }
    return true;
  }),

  check("notes")
    .optional()
    .isLength({ max: 500 })
    .withMessage("Notes cannot exceed 500 characters"),

  validatorMiddleware,
];

// Validator for booking an appointment (user booking existing slot)
exports.bookAppointmentValidator = [
  check("id")
    .isMongoId()
    .withMessage("Invalid booking ID format"),
    
  validatorMiddleware,
];

// Validator for updating booking status (admin only)
exports.updateBookingStatusValidator = [
  check("status")
    .notEmpty()
    .withMessage("Status is required")
    .isIn(["available", "pending", "confirmed", "cancelled"])
    .withMessage("Status must be one of: available, pending, confirmed, cancelled"),
    
  validatorMiddleware,
];
