const express = require("express");
const router = express.Router();

const simulatorController = require("../Controllers/simulatorController");


const authenticateToken = require("../Middlewares/ authMiddleware");
const authorizeRoles = require("../Middlewares/authorizeMiddleware");

router.use(authenticateToken);

const canManageSimulators = authorizeRoles(
  "ADMIN",
  "MANAGER",
  "SUPERVISOR",
);

// View simulators
router.get("/", simulatorController.getSimulators);
router.get("/:id/status-history", simulatorController.getSimulatorStatusHistory);
router.get("/:id", simulatorController.getSimulator);
router.get("/:id/work-orders", simulatorController.getSimulatorWorkOrders);

// Manage simulators
router.post("/", canManageSimulators, simulatorController.createSimulator);
router.put("/:id", canManageSimulators, simulatorController.updateSimulator);
router.patch(
  "/:id/status",
  canManageSimulators,
  simulatorController.changeSimulatorStatus
);
router.delete("/:id", canManageSimulators, simulatorController.deleteSimulator);

module.exports = router;
