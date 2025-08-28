const mongoose = require("mongoose");

const BusinessHoursSchema = new mongoose.Schema(
  {
    open: {
      type: String, // HH:mm
      required: false,
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/u, "open must be in HH:mm format"],
      default: undefined,
    },
    close: {
      type: String, // HH:mm
      required: false,
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/u, "close must be in HH:mm format"],
      default: undefined,
    },
  },
  { _id: false }
);

const ServiceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Service must have a name"],
      trim: true,
      minlength: [2, "Service name must be at least 2 characters"],
      maxlength: [100, "Service name must be at most 100 characters"],
      unique: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description can't exceed 500 characters"],
    },
    defaultDurationMinutes: {
      type: Number,
      required: [true, "Service must have a default duration"],
      min: [15, "Minimum duration is 15 minutes"],
      max: [480, "Maximum duration is 480 minutes (8 hours)"],
    },
    businessHours: {
      type: BusinessHoursSchema,
      required: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Service", ServiceSchema);
