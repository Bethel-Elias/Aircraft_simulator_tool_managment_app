const Tool = require("../Models/toolModel");

const validId = (id) => Number.isInteger(Number(id)) && Number(id) > 0;

const statuses = [
  "AVAILABLE",
  "ISSUED",
  "MAINTENANCE",
  "CALIBRATION",
  "MISSING",
  "SCRAPPED",
];

const conditions = ["SERVICEABLE", "DAMAGED", "UNSERVICEABLE"];

const getTools = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));

    const result = await Tool.getAll({
      search: String(req.query.search || ""),
      status: req.query.status || "",
      category_id: req.query.category_id || "",
      location: req.query.location || "",
      page,
      limit,
    });

    return res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Get tools:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve tools.",
    });
  }
};

const getTool = async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid tool ID.",
      });
    }

    const data = await Tool.getById(req.params.id);

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Tool not found.",
      });
    }

    return res.json({ success: true, data });
  } catch (error) {
    console.error("Get tool:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve tool.",
    });
  }
};

const createTool = async (req, res) => {
  try {
    const {
      tool_id,
      tool_name,
      condition_status = "SERVICEABLE",
      category_id,
      purchase_date,
    } = req.body;

    if (!tool_id?.trim() || !tool_name?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Tool ID and tool name are required.",
      });
    }

    if (!conditions.includes(condition_status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid tool condition.",
      });
    }

    if (
      category_id !== undefined &&
      category_id !== null &&
      category_id !== "" &&
      !validId(category_id)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID.",
      });
    }

    const data = await Tool.create({
      ...req.body,
      tool_id: tool_id.trim(),
      tool_name: tool_name.trim(),
      category_id: category_id || null,
      condition_status,
      purchase_date: purchase_date || null,
    });

    return res.status(201).json({
      success: true,
      message: "Tool created successfully",
      data,
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Tool ID or serial number already exists.",
      });
    }

    console.error("Create tool:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create tool.",
    });
  }
};

const updateTool = async (req, res) => {
  try {
    const { id } = req.params;

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid tool ID.",
      });
    }

    const existing = await Tool.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Tool not found.",
      });
    }

    const { tool_id, tool_name, condition_status, category_id } = req.body;

    if (!tool_id?.trim() || !tool_name?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Tool ID and tool name are required.",
      });
    }

    if (!conditions.includes(condition_status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid tool condition.",
      });
    }

    if (
      category_id !== undefined &&
      category_id !== null &&
      category_id !== "" &&
      !validId(category_id)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID.",
      });
    }

    const data = await Tool.update(id, {
      ...req.body,
      tool_id: tool_id.trim(),
      tool_name: tool_name.trim(),
      category_id: category_id || null,
    });

    return res.json({
      success: true,
      message: "Tool updated successfully",
      data,
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Tool ID or serial number already exists.",
      });
    }

    console.error("Update tool:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update tool.",
    });
  }
};

const changeToolStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid tool ID.",
      });
    }

    if (!statuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid tool status.",
      });
    }

    const existing = await Tool.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Tool not found.",
      });
    }

    // Prevent manual status changes that conflict with
    // an active issue transaction.
    if (existing.status === "ISSUED" && status !== "ISSUED") {
      return res.status(409).json({
        success: false,
        message: "Return or resolve the active issue before changing status.",
      });
    }

    const data = await Tool.updateStatus(id, status);

    return res.json({
      success: true,
      message: "Tool status updated successfully",
      data: {
        id: data.id,
        status: data.status,
      },
    });
  } catch (error) {
    console.error("Change tool status:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update tool status.",
    });
  }
};

const deleteTool = async (req, res) => {
  try {
    const { id } = req.params;

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid tool ID.",
      });
    }

    const existing = await Tool.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Tool not found.",
      });
    }

    if (existing.status === "ISSUED") {
      return res.status(409).json({
        success: false,
        message: "An issued tool cannot be deleted.",
      });
    }

    await Tool.remove(id);

    return res.json({
      success: true,
      message: "Tool deleted successfully",
      data: { id: Number(id) },
    });
  } catch (error) {
    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({
        success: false,
        message:
          "This tool has transaction or calibration history and cannot be deleted.",
      });
    }

    console.error("Delete tool:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete tool.",
    });
  }
};

const getToolHistory = async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid tool ID.",
      });
    }

    const tool = await Tool.getById(req.params.id);

    if (!tool) {
      return res.status(404).json({
        success: false,
        message: "Tool not found.",
      });
    }

    const data = await Tool.getHistory(req.params.id);

    return res.json({ success: true, data });
  } catch (error) {
    console.error("Tool history:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve tool history.",
    });
  }
};

const getToolCalibration = async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid tool ID.",
      });
    }

    const tool = await Tool.getById(req.params.id);

    if (!tool) {
      return res.status(404).json({
        success: false,
        message: "Tool not found.",
      });
    }

    const data = await Tool.getCalibrationHistory(req.params.id);

    return res.json({ success: true, data });
  } catch (error) {
    console.error("Tool calibration:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve calibration history.",
    });
  }
};

module.exports = {
  getTools,
  getTool,
  createTool,
  updateTool,
  changeToolStatus,
  deleteTool,
  getToolHistory,
  getToolCalibration,
};
