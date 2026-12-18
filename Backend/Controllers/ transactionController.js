const transactionModel = require("../Models/transactionModel");
const notificationModel = require("../Models/notificationModel");
const { safeNotify } = require("../Utils/notificationHelper");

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


// GET /transactions?page=1&limit=10&search=&type=ALL

exports.getAll = async (req, res) => {
  try {
    const page =
      req.query.page === undefined ? 1 : Number(req.query.page);

    const limit =
      req.query.limit === undefined ? 10 : Number(req.query.limit);

    const search = String(req.query.search || "").trim();
    const type = String(req.query.type || "ALL").toUpperCase();

    const allowedTypes = [
      "ALL",
      "ISSUE",
      "TRANSFER",
      "MISSING",
      "DAMAGED",
    ];

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters",
      });
    }

    if (search.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Search must not exceed 100 characters",
      });
    }

    if (!allowedTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction type filter",
      });
    }

    const result = await transactionModel.getAll({
      page,
      limit,
      search,
      type,
    });

    const totalPages = Math.ceil(result.total / limit);

    return res.status(200).json({
      success: true,
      data: {
        records: result.records,
        stats: result.stats,
        pagination: {
          total: result.total,
          page,
          limit,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1 && totalPages > 0,
        },
      },
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to retrieve transactions"
    );
  }
};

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

    await safeNotify(() =>
      notificationModel.createNotification(
        Number(technician_id),
        "Tool Issued Successfully",
        `A tool (ID: ${tool_id}) has been issued to you.`,
        "SUCCESS"
      )
    );

    return res.status(201).json({
      success: true,
      message: "Tool issued successfully",
      data: record,
    });
  } catch (error) {
    return handleError(res, error, "Failed to issue tool");
  }
};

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

    // Get existing transaction before returning the tool
    const existing = await transactionModel.getById(Number(transaction_id));

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found",
      });
    }

    // Return the tool
    const record = await transactionModel.returnTool({
      transaction_id: Number(transaction_id),
      condition_after,
      comments,
      returned_by: req.user.id,
    });

    // Notify the assigned technician
    await safeNotify(async () => {
      if (existing.technician_id) {
        await notificationModel.createNotification(
          existing.technician_id,
          "Tool Returned Successfully",
          `Tool ${existing.tool_code} has been returned successfully.`,
          "SUCCESS"
        );
      }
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

    if (technician_id) {
      await safeNotify(() =>
        notificationModel.createNotification(
          Number(technician_id),
          "Tool Transferred",
          `A tool (ID: ${tool_id}) has been transferred to your responsibility.`,
          "INFO"
        )
      );
    }

    return res.status(201).json({
      success: true,
      message: "Tool transferred successfully",
      data: record,
    });
  } catch (error) {
    return handleError(res, error, "Failed to transfer tool");
  }
};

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

    await safeNotify(() =>
      notificationModel.createNotificationsForRoles(
        ["ADMIN", "MANAGER", "SUPERVISOR", "TOOL_CONTROLLER"],
        "Missing Tool Alert",
        `Tool ID ${tool_id} has been reported missing.`,
        "WARNING",
        req.user.id
      )
    );

    return res.status(201).json({
      success: true,
      message: "Missing tool reported successfully",
      data: record,
    });
  } catch (error) {
    return handleError(res, error, "Failed to report missing tool");
  }
};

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

    await safeNotify(() =>
      notificationModel.createNotificationsForRoles(
        ["ADMIN", "MANAGER", "SUPERVISOR", "TOOL_CONTROLLER"],
        "Damaged Tool Alert",
        `Tool ID ${tool_id} has been reported damaged.`,
        "WARNING",
        req.user.id
      )
    );

    return res.status(201).json({
      success: true,
      message: "Damaged tool reported successfully",
      data: record,
    });
  } catch (error) {
    return handleError(res, error, "Failed to report damaged tool");
  }
};
