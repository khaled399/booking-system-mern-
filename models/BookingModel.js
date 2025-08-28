const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    service: {
      type: String,
      required: [true, "Booking must have a service"],
    },
    date: {
      type: Date,
      required: [true, "Booking must have a date"],
    },
    // Time slot fields
    startTime: {
      type: String, // format: HH:mm (24h)
      required: [true, "Booking must have a start time"],
      match: [
        /^([01]\d|2[0-3]):([0-5]\d)$/u,
        "startTime must be in HH:mm format",
      ],
    },
    durationMinutes: {
      type: Number,
      required: [true, "Booking must have a duration in minutes"],
      min: [15, "Minimum duration is 15 minutes"],
      max: [480, "Maximum duration is 480 minutes (8 hours)"],
    },
    endTime: {
      type: String, // computed from startTime + durationMinutes
      required: [true, "Booking must have an end time"],
      match: [
        /^([01]\d|2[0-3]):([0-5]\d)$/u,
        "endTime must be in HH:mm format",
      ],
    },
    status: {
      type: String,
      enum: ["available", "pending", "confirmed", "cancelled"],
      default: "available",
    },
    notes: {
      type: String,
    },
  },
  { timestamps: true }
);

// Helper to add minutes to HH:mm and return HH:mm
function addMinutesToHHMM(hhmm, minutes) {
  const [h, m] = hhmm.split(":").map((n) => parseInt(n, 10));
  const total = h * 60 + m + minutes;
  const wrapped = ((total % 1440) + 1440) % 1440; // keep within day
  const hh = String(Math.floor(wrapped / 60)).padStart(2, "0");
  const mm = String(wrapped % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

// Compute endTime before validation if not provided or inconsistent
bookingSchema.pre("validate", function (next) {
  if (this.startTime && this.durationMinutes != null) {
    const computed = addMinutesToHHMM(this.startTime, this.durationMinutes);
    this.endTime = computed;
  }
  next();
});

module.exports = mongoose.model("Booking", bookingSchema);
