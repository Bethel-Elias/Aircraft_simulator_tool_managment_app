const express = require("express");
const router = express.Router();

const workOrderController = require("../Controllers/workOrderController");

// Important: remove the accidental space in the authMiddleware path.
const authenticateToken = require("../Middlewares/ authMiddleware");
const authorizeRoles = require("../Middlewares/authorizeMiddleware");

// Work order management permissions.
const workOrderManagers = ["ADMIN", "MANAGER", "SUPERVISOR"];

// Status management permissions.
const workOrderStatusRoles = ["ADMIN", "MANAGER", "SUPERVISOR", "TECHNICIAN"];

// All routes require authentication.
router.use(authenticateToken);

// View work orders.
router.get("/", workOrderController.getAll);
router.get("/:id", workOrderController.getById);

// Create work order.
router.post(
  "/",
  authorizeRoles(...workOrderManagers),
  workOrderController.create
);

// Update work order.
router.put(
  "/:id",
  authorizeRoles(...workOrderManagers),
  workOrderController.update
);

// Delete work order.
router.delete(
  "/:id",
  authorizeRoles(...workOrderManagers),
  workOrderController.remove
);

// Change work order status.
router.patch(
  "/:id/status",
  authorizeRoles(...workOrderStatusRoles),
  workOrderController.updateStatus
);

// Get assigned technicians.
router.get("/:id/technicians", workOrderController.getAssignedTechnicians);

// Assign or replace multiple technicians.
router.post(
  "/:id/assign",
  authorizeRoles(...workOrderManagers),
  workOrderController.assignTechnicians
);

// Remove one technician.
router.delete(
  "/:id/technicians/:technicianId",
  authorizeRoles(...workOrderManagers),
  workOrderController.removeTechnician
);

// View required tools.
router.get("/:id/tools", workOrderController.getRequiredTools);

// Add required tool.
router.post(
  "/:id/tools",
  authorizeRoles(...workOrderManagers),
  workOrderController.addRequiredTool
);

// Remove required tool.
router.delete(
  "/:id/tools/:toolId",
  authorizeRoles(...workOrderManagers),
  workOrderController.removeRequiredTool
);

module.exports = router;