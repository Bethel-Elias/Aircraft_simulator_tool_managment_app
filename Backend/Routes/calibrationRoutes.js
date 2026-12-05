const express = require("express");
const router = express.Router();

const {
  getAll,
  getById,
  getTools,
  create,
  update,
  remove,
  getSummary,
} = require("../Controllers/calibrationController");

const authenticateToken = require("../Middlewares/ authMiddleware");
const authorizeRoles = require("../Middlewares/authorizeMiddleware");

router.use(authenticateToken);

const canManageCalibration = authorizeRoles(
  "ADMIN",
  "MANAGER",
  "SUPERVISOR",
  "TOOL_CONTROLLER",
  "CALIBRATION_OFFICER",
  "TECHNICIAN"
);

// Read permissions
router.get("/summary", getSummary);
router.get("/tools", getTools);
router.get("/", getAll);
router.get("/:id", getById);

// Management permissions
router.post("/", canManageCalibration, create);
router.put("/:id", canManageCalibration, update);
router.delete("/:id", canManageCalibration, remove);

module.exports = router;
