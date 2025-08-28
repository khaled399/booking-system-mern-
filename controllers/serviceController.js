const asyncHandler = require("express-async-handler");
const Service = require("../models/ServiceModel");
const ApiError = require("../utils/apiError");

// @desc    Create a new service (admin)
// @route   POST /api/services
// @access  Protected (admin)
exports.createService = asyncHandler(async (req, res, next) => {
  const payload = { ...req.body, createdBy: req.user?._id };
  const service = await Service.create(payload);
  res.status(201).json({ status: "success", data: { service } });
});

// @desc    Get all services (public: active only; admin: all)
// @route   GET /api/services
// @access  Public (filters applied)
exports.getServices = asyncHandler(async (req, res) => {
  const isAdmin = req.user && ["admin", "manager"].includes(req.user.role);
  const filter = isAdmin ? {} : { active: true };
  const query = Service.find(filter).sort({ name: 1 });
  if (isAdmin) query.populate({ path: "createdBy", select: "name email" });
  const services = await query;
  res.status(200).json({ status: "success", results: services.length, data: { services } });
});

// @desc    Get service by id (public if active, otherwise admin-only)
// @route   GET /api/services/:id
// @access  Public/Admin
exports.getServiceById = asyncHandler(async (req, res, next) => {
  const service = await Service.findById(req.params.id);
  if (!service) return next(new ApiError("Service not found", 404));
  if (!service.active) {
    const isAdmin = req.user && ["admin", "manager"].includes(req.user.role);
    if (!isAdmin) return next(new ApiError("Service not available", 404));
  }
  res.status(200).json({ status: "success", data: { service } });
});

// @desc    Update a service (admin)
// @route   PATCH /api/services/:id
// @access  Protected (admin)
exports.updateService = asyncHandler(async (req, res, next) => {
  const service = await Service.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!service) return next(new ApiError("Service not found", 404));
  res.status(200).json({ status: "success", data: { service } });
});

// @desc    Toggle active flag (admin)
// @route   PATCH /api/services/:id/toggle
// @access  Protected (admin)
exports.toggleActive = asyncHandler(async (req, res, next) => {
  const service = await Service.findById(req.params.id);
  if (!service) return next(new ApiError("Service not found", 404));
  service.active = !service.active;
  await service.save();
  res.status(200).json({ status: "success", data: { service } });
});
