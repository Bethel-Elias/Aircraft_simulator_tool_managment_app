const Calibration = require("../Models/calibrationModel");

// ==========================================
// VALIDATE CALIBRATION DATA
// ==========================================

const validateCalibration = (data) => {
  const {
    tool_id,
    calibration_date,
    next_calibration_date,
    certificate_number,
    result,
  } = data;

  if (
    !Number.isInteger(Number(tool_id)) ||
    Number(tool_id) <= 0 ||
    !calibration_date ||
    !next_calibration_date ||
    !certificate_number?.trim() ||
    !["PASS", "FAIL"].includes(result)
  ) {
    return "Tool, calibration dates, certificate number and result are required";
  }

  const datePattern = /^\d{4}-\d{2}-\d{2}$/;

  if (
    !datePattern.test(calibration_date) ||
    !datePattern.test(next_calibration_date)
  ) {
    return "Please provide valid calibration dates";
  }

  if (next_calibration_date < calibration_date) {
    return "Next calibration date cannot be before calibration date";
  }

  return null;
};

// ==========================================
// GET ALL CALIBRATIONS
// ==========================================

// const getAll = async (req, res) => {
//   try {
//     const { filter = "ALL", search = "" } = req.query;

//     const allowedFilters = ["ALL", "DUE_SOON", "OVERDUE", "FAILED"];

//     if (!allowedFilters.includes(filter)) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid calibration filter",
//       });
//     }

//     const calibrations = await Calibration.getAll(filter, search);

//     return res.status(200).json({
//       success: true,
//       count: calibrations.length,
//       data: calibrations,
//     });
//   } catch (error) {
//     console.error("Get calibrations error:", error);

//     return res.status(500).json({
//       success: false,
//       message: "Failed to retrieve calibrations",
//     });
//   }
// };

// ==========================================
// GET ALL CALIBRATIONS WITH PAGINATION
// ==========================================

const getAll = async (req, res) => {
  try {
    const {
      filter = "ALL",
      search = "",
    } = req.query;

    const page = Number.parseInt(req.query.page, 10) || 1;
    const limit = Number.parseInt(req.query.limit, 10) || 10;

    const allowedFilters = [
      "ALL",
      "DUE_SOON",
      "OVERDUE",
      "FAILED",
    ];

    if (!allowedFilters.includes(filter)) {
      return res.status(400).json({
        success: false,
        message: "Invalid calibration filter",
      });
    }

    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters",
      });
    }

    const result = await Calibration.getAll(
      filter,
      String(search),
      page,
      limit
    );

    const totalPages = Math.ceil(result.total / limit);

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: {
        totalRecords: result.total,
        currentPage: page,
        totalPages,
        pageSize: limit,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    });
  } catch (error) {
    console.error("Get calibrations error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve calibrations",
    });
  }
};


// ==========================================
// GET CALIBRATION BY ID
// ==========================================

const getById = async (req, res) => {
  try {
    const calibration = await Calibration.getById(req.params.id);

    if (!calibration) {
      return res.status(404).json({
        success: false,
        message: "Calibration record not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: calibration,
    });
  } catch (error) {
    console.error("Get calibration error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve calibration",
    });
  }
};

// ==========================================
// GET TOOLS
// ==========================================

const getTools = async (req, res) => {
  try {
    const tools = await Calibration.getTools();

    return res.status(200).json({
      success: true,
      data: tools,
    });
  } catch (error) {
    console.error("Get calibration tools error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve tools",
    });
  }
};

// ==========================================
// CREATE CALIBRATION
// ==========================================

const create = async (req, res) => {
  try {
    const validationError = validateCalibration(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const calibration = await Calibration.create(req.body);

    return res.status(201).json({
      success: true,
      message: "Calibration record created successfully",
      data: calibration,
    });
  } catch (error) {
    console.error("Create calibration error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create calibration record",
    });
  }
};

// ==========================================
// UPDATE CALIBRATION
// ==========================================

const update = async (req, res) => {
  try {
    const validationError = validateCalibration(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const calibration = await Calibration.update(req.params.id, req.body);

    if (!calibration) {
      return res.status(404).json({
        success: false,
        message: "Calibration record not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Calibration updated successfully",
      data: calibration,
    });
  } catch (error) {
    console.error("Update calibration error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update calibration",
    });
  }
};

// ==========================================
// DELETE CALIBRATION
// ==========================================

const remove = async (req, res) => {
  try {
    const result = await Calibration.deleteById(req.params.id);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Calibration record not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Calibration deleted successfully",
    });
  } catch (error) {
    console.error("Delete calibration error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete calibration",
    });
  }
};

// ==========================================
// DASHBOARD SUMMARY
// ==========================================

const getSummary = async (req, res) => {
  try {
    const summary = await Calibration.getSummary();

    return res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error) {
    console.error("Calibration summary error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve calibration summary",
    });
  }
};

module.exports = {
  getAll,
  getById,
  getTools,
  create,
  update,
  remove,
  getSummary,
};
