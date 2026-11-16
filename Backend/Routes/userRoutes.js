const express = require("express");
const router = express.Router();

const authenticateToken = require("../Middlewares/ authMiddleware");
const authorizeRoles = require("../Middlewares/authorizeMiddleware");
const userController = require("../Controllers/userController");

// Every route in this file requires a valid login.
router.use(authenticateToken);

// All authenticated users can view users.
router.get("/", userController.listUsers);
router.get("/:id", userController.getUser);

// ADMIN and MANAGER AND SUPERVISOR can view users.
router.get(
  "/",
  authorizeRoles("ADMIN", "MANAGER", "SUPERVISOR"),
  userController.listUsers
);

router.get(
  "/:id",
  authorizeRoles("ADMIN", "MANAGER", "SUPERVISOR"),
  userController.getUser
);

router.post(
  "/",
  authorizeRoles("ADMIN", "MANAGER", "SUPERVISOR"),
  userController.createUser
);

router.put(
  "/:id",
  authorizeRoles("ADMIN", "MANAGER", "SUPERVISOR"),
  userController.updateUser
);

router.delete(
  "/:id",
  authorizeRoles("ADMIN", "MANAGER", "SUPERVISOR"),
  userController.deactivateUser
);

router.patch(
  "/:id/status",
  authorizeRoles("ADMIN", "MANAGER", "SUPERVISOR"),
  userController.updateUserStatus
);

module.exports = router;
