const express = require("express");
const router = express.Router();

const {
  getTools,
  getTool,
  createTool,
  updateTool,
  changeToolStatus,
  deleteTool,
  getToolHistory,
  getToolCalibration,
} = require("../Controllers/toolController");

const  authenticateToken  = require("../Middlewares/ authMiddleware");
const  authorizeRoles  = require("../Middlewares/authorizeMiddleware");

router.use(authenticateToken);

const canManageTools = authorizeRoles(
  "ADMIN",
  "MANAGER",
  "SUPERVISOR",
  "TOOL_CONTROLLER"
);

router.get("/", getTools);
router.get("/:id/history", getToolHistory);
router.get("/:id/calibration", getToolCalibration);
router.get("/:id", getTool);

router.post("/", canManageTools, createTool);
router.put("/:id", canManageTools, updateTool);
router.patch("/:id/status", canManageTools, changeToolStatus);
router.delete("/:id", canManageTools, deleteTool);

module.exports = router;
