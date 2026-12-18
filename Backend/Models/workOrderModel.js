const { query, withTransaction } = require("../config/db.config");

// Validate that every selected user is an active technician.
const validateTechnicians = async (connection, technicianIds) => {
  // No technicians selected
  if (!Array.isArray(technicianIds) || technicianIds.length === 0) {
    return;
  }

  // Convert IDs to numbers and remove duplicates
  const ids = [...new Set(technicianIds.map(Number))];

  // Validate IDs
  if (ids.some((id) => !Number.isInteger(id) || id <= 0)) {
    const error = new Error("Invalid technician ID.");
    error.statusCode = 400;
    throw error;
  }

  const placeholders = ids.map(() => "?").join(", ");

  const sql = `
    SELECT id
    FROM users
    WHERE id IN (${placeholders})
      AND role = 'TECHNICIAN'
      AND status = 'ACTIVE'
  `;

  const [rows] = await connection.execute(sql, ids);

  if (rows.length !== ids.length) {
    const error = new Error(
      "One or more selected users are not active technicians."
    );
    error.statusCode = 400;
    throw error;
  }
};

// Replace all assignments for a work order.
// The first technician is also written to the old assigned_to column
// for compatibility with existing code.
const replaceAssignments = async (
  connection,
  workOrderId,
  technicianIds,
  assignedBy
) => {
  await connection.execute(
    `DELETE FROM work_order_assignments WHERE work_order_id = ?`,
    [workOrderId]
  );

  for (const technicianId of technicianIds) {
    await connection.execute(
      `INSERT INTO work_order_assignments
        (work_order_id, technician_id, assigned_by)
       VALUES (?, ?, ?)`,
      [workOrderId, technicianId, assignedBy || null]
    );
  }

  await connection.execute(
    `UPDATE work_orders
     SET assigned_to = ?
     WHERE id = ?`,
    [technicianIds[0] || null, workOrderId]
  );
};


// SYNCHRONIZE SIMULATOR STATUS + HISTORY
const syncSimulatorStatus = async (
  connection,
  simulatorId,
  newStatus,
  changedBy,
  reason
) => {
  if (!simulatorId) return;

  const [simulators] = await connection.execute(
    `SELECT id, status
     FROM simulators
     WHERE id = ?
     FOR UPDATE`,
    [simulatorId]
  );

  if (!simulators.length) return;

  const previousStatus = simulators[0].status;

  // Preserve AOG. Work-order operations must not
  // automatically change an AOG simulator.
  if (previousStatus === "AOG") {
    return;
  }

  // Only change OPERATIONAL to MAINTENANCE.
  if (newStatus === "MAINTENANCE" && previousStatus !== "OPERATIONAL") {
    return;
  }

  // Only change MAINTENANCE to OPERATIONAL.
  if (newStatus === "OPERATIONAL" && previousStatus !== "MAINTENANCE") {
    return;
  }

  // Avoid duplicate history records.
  if (previousStatus === newStatus) return;

  await connection.execute(
    `UPDATE simulators
     SET status = ?
     WHERE id = ?`,
    [newStatus, simulatorId]
  );

  await connection.execute(
    `INSERT INTO simulator_status_history (
       simulator_id,
       previous_status,
       new_status,
       changed_by,
       reason
     ) VALUES (?, ?, ?, ?, ?)`,
    [simulatorId, previousStatus, newStatus, changedBy || null, reason || null]
  );
};

// Get assigned technicians for one work order.
const getAssignedTechnicians = async (workOrderId) => {
  return query(
    `SELECT
        u.id,
        u.id AS technician_id,
        u.full_name,
        u.employee_id,
        u.email,
        wa.assigned_at,
        wa.assigned_by
     FROM work_order_assignments wa
     INNER JOIN users u ON u.id = wa.technician_id
     WHERE wa.work_order_id = ?
     ORDER BY u.full_name ASC`,
    [workOrderId]
  );
};

// Get all work orders.
const getAll = async () => {
  const records = await query(
    `SELECT
        w.id,
        w.work_order_number,
        w.simulator_id,
        s.simulator_code,
        s.simulator_type,
        s.status AS simulator_status,
        s.location AS simulator_location,
        w.created_by,
        creator.full_name AS created_by_name,
        w.assigned_to,
        legacy_technician.full_name AS technician_name,
        w.system_name,
        w.task_description,
        w.priority,
        w.status,
        w.created_at,
        w.updated_at,
        w.completed_at
     FROM work_orders w
     LEFT JOIN simulators s ON s.id = w.simulator_id
     LEFT JOIN users creator ON creator.id = w.created_by
     LEFT JOIN users legacy_technician ON legacy_technician.id = w.assigned_to
     ORDER BY w.created_at DESC`
  );

  for (const record of records) {
    record.assigned_technicians = await getAssignedTechnicians(record.id);
  }

  return records;
};

// Get paginated and filtered work orders.
const getPaginated = async ({
  page,
  limit,
  search = "",
  simulatorId = null,
  status = "ALL",
}) => {
  const conditions = [];
  const params = [];

  if (search) {
    const term = `%${search}%`;

    conditions.push(`(
      w.work_order_number LIKE ?
      OR s.simulator_code LIKE ?
      OR s.simulator_type LIKE ?
      OR w.system_name LIKE ?
      OR w.task_description LIKE ?
      OR creator.full_name LIKE ?
      OR legacy_technician.full_name LIKE ?
      OR EXISTS (
        SELECT 1
        FROM work_order_assignments wa
        INNER JOIN users assigned_user
          ON assigned_user.id = wa.technician_id
        WHERE wa.work_order_id = w.id
          AND (
            assigned_user.full_name LIKE ?
            OR assigned_user.employee_id LIKE ?
          )
      )
    )`);

    params.push(...Array(9).fill(term));
  }

  if (simulatorId !== null) {
    conditions.push("w.simulator_id = ?");
    params.push(simulatorId);
  }

  if (status !== "ALL") {
    conditions.push("w.status = ?");
    params.push(status);
  }

  const whereSql = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  const joins = `
    FROM work_orders w
    LEFT JOIN simulators s ON s.id = w.simulator_id
    LEFT JOIN users creator ON creator.id = w.created_by
    LEFT JOIN users legacy_technician ON legacy_technician.id = w.assigned_to
    ${whereSql}
  `;

  // Total matching records.
  const countRows = await query(
    `SELECT COUNT(*) AS totalRecords
     ${joins}`,
    params
  );

  const totalRecords = Number(countRows[0]?.totalRecords || 0);
  const totalPages = Math.ceil(totalRecords / limit);

  const currentPage =
    totalPages === 0 ? 1 : Math.min(page, totalPages);

  const offset = (currentPage - 1) * limit;

  // Statistics for all matching records, not only the current page.
  const statsRows = await query(
    `SELECT
       COUNT(*) AS total,
       SUM(w.status = 'OPEN') AS open,
       SUM(w.status = 'IN_PROGRESS') AS progress,
       SUM(w.status = 'COMPLETED') AS completed
     ${joins}`,
    params
  );

  const stats = {
    total: Number(statsRows[0]?.total || 0),
    open: Number(statsRows[0]?.open || 0),
    progress: Number(statsRows[0]?.progress || 0),
    completed: Number(statsRows[0]?.completed || 0),
  };

  // Fetch only the requested page.
  const records = await query(
    `SELECT
       w.id,
       w.work_order_number,
       w.simulator_id,
       s.simulator_code,
       s.simulator_type,
       s.status AS simulator_status,
       s.location AS simulator_location,
       w.created_by,
       creator.full_name AS created_by_name,
       w.assigned_to,
       legacy_technician.full_name AS technician_name,
       w.system_name,
       w.task_description,
       w.priority,
       w.status,
       w.created_at,
       w.updated_at,
       w.completed_at
     ${joins}
     ORDER BY w.created_at DESC, w.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  // Preserve assigned technician information.
  await Promise.all(
    records.map(async (record) => {
      record.assigned_technicians =
        await getAssignedTechnicians(record.id);
    })
  );

  return {
    data: records,
    stats,
    pagination: {
      currentPage,
      pageSize: limit,
      totalRecords,
      totalPages,
    },
  };
};

// Get one work order.
const getById = async (id) => {
  const rows = await query(
    `SELECT
        w.id,
        w.work_order_number,
        w.simulator_id,
        s.simulator_code,
        s.simulator_type,
        s.status AS simulator_status,
        s.location AS simulator_location,
        w.created_by,
        creator.full_name AS created_by_name,
        w.assigned_to,
        legacy_technician.full_name AS technician_name,
        w.system_name,
        w.task_description,
        w.priority,
        w.status,
        w.created_at,
        w.updated_at,
        w.completed_at
     FROM work_orders w
     LEFT JOIN simulators s ON s.id = w.simulator_id
     LEFT JOIN users creator ON creator.id = w.created_by
     LEFT JOIN users legacy_technician ON legacy_technician.id = w.assigned_to
     WHERE w.id = ?`,
    [id]
  );

  if (!rows.length) return null;

  const record = rows[0];
  record.assigned_technicians = await getAssignedTechnicians(id);

  return record;
};

// Create work order, optionally with multiple technicians.
const create = async (data) => {
  const technicianIds = [
    ...new Set((data.technician_ids || []).map(Number)),
  ];

  const id = await withTransaction(async (connection) => {
    await validateTechnicians(connection, technicianIds);

    const [result] = await connection.execute(
      `INSERT INTO work_orders (
         work_order_number,
         simulator_id,
         created_by,
         assigned_to,
         system_name,
         task_description,
         priority,
         status
       ) VALUES (?, ?, ?, ?, ?, ?, ?, 'OPEN')`,
      [
        `TEMP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        data.simulator_id,
        data.created_by,
        technicianIds[0] || null,
        data.system_name || null,
        data.task_description || null,
        data.priority || "MEDIUM",
      ]
    );

    const workOrderId = result.insertId;

    const year = new Date().getFullYear();

    const workOrderNumber = `WO-${year}-${String(
      workOrderId
    ).padStart(5, "0")}`;

    await connection.execute(
      `UPDATE work_orders
       SET work_order_number = ?
       WHERE id = ?`,
      [workOrderNumber, workOrderId]
    );

    await replaceAssignments(
      connection,
      workOrderId,
      technicianIds,
      data.created_by
    );

    // A newly created OPEN work order puts an operational
    // simulator under maintenance.
    await syncSimulatorStatus(
      connection,
      data.simulator_id,
      "MAINTENANCE",
      data.created_by,
      `Simulator placed under maintenance after work order ${workOrderNumber} was created.`
    );

    return workOrderId;
  });

  return getById(id);
};

// Update work order.
const update = async (id, data) => {
  await withTransaction(async (connection) => {
    // Lock the work order.
    const [workOrders] = await connection.execute(
      `SELECT
         id,
         work_order_number,
         simulator_id,
         status
       FROM work_orders
       WHERE id = ?
       FOR UPDATE`,
      [id]
    );

    if (!workOrders.length) {
      const error = new Error("Work order not found.");
      error.statusCode = 404;
      throw error;
    }

    const workOrder = workOrders[0];

    // Closed work orders cannot be edited.
    if (["COMPLETED", "CANCELLED"].includes(workOrder.status)) {
      const error = new Error("Closed work orders cannot be edited.");
      error.statusCode = 400;
      throw error;
    }

    const oldSimulatorId = Number(workOrder.simulator_id);
    const newSimulatorId = Number(data.simulator_id);

    // Lock both simulator records in a consistent order.
    const simulatorIds = [
      ...new Set([oldSimulatorId, newSimulatorId]),
    ].sort((a, b) => a - b);

    const placeholders = simulatorIds.map(() => "?").join(", ");

    const [simulators] = await connection.execute(
      `SELECT id, status
       FROM simulators
       WHERE id IN (${placeholders})
       ORDER BY id
       FOR UPDATE`,
      simulatorIds
    );

    if (simulators.length !== simulatorIds.length) {
      const error = new Error("One or more simulators were not found.");
      error.statusCode = 404;
      throw error;
    }

    // Update the work order.
    await connection.execute(
      `UPDATE work_orders
       SET
         simulator_id = ?,
         system_name = ?,
         task_description = ?,
         priority = ?
       WHERE id = ?`,
      [
        newSimulatorId,
        data.system_name || null,
        data.task_description || null,
        data.priority,
        id,
      ]
    );

    // If the simulator was not changed, no synchronization is needed.
    if (oldSimulatorId === newSimulatorId) {
      return;
    }

    // ======================================
    // SYNCHRONIZE ORIGINAL SIMULATOR
    // ======================================

    const [remainingOrders] = await connection.execute(
      `SELECT id
       FROM work_orders
       WHERE simulator_id = ?
         AND status NOT IN ('COMPLETED', 'CANCELLED')
       LIMIT 1`,
      [oldSimulatorId]
    );

    // Only release the original simulator if no unresolved
    // work orders remain. AOG is protected by the helper.
    if (remainingOrders.length === 0) {
      await syncSimulatorStatus(
        connection,
        oldSimulatorId,
        "OPERATIONAL",
        data.updated_by,
        `Simulator released after work order ${workOrder.work_order_number} was moved to another simulator.`
      );
    }

    // ======================================
    // SYNCHRONIZE NEW SIMULATOR
    // ======================================

    // The new simulator must be under maintenance
    // because it now has an unresolved work order.
    // Existing AOG status is preserved.
    await syncSimulatorStatus(
      connection,
      newSimulatorId,
      "MAINTENANCE",
      data.updated_by,
      `Simulator placed under maintenance after work order ${workOrder.work_order_number} was transferred to it.`
    );
  });

  return getById(id);
};

// Delete work order.
const remove = async (id) => {
  const result = await query(`DELETE FROM work_orders WHERE id = ?`, [id]);

  return result.affectedRows > 0;
};

// CHANGE WORK ORDER STATUS + SIMULATOR STATUS
const updateStatus = async (id, status, changedBy) => {
  await withTransaction(async (connection) => {
    // Lock work order.
    const [workOrders] = await connection.execute(
      `SELECT
         id,
         work_order_number,
         simulator_id,
         status
       FROM work_orders
       WHERE id = ?
       FOR UPDATE`,
      [id]
    );

    if (!workOrders.length) {
      const error = new Error("Work order not found.");
      error.statusCode = 404;
      throw error;
    }

    const workOrder = workOrders[0];

    // Update work-order status.
    await connection.execute(
      `UPDATE work_orders
       SET
         status = ?,
         completed_at = CASE
           WHEN ? = 'COMPLETED' THEN CURRENT_TIMESTAMP
           ELSE NULL
         END
       WHERE id = ?`,
      [status, status, id]
    );

    if (!workOrder.simulator_id) return;

    // Active work orders require maintenance status.
    if (["OPEN", "IN_PROGRESS", "ON_HOLD"].includes(status)) {
      await syncSimulatorStatus(
        connection,
        workOrder.simulator_id,
        "MAINTENANCE",
        changedBy,
        `Simulator placed under maintenance because work order ${workOrder.work_order_number} is ${status}.`
      );

      return;
    }

    // For COMPLETED or CANCELLED, check other unresolved work orders.
    const [unresolvedOrders] = await connection.execute(
      `SELECT id
       FROM work_orders
       WHERE simulator_id = ?
         AND id <> ?
         AND status NOT IN ('COMPLETED', 'CANCELLED')
       LIMIT 1`,
      [workOrder.simulator_id, id]
    );

    // Another active work order still exists.
    if (unresolvedOrders.length > 0) return;

    // No unresolved work orders remain.
    await syncSimulatorStatus(
      connection,
      workOrder.simulator_id,
      "OPERATIONAL",
      changedBy,
      `Simulator returned to operational after work order ${workOrder.work_order_number} was ${status}.`
    );
  });

  return getById(id);
};

// Replace the complete technician assignment list.
const assignTechnicians = async (id, technicianIds, assignedBy) => {
  const uniqueIds = [...new Set(technicianIds.map(Number))];

  await withTransaction(async (connection) => {
    await validateTechnicians(connection, uniqueIds);

    await replaceAssignments(connection, id, uniqueIds, assignedBy);
  });

  return getAssignedTechnicians(id);
};

// Remove one technician without affecting other assignments.
const removeTechnician = async (workOrderId, technicianId) => {
  return withTransaction(async (connection) => {
    const [result] = await connection.execute(
      `DELETE FROM work_order_assignments
       WHERE work_order_id = ? AND technician_id = ?`,
      [workOrderId, technicianId]
    );

    if (!result.affectedRows) return false;

    const [remaining] = await connection.execute(
      `SELECT technician_id
       FROM work_order_assignments
       WHERE work_order_id = ?
       ORDER BY assigned_at ASC, id ASC
       LIMIT 1`,
      [workOrderId]
    );

    await connection.execute(
      `UPDATE work_orders
       SET assigned_to = ?
       WHERE id = ?`,
      [remaining[0]?.technician_id || null, workOrderId]
    );

    return true;
  });
};

// Get required tools.
const getRequiredTools = async (workOrderId) => {
  return query(
    `SELECT
        wt.work_order_id,
        wt.tool_id,
        t.tool_id AS tool_code,
        t.tool_name,
        wt.required_quantity AS quantity
     FROM work_order_tools wt
     INNER JOIN tools t ON t.id = wt.tool_id
     WHERE wt.work_order_id = ?
     ORDER BY t.tool_name`,
    [workOrderId]
  );
};

// Add required tool.
const addRequiredTool = async (workOrderId, toolId, quantity) => {
  await query(
    `INSERT INTO work_order_tools (
        work_order_id,
        tool_id,
        required_quantity
     ) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE
        required_quantity = VALUES(required_quantity)`,
    [workOrderId, toolId, quantity]
  );

  return {
    work_order_id: workOrderId,
    tool_id: toolId,
    quantity,
  };
};

// Remove required tool.
const removeRequiredTool = async (workOrderId, toolId) => {
  const result = await query(
    `DELETE FROM work_order_tools
     WHERE work_order_id = ? AND tool_id = ?`,
    [workOrderId, toolId]
  );

  return result.affectedRows > 0;
};

module.exports = {
  getAll,
  getById,
  create,
  update,
  remove,
  updateStatus,
  getAssignedTechnicians,
  assignTechnicians,
  removeTechnician,
  getRequiredTools,
  addRequiredTool,
  removeRequiredTool,
  syncSimulatorStatus,
  getPaginated,
};