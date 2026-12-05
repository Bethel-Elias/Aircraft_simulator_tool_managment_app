const express = require("express");
const router = express.Router();

const maintenanceController = require("../Controllers/maintenanceController");

const authenticateToken = require("../Middlewares/ authMiddleware");
const authorizeRoles = require("../Middlewares/authorizeMiddleware");

const maintenanceWriters = [
  "ADMIN",
  "MANAGER",
  "SUPERVISOR",
  "TOOL_CONTROLLER",
  "TECHNICIAN",
];

const maintenanceManagers = [
  "ADMIN",
  "MANAGER",
  "SUPERVISOR",
  "TOOL_CONTROLLER",
];

const technicianManagers = ["ADMIN", "MANAGER", "SUPERVISOR"];

// All routes require authentication
router.use(authenticateToken);

// View maintenance
router.get("/", maintenanceController.getAll);
router.get("/:id", maintenanceController.getById);

// Report maintenance
router.post(
  "/",
  authorizeRoles(...maintenanceWriters),
  maintenanceController.create
);

// Update maintenance information
router.put(
  "/:id",
  authorizeRoles(...maintenanceManagers),
  maintenanceController.update
);

// Change maintenance status
router.patch(
  "/:id/status",
  authorizeRoles(...maintenanceWriters),
  maintenanceController.updateStatus
);

// Assign technician
router.patch(
  "/:id/assign",
  authorizeRoles(...technicianManagers),
  maintenanceController.assignTechnician
);

// Complete maintenance
router.post(
  "/:id/complete",
  authorizeRoles(...maintenanceWriters),
  maintenanceController.complete
);

// Delete completed maintenance record
router.delete(
  "/:id",
  authorizeRoles(...technicianManagers),
  maintenanceController.deleteRecord
);

module.exports = router;
