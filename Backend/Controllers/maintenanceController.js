const maintenanceModel = require("../Models/maintenanceModel");
const notificationModel = require("../Models/notificationModel");
const { safeNotify } = require("../Utils/notificationHelper");

const validStatuses = [
  "REPORTED",
  "UNDER_INSPECTION",
  "UNDER_REPAIR",
  "AWAITING_PARTS",
  "COMPLETED",
  "SCRAPPED",
];

const handleError = (res, error, message) => {
  console.error(message, error);
  return res.status(500).json({
    success: false,
    message,
  });
};

// GET /maintenance?page=1&limit=10&search=&status=ALL
exports.getAll = async (req, res) => {
  try {
    let page = Number.parseInt(req.query.page, 10) || 1;
    let limit = Number.parseInt(req.query.limit, 10) || 10;

    // Validate pagination
    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters",
      });
    }

    // Prevent excessively large requests
    limit = Math.min(limit, 100);

    const search = String(req.query.search || "").trim();
    const status = String(req.query.status || "ALL").toUpperCase();

    if (
      status !== "ALL" &&
      !validStatuses.includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid maintenance status filter",
      });
    }

    const result = await maintenanceModel.getAll({
      page,
      limit,
      search,
      status,
    });

    const totalPages = Math.ceil(result.total / limit);

    return res.status(200).json({
      success: true,
      data: {
        records: result.records,
        pagination: {
          total: result.total,
          page,
          limit,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        },
      },
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to retrieve maintenance records"
    );
  }
};

// GET /maintenance/:id
exports.getById = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid maintenance ID",
      });
    }

    const record = await maintenanceModel.getById(id);

    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Maintenance record not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: record,
    });
  } catch (error) {
    return handleError(res, error, "Failed to retrieve maintenance record");
  }
};

// POST /maintenance
exports.create = async (req, res) => {
  try {
    const { tool_id, issue_description } = req.body;

    if (
      !Number.isInteger(Number(tool_id)) ||
      Number(tool_id) <= 0 ||
      !issue_description?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid tool ID and issue description are required",
      });
    }

    const record = await maintenanceModel.create({
      tool_id: Number(tool_id),
      reported_by: req.user.id,
      issue_description: issue_description.trim(),
    });

    await safeNotify(() =>
      notificationModel.createNotificationsForRoles(
        ["ADMIN", "MANAGER", "SUPERVISOR", "TOOL_CONTROLLER"],
        "New Maintenance Request",
        `A maintenance request has been created for tool ID ${tool_id}.`,
        "INFO",
        req.user.id
      )
    );

    return res.status(201).json({
      success: true,
      message: "Maintenance record created successfully",
      data: record,
    });
  } catch (error) {
    console.error("Failed to create maintenance record:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to create maintenance record",
    });
  }
};

// PUT /maintenance/:id
exports.update = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { tool_id, issue_description, maintenance_action } = req.body;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid maintenance ID",
      });
    }

    if (
      !Number.isInteger(Number(tool_id)) ||
      Number(tool_id) <= 0 ||
      !issue_description?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid tool ID and issue description are required",
      });
    }

    const existing = await maintenanceModel.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Maintenance record not found",
      });
    }

    if (existing.status === "COMPLETED" || existing.status === "SCRAPPED") {
      return res.status(400).json({
        success: false,
        message: "Completed or scrapped records cannot be edited",
      });
    }

    const record = await maintenanceModel.update(id, {
      tool_id: Number(tool_id),
      issue_description: issue_description.trim(),
      maintenance_action,
    });

    return res.status(200).json({
      success: true,
      message: "Maintenance record updated successfully",
      data: record,
    });
  } catch (error) {
    return handleError(res, error, "Failed to update maintenance record");
  }
};

// PATCH /maintenance/:id/status
exports.updateStatus = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid maintenance ID",
      });
    }

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid maintenance status",
      });
    }

    const existing = await maintenanceModel.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Maintenance record not found",
      });
    }

    const record = await maintenanceModel.updateStatus(id, status);

    if (existing.reported_by) {
      await safeNotify(() =>
        notificationModel.createNotification(
          Number(existing.reported_by),
          "Maintenance Status Updated",
          `Maintenance record #${id} status changed to ${status}.`,
          status === "COMPLETED" ? "SUCCESS" : "INFO"
        )
      );
    }

    return res.status(200).json({
      success: true,
      message: "Maintenance status updated successfully",
      data: record,
    });

    
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to update maintenance status",
    });
  }
};

// PATCH /maintenance/:id/assign
exports.assignTechnician = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { technician_id } = req.body;

    if (
      !Number.isInteger(id) ||
      id <= 0 ||
      !Number.isInteger(Number(technician_id)) ||
      Number(technician_id) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid maintenance ID and technician ID are required",
      });
    }

    const existing = await maintenanceModel.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Maintenance record not found",
      });
    }

    if (["COMPLETED", "SCRAPPED"].includes(existing.status)) {
      return res.status(400).json({
        success: false,
        message: "Cannot assign a technician to a closed record",
      });
    }

   const assignedTechnicianId = Number(technician_id);

   if (Number(existing.technician_id) !== assignedTechnicianId) {
     await safeNotify(() =>
       notificationModel.createNotification(
         assignedTechnicianId,
         "Maintenance Assigned",
         `You have been assigned maintenance record #${id}.`,
         "INFO"
       )
     );
   }

    return res.status(200).json({
      success: true,
      message: "Technician assigned successfully",
      data: await maintenanceModel.getById(id),
    });
  } catch (error) {
    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        success: false,
        message: "Technician does not exist",
      });
    }

    return handleError(res, error, "Failed to assign technician");
  }
};

// POST /maintenance/:id/complete
exports.complete = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { resolution_notes } = req.body;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid maintenance ID",
      });
    }

    if (!resolution_notes?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Resolution notes are required",
      });
    }

    const existing = await maintenanceModel.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Maintenance record not found",
      });
    }

    const record = await maintenanceModel.complete(
      id,
      resolution_notes.trim()
    );

if (existing.reported_by) {
  await safeNotify(() =>
    notificationModel.createNotification(
      Number(existing.reported_by),
      "Maintenance Completed",
      `Maintenance record #${id} has been completed.`,
      "SUCCESS"
    )
  );
}

    return res.status(200).json({
      success: true,
      message: "Maintenance completed successfully",
      data: record,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to complete maintenance",
    });
  }
};

// DELETE /maintenance/:id
exports.deleteRecord = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid maintenance ID",
      });
    }

    await maintenanceModel.deleteRecord(id);

    return res.status(200).json({
      success: true,
      message: "Completed maintenance record deleted successfully",
    });
  } catch (error) {
    console.error("Failed to delete maintenance record:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to delete maintenance record",
    });
  }
};

