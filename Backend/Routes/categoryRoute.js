const express = require("express");
const router = express.Router();

const {
  getCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory,
} = require("../Controllers/categoryController");

const  authenticateToken  = require("../Middlewares/ authMiddleware");
const  authorizeRoles  = require("../Middlewares/authorizeMiddleware");

router.use(authenticateToken);

router.get("/", getCategories);
router.get("/:id", getCategory);

router.post(
  "/",
  authorizeRoles("ADMIN", "MANAGER", "SUPERVISOR"),
  createCategory
);

router.put(
  "/:id",
  authorizeRoles("ADMIN", "MANAGER", "SUPERVISOR"),
  updateCategory
);

router.delete(
  "/:id",
  authorizeRoles("ADMIN", "MANAGER", "SUPERVISOR"),
  deleteCategory
);

module.exports = router;
