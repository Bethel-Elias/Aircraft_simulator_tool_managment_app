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

// Get one work order.
const getById = async (id) => {
  const rows = await query(
    `SELECT
        w.id,
        w.work_order_number,
        w.simulator_id,
        s.simulator_code,
        s.simulator_type,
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
  const technicianIds = [...new Set((data.technician_ids || []).map(Number))];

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
    const workOrderNumber = `WO-${year}-${String(workOrderId).padStart(
      5,
      "0"
    )}`;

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

    return workOrderId;
  });

  return getById(id);
};

// Update work order.
const update = async (id, data) => {
  await query(
    `UPDATE work_orders
     SET
        simulator_id = ?,
        system_name = ?,
        task_description = ?,
        priority = ?
     WHERE id = ?`,
    [
      data.simulator_id,
      data.system_name || null,
      data.task_description || null,
      data.priority,
      id,
    ]
  );

  return getById(id);
};

// Delete work order.
const remove = async (id) => {
  const result = await query(`DELETE FROM work_orders WHERE id = ?`, [id]);

  return result.affectedRows > 0;
};

// Change status.
const updateStatus = async (id, status) => {
  await query(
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
};