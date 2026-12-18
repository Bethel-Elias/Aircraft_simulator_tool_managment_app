const workOrderModel = require("../Models/workOrderModel");
const notificationModel = require("../Models/notificationModel");
const { safeNotify } = require("../Utils/notificationHelper");

const validPriorities = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

const validStatuses = [
  "OPEN",
  "IN_PROGRESS",
  "ON_HOLD",
  "COMPLETED",
  "CANCELLED",
];

const handleError = (res, error, message) => {
  console.error(message, error);

  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode ? error.message : message,
  });
};

const isValidId = (id) => {
  return Number.isInteger(Number(id)) && Number(id) > 0;
};

const parseTechnicianIds = (body) => {
  let ids = [];

  if (Object.prototype.hasOwnProperty.call(body, "technician_ids")) {
    if (!Array.isArray(body.technician_ids)) return null;
    ids = body.technician_ids;
  } else if (
    body.assigned_to !== undefined &&
    body.assigned_to !== null &&
    body.assigned_to !== ""
  ) {
    // Backward compatibility with the old single-technician request.
    ids = [body.assigned_to];
  }

  if (!ids.every(isValidId)) return null;

  return [...new Set(ids.map(Number))];
};

// GET /work-orders?page=1&limit=10&search=&simulatorId=&status=
exports.getAll = async (req, res) => {
  try {
    const page =
      req.query.page === undefined ? 1 : Number(req.query.page);

    const limit =
      req.query.limit === undefined ? 10 : Number(req.query.limit);

    const search = String(req.query.search || "").trim();

    const simulatorId =
      req.query.simulatorId === undefined ||
      req.query.simulatorId === "" ||
      req.query.simulatorId === "ALL"
        ? null
        : Number(req.query.simulatorId);

    const status = String(req.query.status || "ALL").toUpperCase();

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

    if (
      simulatorId !== null &&
      (!Number.isInteger(simulatorId) || simulatorId < 1)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid simulator filter.",
      });
    }

    if (status !== "ALL" && !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid work order status filter.",
      });
    }

    const result = await workOrderModel.getPaginated({
      page,
      limit,
      search,
      simulatorId,
      status,
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      stats: result.stats,
      pagination: result.pagination,
    });
  } catch (error) {
    return handleError(res, error, "Failed to retrieve work orders");
  }
};

// GET /work-orders/:id
exports.getById = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid work order ID",
      });
    }

    const record = await workOrderModel.getById(id);

    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Work order not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: record,
    });
  } catch (error) {
    return handleError(res, error, "Failed to retrieve work order");
  }
};

// POST /work-orders
exports.create = async (req, res) => {
  try {
    const {
      simulator_id,
      system_name,
      task_description,
      priority,
    } = req.body;

    const technician_ids = parseTechnicianIds(req.body);

    if (!isValidId(simulator_id)) {
      return res.status(400).json({
        success: false,
        message: "A valid simulator ID is required",
      });
    }

    if (technician_ids === null) {
      return res.status(400).json({
        success: false,
        message: "Technician IDs must be an array of valid IDs",
      });
    }

    if (priority !== undefined && !validPriorities.includes(priority)) {
      return res.status(400).json({
        success: false,
        message: "Invalid work order priority",
        allowedPriorities: validPriorities,
      });
    }

    if (
      system_name !== undefined &&
      system_name !== null &&
      typeof system_name !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "System name must be text",
      });
    }

    if (
      task_description !== undefined &&
      task_description !== null &&
      typeof task_description !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Task description must be text",
      });
    }

    const record = await workOrderModel.create({
      simulator_id: Number(simulator_id),
      created_by: req.user.id,
      technician_ids,
      system_name: system_name?.trim() || null,
      task_description: task_description?.trim() || null,
      priority: priority || "MEDIUM",
    });

    if (technician_ids.length > 0) {
      await safeNotify(() =>
        notificationModel.createNotifications(
          technician_ids,
          "New Work Order Assigned",
          `You have been assigned a new work order (ID: ${record.id}).`,
          "INFO"
        )
      );
    }

    return res.status(201).json({
      success: true,
      message: "Work order created successfully",
      data: record,
    });
  } catch (error) {
    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        success: false,
        message: "Selected simulator or technician does not exist",
      });
    }

    return handleError(res, error, "Failed to create work order");
  }
};

// PUT /work-orders/:id
exports.update = async (req, res) => {
  try {
    const id = Number(req.params.id);

    const { simulator_id, system_name, task_description, priority } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid work order ID",
      });
    }

    if (!isValidId(simulator_id)) {
      return res.status(400).json({
        success: false,
        message: "A valid simulator ID is required",
      });
    }

    if (!validPriorities.includes(priority)) {
      return res.status(400).json({
        success: false,
        message: "Invalid work order priority",
        allowedPriorities: validPriorities,
      });
    }

    const existing = await workOrderModel.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Work order not found",
      });
    }

    if (["COMPLETED", "CANCELLED"].includes(existing.status)) {
      return res.status(400).json({
        success: false,
        message: "Closed work orders cannot be edited",
      });
    }

    const record = await workOrderModel.update(id, {
      simulator_id: Number(simulator_id),
      system_name: system_name?.trim() || null,
      task_description: task_description?.trim() || null,
      priority,
      updated_by: req.user.id,
    });

    return res.status(200).json({
      success: true,
      message: "Work order updated successfully",
      data: record,
    });
  } catch (error) {
    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        success: false,
        message: "Selected simulator does not exist",
      });
    }

    return handleError(res, error, "Failed to update work order");
  }
};

// DELETE /work-orders/:id
exports.remove = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid work order ID",
      });
    }

    const existing = await workOrderModel.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Work order not found",
      });
    }

    const deleted = await workOrderModel.remove(id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Work order could not be deleted",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Work order deleted successfully",
      data: { id },
    });
  } catch (error) {
    return handleError(res, error, "Failed to delete work order");
  }
};

// PATCH /work-orders/:id/status
exports.updateStatus = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid work order ID",
      });
    }

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid work order status",
        allowedStatuses: validStatuses,
      });
    }

    const existing = await workOrderModel.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Work order not found",
      });
    }

    if (["COMPLETED", "CANCELLED"].includes(existing.status)) {
      return res.status(400).json({
        success: false,
        message: "Closed work orders cannot change status",
      });
    }

    const record = await workOrderModel.updateStatus(id, status, req.user.id);

    if (existing.created_by) {
      await safeNotify(() =>
        notificationModel.createNotification(
          Number(existing.created_by),
          "Work Order Status Updated",
          `Work order #${id} status changed to ${status}.`,
          status === "COMPLETED" ? "SUCCESS" : "INFO"
        )
      );
    }

    return res.status(200).json({
      success: true,
      message: "Work order status updated successfully",
      data: record,
    });
  } catch (error) {
    return handleError(res, error, "Failed to update work order status");
  }
};

// GET /work-orders/:id/technicians
exports.getAssignedTechnicians = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid work order ID",
      });
    }

    const existing = await workOrderModel.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Work order not found",
      });
    }

    const technicians =
      await workOrderModel.getAssignedTechnicians(id);

    return res.status(200).json({
      success: true,
      data: technicians,
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to retrieve assigned technicians"
    );
  }
};

// POST /work-orders/:id/assign
// Replaces the complete technician assignment list.
exports.assignTechnicians = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const technician_ids = parseTechnicianIds(req.body);

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid work order ID",
      });
    }

    if (technician_ids === null) {
      return res.status(400).json({
        success: false,
        message: "Technician IDs must be an array of valid IDs",
      });
    }

    const existing = await workOrderModel.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Work order not found",
      });
    }

    if (["COMPLETED", "CANCELLED"].includes(existing.status)) {
      return res.status(400).json({
        success: false,
        message: "Cannot assign technicians to a closed work order",
      });
    }

  const previousTechnicianIds = new Set(
    (existing.assigned_technicians || []).map((tech) =>
      Number(tech.technician_id)
    )
  );

  const newlyAssignedTechnicians = technician_ids.filter(
    (technicianId) => !previousTechnicianIds.has(technicianId)
  );

  const technicians = await workOrderModel.assignTechnicians(
    id,
    technician_ids,
    req.user.id
  );

  if (newlyAssignedTechnicians.length > 0) {
    await safeNotify(() =>
      notificationModel.createNotifications(
        newlyAssignedTechnicians,
        "Work Order Assigned",
        `You have been assigned work order #${id}.`,
        "INFO"
      )
    );
  }

    return res.status(200).json({
      success: true,
      message: "Technicians assigned successfully",
      data: {
        id,
        assigned_technicians: technicians,
      },
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to assign technicians"
    );
  }
};

// DELETE /work-orders/:id/technicians/:technicianId
exports.removeTechnician = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const technicianId = Number(req.params.technicianId);

    if (!isValidId(id) || !isValidId(technicianId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid work order ID or technician ID",
      });
    }

    const existing = await workOrderModel.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Work order not found",
      });
    }

    if (["COMPLETED", "CANCELLED"].includes(existing.status)) {
      return res.status(400).json({
        success: false,
        message: "Cannot remove technicians from a closed work order",
      });
    }

    const removed = await workOrderModel.removeTechnician(
      id,
      technicianId
    );

    if (!removed) {
      return res.status(404).json({
        success: false,
        message: "Technician is not assigned to this work order",
      });
    }

    const technicians =
      await workOrderModel.getAssignedTechnicians(id);

    return res.status(200).json({
      success: true,
      message: "Technician removed successfully",
      data: technicians,
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to remove technician"
    );
  }
};

// GET /work-orders/:id/tools
exports.getRequiredTools = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid work order ID",
      });
    }

    const existing = await workOrderModel.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Work order not found",
      });
    }

    const tools = await workOrderModel.getRequiredTools(id);

    return res.status(200).json({
      success: true,
      data: tools,
    });
  } catch (error) {
    return handleError(res, error, "Failed to retrieve required tools");
  }
};

// POST /work-orders/:id/tools
exports.addRequiredTool = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { tool_id, quantity } = req.body;

    if (
      !isValidId(id) ||
      !isValidId(tool_id) ||
      !Number.isInteger(Number(quantity)) ||
      Number(quantity) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Valid work order ID, tool ID and positive quantity are required",
      });
    }

    const existing = await workOrderModel.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Work order not found",
      });
    }

    if (["COMPLETED", "CANCELLED"].includes(existing.status)) {
      return res.status(400).json({
        success: false,
        message: "Cannot modify tools of a closed work order",
      });
    }

    const result = await workOrderModel.addRequiredTool(
      id,
      Number(tool_id),
      Number(quantity)
    );

    return res.status(201).json({
      success: true,
      message: "Required tool added successfully",
      data: result,
    });
  } catch (error) {
    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        success: false,
        message: "Selected work order or tool does not exist",
      });
    }

    return handleError(res, error, "Failed to add required tool");
  }
};

// DELETE /work-orders/:id/tools/:toolId
exports.removeRequiredTool = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const toolId = Number(req.params.toolId);

    if (!isValidId(id) || !isValidId(toolId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid work order ID or tool ID",
      });
    }

    const existing = await workOrderModel.getById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Work order not found",
      });
    }

    if (["COMPLETED", "CANCELLED"].includes(existing.status)) {
      return res.status(400).json({
        success: false,
        message: "Cannot modify tools of a closed work order",
      });
    }

    const removed = await workOrderModel.removeRequiredTool(id, toolId);

    if (!removed) {
      return res.status(404).json({
        success: false,
        message: "Required tool not found in this work order",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Required tool removed successfully",
      data: {
        work_order_id: id,
        tool_id: toolId,
      },
    });
  } catch (error) {
    return handleError(res, error, "Failed to remove required tool");
  }
};
