const express = require("express");
const router = express.Router();

const transactionController = require("../Controllers/ transactionController");

const authenticateToken = require("../Middlewares/ authMiddleware");
const authorizeRoles = require("../Middlewares/authorizeMiddleware");

// ==========================================
// ROLE PERMISSIONS
// ==========================================

const transactionWriters = [
  "ADMIN",
  "MANAGER",
  "SUPERVISOR",
  "TOOL_CONTROLLER",
  "TECHNICIAN",
];

// ==========================================
// AUTHENTICATION
// ==========================================

router.use(authenticateToken);

// ==========================================
// VIEW TRANSACTIONS
// ==========================================

router.get("/", transactionController.getAll);

router.get("/:id", transactionController.getById);

// ==========================================
// ISSUE TOOL
// ==========================================

router.post(
  "/issue",
  authorizeRoles(...transactionWriters),
  transactionController.issue
);

// ==========================================
// RETURN TOOL
// ==========================================

router.post(
  "/return",
  authorizeRoles(...transactionWriters),
  transactionController.returnTool
);

// ==========================================
// TRANSFER TOOL
// ==========================================

router.post(
  "/transfer",
  authorizeRoles(...transactionWriters),
  transactionController.transfer
);

// ==========================================
// REPORT MISSING TOOL
// ==========================================

router.post(
  "/missing",
  authorizeRoles(...transactionWriters),
  transactionController.reportMissing
);

// ==========================================
// REPORT DAMAGED TOOL
// ==========================================

router.post(
  "/damaged",
  authorizeRoles(...transactionWriters),
  transactionController.reportDamaged
);

module.exports = router;
