const express = require("express");
const {
  createService,
  getServices,
  getServiceById,
  updateService,
  toggleActive,
} = require("../controllers/serviceController");
const { protectRoute, allowedTo } = require("../controllers/authController");
const validator = require("../middlewares/validatorMiddleware");
const {
  createServiceValidator,
  updateServiceValidator,
} = require("../validators/serviceValidator");

const router = express.Router();

// Public endpoints
router.get("/", getServices);
router.get("/:id", getServiceById);

// Admin endpoints
router.post(
  "/",
  protectRoute,
  allowedTo("admin", "manager"),
  createServiceValidator,
  validator,
  createService
);

router.patch(
  "/:id",
  protectRoute,
  allowedTo("admin", "manager"),
  updateServiceValidator,
  validator,
  updateService
);

router.patch(
  "/:id/toggle",
  protectRoute,
  allowedTo("admin", "manager"),
  toggleActive
);

module.exports = router;
