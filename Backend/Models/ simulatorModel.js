const { query, withTransaction } = require("../config/db.config");

// ==========================================
// GET ALL SIMULATORS
// ==========================================

const getAll = async () => {
  return await query(`
    SELECT
      s.id,
      s.simulator_code,
      s.simulator_type AS name,
      s.simulator_type AS aircraft_type,
      s.manufacturer,
      s.location,
      s.status,
      s.description,
      s.created_at,
      s.updated_at,

      (
        SELECT wo.completed_at
        FROM work_orders wo
        WHERE wo.simulator_id = s.id
          AND wo.status = 'COMPLETED'
          AND wo.completed_at IS NOT NULL
        ORDER BY wo.completed_at DESC
        LIMIT 1
      ) AS last_maintenance_at

    FROM simulators s
    ORDER BY s.id DESC
  `);
};

// ==========================================
// GET SIMULATOR BY ID
// ==========================================

const getById = async (id) => {
  const rows = await query(
    `SELECT
      s.id,
      s.simulator_code,
      s.simulator_type AS name,
      s.simulator_type AS aircraft_type,
      s.manufacturer,
      s.location,
      s.status,
      s.description,
      s.created_at,
      s.updated_at,

      (
        SELECT wo.completed_at
        FROM work_orders wo
        WHERE wo.simulator_id = s.id
          AND wo.status = 'COMPLETED'
          AND wo.completed_at IS NOT NULL
        ORDER BY wo.completed_at DESC
        LIMIT 1
      ) AS last_maintenance_at,

      (
        SELECT wo.work_order_number
        FROM work_orders wo
        WHERE wo.simulator_id = s.id
          AND wo.status = 'COMPLETED'
          AND wo.completed_at IS NOT NULL
        ORDER BY wo.completed_at DESC
        LIMIT 1
      ) AS last_maintenance_work_order

    FROM simulators s
    WHERE s.id = ?`,
    [id]
  );

  return rows[0] || null;
};

// ==========================================
// CREATE SIMULATOR
// ==========================================

const create = async (data) => {
  const result = await query(
    `INSERT INTO simulators
      (
        simulator_code,
        simulator_type,
        manufacturer,
        location,
        status,
        description
      )
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      data.simulator_code,
      data.simulator_type,
      data.manufacturer || null,
      data.location || null,
      data.status || "OPERATIONAL",
      data.description || null,
    ]
  );

  return getById(result.insertId);
};

// ==========================================
// UPDATE SIMULATOR
// ==========================================

const update = async (id, data) => {
  await query(
    `UPDATE simulators SET
      simulator_code = ?,
      simulator_type = ?,
      manufacturer = ?,
      location = ?,
      description = ?
     WHERE id = ?`,
    [
      data.simulator_code,
      data.simulator_type,
      data.manufacturer || null,
      data.location || null,
      data.description || null,
      id,
    ]
  );

  return getById(id);
};

// ==========================================
// UPDATE SIMULATOR STATUS + HISTORY
// ==========================================

const updateStatus = async (id, status, changedBy, reason) => {
  await withTransaction(async (connection) => {
    // Lock simulator record during status update.
    const [rows] = await connection.execute(
      `SELECT status
       FROM simulators
       WHERE id = ?
       FOR UPDATE`,
      [id]
    );

    if (!rows.length) {
      const error = new Error("Simulator not found.");
      error.statusCode = 404;
      throw error;
    }

    const previousStatus = rows[0].status;

    // Avoid unnecessary history records.
    if (previousStatus === status) {
      return;
    }

    // Update current simulator status.
    await connection.execute(
      `UPDATE simulators
       SET status = ?
       WHERE id = ?`,
      [status, id]
    );

    // Record status change.
    await connection.execute(
      `INSERT INTO simulator_status_history
        (
          simulator_id,
          previous_status,
          new_status,
          changed_by,
          reason
        )
       VALUES (?, ?, ?, ?, ?)`,
      [id, previousStatus, status, changedBy || null, reason || null]
    );
  });

  return getById(id);
};

// ==========================================
// GET SIMULATOR STATUS HISTORY
// ==========================================

const getStatusHistory = async (id) => {
  return await query(
    `SELECT
      h.id,
      h.simulator_id,
      h.previous_status,
      h.new_status,
      h.reason,
      h.changed_at,
      h.changed_by,
      u.full_name AS changed_by_name,
      u.employee_id

     FROM simulator_status_history h

     LEFT JOIN users u
       ON u.id = h.changed_by

     WHERE h.simulator_id = ?

     ORDER BY h.changed_at DESC, h.id DESC`,
    [id]
  );
};

// ==========================================
// DELETE SIMULATOR
// ==========================================

const remove = async (id) => {
  return await query("DELETE FROM simulators WHERE id = ?", [id]);
};

// ==========================================
// GET SIMULATOR WORK ORDERS
// ==========================================

const getWorkOrders = async (id) => {
  return await query(
    `SELECT
      id,
      work_order_number,
      simulator_id,
      system_name,
      task_description,
      priority,
      status,
      created_at,
      updated_at,
      completed_at

     FROM work_orders

     WHERE simulator_id = ?

     ORDER BY created_at DESC`,
    [id]
  );
};

// ==========================================
// EXPORT MODEL FUNCTIONS
// ==========================================

module.exports = {
  getAll,
  getById,
  create,
  update,
  updateStatus,
  getStatusHistory,
  remove,
  getWorkOrders,
};
