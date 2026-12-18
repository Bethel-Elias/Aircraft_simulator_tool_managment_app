const simulatorModel = require("../Models/ simulatorModel");

const allowedStatuses = ["OPERATIONAL", "MAINTENANCE", "AOG"];


const getPaginationParams = (req) => {
  const page = req.query.page === undefined ? 1 : Number(req.query.page);

  const limit = req.query.limit === undefined ? 10 : Number(req.query.limit);

  if (
    !Number.isInteger(page) ||
    page < 1 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    return null;
  }

  return {
    page,
    limit,
    offset: (page - 1) * limit,
  };
};


const getSimulators = async (req, res) => {
  try {
    const simulators = await simulatorModel.getAll();

    return res.status(200).json({
      success: true,
      data: simulators,
    });
  } catch (error) {
    console.error("Get simulators error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve simulators",
    });
  }
};

const getSimulator = async (req, res) => {
  try {
    const simulator = await simulatorModel.getById(req.params.id);

    if (!simulator) {
      return res.status(404).json({
        success: false,
        message: "Simulator not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: simulator,
    });
  } catch (error) {
    console.error("Get simulator error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve simulator",
    });
  }
};

const createSimulator = async (req, res) => {
  try {
    const {
      simulator_code,
      simulator_type,
      manufacturer,
      location,
      status,
      description,
    } = req.body;

    if (!simulator_code?.trim() || !simulator_type?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Simulator code and type are required",
      });
    }

    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid simulator status",
      });
    }

    const simulator = await simulatorModel.create({
      simulator_code: simulator_code.trim(),
      simulator_type: simulator_type.trim(),
      manufacturer,
      location,
      status,
      description,
    });

    return res.status(201).json({
      success: true,
      message: "Simulator created successfully",
      data: simulator,
    });
  } catch (error) {
    console.error("Create simulator error:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Simulator code already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create simulator",
    });
  }
};

const updateSimulator = async (req, res) => {
  try {
    const id = Number(req.params.id);

    const existing = await simulatorModel.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Simulator not found",
      });
    }

    const {
      simulator_code,
      simulator_type,
      manufacturer,
      location,
      description,
    } = req.body;

    if (!simulator_code?.trim() || !simulator_type?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Simulator code and type are required",
      });
    }

    const simulator = await simulatorModel.update(id, {
      simulator_code: simulator_code.trim(),
      simulator_type: simulator_type.trim(),
      manufacturer,
      location,
      description,
    });

    return res.status(200).json({
      success: true,
      message: "Simulator updated successfully",
      data: simulator,
    });
  } catch (error) {
    console.error("Update simulator error:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Simulator code already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update simulator",
    });
  }
};

// const changeSimulatorStatus = async (req, res) => {
//   try {
//     const id = Number(req.params.id);
//     const { status } = req.body;

//     if (!allowedStatuses.includes(status)) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid simulator status",
//       });
//     }

//     const existing = await simulatorModel.getById(id);

//     if (!existing) {
//       return res.status(404).json({
//         success: false,
//         message: "Simulator not found",
//       });
//     }

//     const simulator = await simulatorModel.updateStatus(id, status);

//     return res.status(200).json({
//       success: true,
//       message: "Simulator status updated successfully",
//       data: {
//         id,
//         status: simulator.status,
//       },
//     });
//   } catch (error) {
//     console.error("Update simulator status error:", error);

//     return res.status(500).json({
//       success: false,
//       message: "Failed to update simulator status",
//     });
//   }
// };
const changeSimulatorStatus = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status, reason } = req.body;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid simulator ID",
      });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid simulator status",
      });
    }

    const existing = await simulatorModel.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Simulator not found",
      });
    }

    if (existing.status === status) {
      return res.status(200).json({
        success: true,
        message: "Simulator already has this status",
        data: existing,
      });
    }

    const simulator = await simulatorModel.updateStatus(
      id,
      status,
      req.user.id,
      reason
    );

    return res.status(200).json({
      success: true,
      message: "Simulator status updated successfully",
      data: simulator,
    });
  } catch (error) {
    console.error("Update simulator status error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to update simulator status",
    });
  }
};

const deleteSimulator = async (req, res) => {
  try {
    const id = Number(req.params.id);

    const existing = await simulatorModel.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Simulator not found",
      });
    }

    await simulatorModel.remove(id);

    return res.status(200).json({
      success: true,
      message: "Simulator deleted successfully",
      data: { id },
    });
  } catch (error) {
    console.error("Delete simulator error:", error);

    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({
        success: false,
        message: "Cannot delete simulator because related records exist",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to delete simulator",
    });
  }
};

// const getSimulatorWorkOrders = async (req, res) => {
//   try {
//     const id = Number(req.params.id);

//     const existing = await simulatorModel.getById(id);

//     if (!existing) {
//       return res.status(404).json({
//         success: false,
//         message: "Simulator not found",
//       });
//     }

//     const workOrders = await simulatorModel.getWorkOrders(id);

//     return res.status(200).json({
//       success: true,
//       data: workOrders,
//     });
//   } catch (error) {
//     console.error("Get simulator work orders error:", error);

//     return res.status(500).json({
//       success: false,
//       message: "Failed to retrieve simulator work orders",
//     });
//   }
// };
const getSimulatorWorkOrders = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid simulator ID",
      });
    }

    const pagination = getPaginationParams(req);

    if (!pagination) {
      return res.status(400).json({
        success: false,
        message:
          "Page must be a positive integer and limit must be between 1 and 100",
      });
    }

    const existing = await simulatorModel.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Simulator not found",
      });
    }

    const result = await simulatorModel.getWorkOrdersPaginated(
      id,
      pagination.limit,
      pagination.offset
    );

    const totalPages = Math.max(
      1,
      Math.ceil(result.totalRecords / pagination.limit)
    );

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: {
        currentPage: pagination.page,
        pageSize: pagination.limit,
        totalRecords: result.totalRecords,
        totalPages,
      },
    });
  } catch (error) {
    console.error("Get simulator work orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve simulator work orders",
    });
  }
};

// const getSimulatorStatusHistory = async (req, res) => {
//   try {
//     const id = Number(req.params.id);

//     if (!Number.isInteger(id) || id <= 0) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid simulator ID",
//       });
//     }

//     const existing = await simulatorModel.getById(id);

//     if (!existing) {
//       return res.status(404).json({
//         success: false,
//         message: "Simulator not found",
//       });
//     }

//     const history = await simulatorModel.getStatusHistory(id);

//     return res.status(200).json({
//       success: true,
//       data: history,
//     });
//   } catch (error) {
//     console.error("Get simulator status history error:", error);

//     return res.status(500).json({
//       success: false,
//       message: "Failed to retrieve simulator status history",
//     });
//   }
// };
const getSimulatorStatusHistory = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid simulator ID",
      });
    }

    const pagination = getPaginationParams(req);

    if (!pagination) {
      return res.status(400).json({
        success: false,
        message:
          "Page must be a positive integer and limit must be between 1 and 100",
      });
    }

    const existing = await simulatorModel.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Simulator not found",
      });
    }

    const result = await simulatorModel.getStatusHistoryPaginated(
      id,
      pagination.limit,
      pagination.offset
    );

    const totalPages = Math.max(
      1,
      Math.ceil(result.totalRecords / pagination.limit)
    );

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: {
        currentPage: pagination.page,
        pageSize: pagination.limit,
        totalRecords: result.totalRecords,
        totalPages,
      },
    });
  } catch (error) {
    console.error("Get simulator status history error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve simulator status history",
    });
  }
};


module.exports = {
  getSimulators,
  getSimulator,
  createSimulator,
  updateSimulator,
  changeSimulatorStatus,
  getSimulatorStatusHistory,
  deleteSimulator,
  getSimulatorWorkOrders,
};
