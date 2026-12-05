const transactionModel = require("../Models/transactionModel");

// ==========================================
// ERROR HANDLER
// ==========================================

const handleError = (res, error, message) => {
  console.error(message, error);

  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || message,
  });
};

// ==========================================
// VALIDATION HELPERS
// ==========================================

const isValidId = (value) =>
  Number.isInteger(Number(value)) && Number(value) > 0;

const validConditions = ["SERVICEABLE", "DAMAGED", "UNSERVICEABLE"];

// ==========================================
// GET ALL TRANSACTIONS
// ==========================================
// GET /transactions

exports.getAll = async (req, res) => {
  try {
    const records = await transactionModel.getAll();

    return res.status(200).json({
      success: true,
      data: records,
    });
  } catch (error) {
    return handleError(res, error, "Failed to retrieve transactions");
  }
};

// ==========================================
// GET TRANSACTION BY ID
// ==========================================
// GET /transactions/:id

exports.getById = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction ID",
      });
    }

    const record = await transactionModel.getById(id);

    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: record,
    });
  } catch (error) {
    return handleError(res, error, "Failed to retrieve transaction");
  }
};

// ==========================================
// ISSUE TOOL
// ==========================================
// POST /transactions/issue

exports.issue = async (req, res) => {
  try {
    const { tool_id, technician_id, simulator_id, expected_return, comments } =
      req.body;

    if (
      !isValidId(tool_id) ||
      !isValidId(technician_id) ||
      !expected_return ||
      Number.isNaN(Date.parse(expected_return))
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid tool, technician and expected return date are required",
      });
    }

    const record = await transactionModel.issue({
      tool_id: Number(tool_id),
      technician_id: Number(technician_id),
      simulator_id: simulator_id ? Number(simulator_id) : null,
      expected_return,
      comments,
      reported_by: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: "Tool issued successfully",
      data: record,
    });
  } catch (error) {
    return handleError(res, error, "Failed to issue tool");
  }
};

// ==========================================
// RETURN TOOL
// ==========================================
// POST /transactions/return

exports.returnTool = async (req, res) => {
  try {
    const { transaction_id, condition_after, comments } = req.body;

    if (
      !isValidId(transaction_id) ||
      !validConditions.includes(condition_after)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid transaction ID and condition after return are required",
      });
    }

    const record = await transactionModel.returnTool({
      transaction_id: Number(transaction_id),
      condition_after,
      comments,
      returned_by: req.user.id,
    });

    return res.status(200).json({
      success: true,
      message: "Tool returned successfully",
      data: record,
    });
  } catch (error) {
    return handleError(res, error, "Failed to return tool");
  }
};

// ==========================================
// TRANSFER TOOL
// ==========================================
// POST /transactions/transfer

exports.transfer = async (req, res) => {
  try {
    const { tool_id, technician_id, to_location, comments } = req.body;

    if (!isValidId(tool_id) || !to_location?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Valid tool ID and destination location are required",
      });
    }

    if (technician_id && !isValidId(technician_id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid technician ID",
      });
    }

    const record = await transactionModel.transfer({
      tool_id: Number(tool_id),
      technician_id: technician_id ? Number(technician_id) : null,
      to_location: to_location.trim(),
      comments,
      reported_by: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: "Tool transferred successfully",
      data: record,
    });
  } catch (error) {
    return handleError(res, error, "Failed to transfer tool");
  }
};

// ==========================================
// REPORT MISSING TOOL
// ==========================================
// POST /transactions/missing

exports.reportMissing = async (req, res) => {
  try {
    const { tool_id, comments } = req.body;

    if (!isValidId(tool_id)) {
      return res.status(400).json({
        success: false,
        message: "Valid tool ID is required",
      });
    }

    const record = await transactionModel.reportMissing({
      tool_id: Number(tool_id),
      technician_id: null,
      comments,
      reported_by: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: "Missing tool reported successfully",
      data: record,
    });
  } catch (error) {
    return handleError(res, error, "Failed to report missing tool");
  }
};

// ==========================================
// REPORT DAMAGED TOOL
// ==========================================
// POST /transactions/damaged

exports.reportDamaged = async (req, res) => {
  try {
    const { tool_id, comments } = req.body;

    if (!isValidId(tool_id)) {
      return res.status(400).json({
        success: false,
        message: "Valid tool ID is required",
      });
    }

    const record = await transactionModel.reportDamaged({
      tool_id: Number(tool_id),
      technician_id: null,
      comments,
      reported_by: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: "Damaged tool reported successfully",
      data: record,
    });
  } catch (error) {
    return handleError(res, error, "Failed to report damaged tool");
  }
};
