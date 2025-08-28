const { check } = require("express-validator");

exports.createServiceValidator = [
  check("name")
    .notEmpty()
    .withMessage("Service name is required")
    .isLength({ min: 2, max: 100 })
    .withMessage("Service name must be between 2 and 100 characters"),

  check("description")
    .optional()
    .isLength({ max: 500 })
    .withMessage("Description can't exceed 500 characters"),

  check("defaultDurationMinutes")
    .notEmpty()
    .withMessage("defaultDurationMinutes is required")
    .isInt({ min: 15, max: 480 })
    .withMessage("defaultDurationMinutes must be between 15 and 480"),

  // Optional business hours
  check("businessHours.open")
    .optional()
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage("businessHours.open must be in HH:mm format"),

  check("businessHours.close")
    .optional()
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage("businessHours.close must be in HH:mm format"),
];

exports.updateServiceValidator = [
  check("name")
    .optional()
    .isLength({ min: 2, max: 100 })
    .withMessage("Service name must be between 2 and 100 characters"),

  check("description")
    .optional()
    .isLength({ max: 500 })
    .withMessage("Description can't exceed 500 characters"),

  check("defaultDurationMinutes")
    .optional()
    .isInt({ min: 15, max: 480 })
    .withMessage("defaultDurationMinutes must be between 15 and 480"),

  check("businessHours.open")
    .optional()
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage("businessHours.open must be in HH:mm format"),

  check("businessHours.close")
    .optional()
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage("businessHours.close must be in HH:mm format"),

  check("active")
    .optional()
    .isBoolean()
    .withMessage("active must be a boolean"),
];
