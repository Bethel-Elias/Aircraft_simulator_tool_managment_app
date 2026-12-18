const Category = require("../Models/categoryModel");

const validId = (id) => Number.isInteger(Number(id)) && Number(id) > 0;

const getCategories = async (req, res) => {
  try {
    const page = req.query.page === undefined ? 1 : Number(req.query.page);

    const limit = req.query.limit === undefined ? 10 : Number(req.query.limit);

    const search = String(req.query.search || "").trim();

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters.",
      });
    }

    if (search.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Search cannot exceed 100 characters.",
      });
    }

    const result = await Category.getPaginated({
      page,
      limit,
      search,
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error("Get categories:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve categories.",
    });
  }
};

const getCategory = async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID.",
      });
    }

    const data = await Category.getById(req.params.id);

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    return res.json({ success: true, data });
  } catch (error) {
    console.error("Get category:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve category.",
    });
  }
};

const createCategory = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Category name is required.",
      });
    }

    if (name.trim().length > 100) {
      return res.status(400).json({
        success: false,
        message: "Category name cannot exceed 100 characters.",
      });
    }

    const data = await Category.create({
      name: name.trim(),
      description,
    });

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      data,
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Category name already exists.",
      });
    }

    console.error("Create category:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create category.",
    });
  }
};

const updateCategory = async (req, res) => {
  try {
    const { name, description } = req.body;
    const { id } = req.params;

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID.",
      });
    }

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Category name is required.",
      });
    }

    const existing = await Category.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    const data = await Category.update(id, {
      name: name.trim(),
      description,
    });

    return res.json({
      success: true,
      message: "Category updated successfully",
      data,
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Category name already exists.",
      });
    }

    console.error("Update category:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update category.",
    });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID.",
      });
    }

    const existing = await Category.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    await Category.remove(id);

    return res.json({
      success: true,
      message: "Category deleted successfully",
      data: { id: Number(id) },
    });
  } catch (error) {
    console.error("Delete category:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete category.",
    });
  }
};

module.exports = {
  getCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory,
};
