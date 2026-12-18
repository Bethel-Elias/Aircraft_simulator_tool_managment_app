const { query, withTransaction } = require("../config/db.config");

// Get all maintenance records with server-side pagination and filtering
const getAll = async ({
  page = 1,
  limit = 10,
  search = "",
  status = "ALL",
}) => {
  const offset = (page - 1) * limit;

  const conditions = [];
  const params = [];

  // Status filter
  if (status !== "ALL") {
    conditions.push("m.status = ?");
    params.push(status);
  }

  // Search filter
  if (search) {
    conditions.push(`(
      t.tool_id LIKE ?
      OR t.tool_name LIKE ?
      OR m.issue_description LIKE ?
      OR u.full_name LIKE ?
      OR tech.full_name LIKE ?
    )`);

    const searchValue = `%${search}%`;

    params.push(
      searchValue,
      searchValue,
      searchValue,
      searchValue,
      searchValue
    );
  }

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  // Retrieve paginated records
  const records = await query(
    `SELECT
        m.id,
        m.tool_id,
        t.tool_id AS tool_code,
        t.tool_name,
        m.reported_by,
        u.full_name AS reported_by_name,
        m.technician_id,
        tech.full_name AS technician_name,
        m.issue_description,
        m.maintenance_action,
        m.maintenance_action AS resolution_notes,
        m.status,
        m.reported_date AS reported_at,
        m.completed_date AS completed_at
     FROM tool_maintenance m
     LEFT JOIN tools t ON m.tool_id = t.id
     LEFT JOIN users u ON m.reported_by = u.id
     LEFT JOIN users tech ON m.technician_id = tech.id
     ${whereClause}
     ORDER BY m.reported_date DESC, m.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  // Retrieve total matching records
  const countResult = await query(
    `SELECT COUNT(*) AS total
     FROM tool_maintenance m
     LEFT JOIN tools t ON m.tool_id = t.id
     LEFT JOIN users u ON m.reported_by = u.id
     LEFT JOIN users tech ON m.technician_id = tech.id
     ${whereClause}`,
    params
  );

  return {
    records,
    total: Number(countResult[0]?.total || 0),
  };
};

// Get maintenance record by ID
const getById = async (id) => {
  const rows = await query(
    `SELECT
        m.id,
        m.tool_id,
        t.tool_id AS tool_code,
        t.tool_name,
        m.reported_by,
        u.full_name AS reported_by_name,
        m.technician_id,
        tech.full_name AS technician_name,
        m.issue_description,
        m.maintenance_action AS resolution_notes,
        m.status,
        m.reported_date AS reported_at,
        m.completed_date AS completed_at
     FROM tool_maintenance m
     LEFT JOIN tools t ON m.tool_id = t.id
     LEFT JOIN users u ON m.reported_by = u.id
     LEFT JOIN users tech ON m.technician_id = tech.id
     WHERE m.id = ?`,
    [id]
  );

  return rows[0] || null;
};

// Create maintenance record
const create = async (data) => {
  const id = await withTransaction(async (connection) => {
    const [tools] = await connection.execute(
      `SELECT id, status
       FROM tools
       WHERE id = ?
       FOR UPDATE`,
      [data.tool_id]
    );

    if (!tools.length) {
      const error = new Error("Tool not found");
      error.statusCode = 404;
      throw error;
    }

    if (["MISSING", "SCRAPPED"].includes(tools[0].status)) {
      const error = new Error("This tool cannot enter maintenance");
      error.statusCode = 400;
      throw error;
    }

    const [result] = await connection.execute(
      `INSERT INTO tool_maintenance
       (tool_id, reported_by, issue_description, status)
       VALUES (?, ?, ?, 'REPORTED')`,
      [data.tool_id, data.reported_by, data.issue_description]
    );

    await connection.execute(
      `UPDATE tools
       SET status = 'MAINTENANCE'
       WHERE id = ?`,
      [data.tool_id]
    );

    return result.insertId;
  });

  return getById(id);
};

// Update maintenance record
const update = async (id, data) => {
  await query(
    `UPDATE tool_maintenance
     SET
        tool_id = ?,
        issue_description = ?,
        maintenance_action = ?
     WHERE id = ?`,
    [data.tool_id, data.issue_description, data.maintenance_action || null, id]
  );

  return getById(id);
};

// Change maintenance status
const updateStatus = async (id, status) => {
  await withTransaction(async (connection) => {
    const [records] = await connection.execute(
      `SELECT id, tool_id, status
       FROM tool_maintenance
       WHERE id = ?
       FOR UPDATE`,
      [id]
    );

    if (!records.length) {
      const error = new Error("Maintenance record not found");
      error.statusCode = 404;
      throw error;
    }

    if (["COMPLETED", "SCRAPPED"].includes(records[0].status)) {
      const error = new Error("Maintenance record is already closed");
      error.statusCode = 400;
      throw error;
    }

    if (["COMPLETED", "SCRAPPED"].includes(status)) {
      const error = new Error(
        "Use the appropriate completion or scrapping workflow"
      );
      error.statusCode = 400;
      throw error;
    }

    await connection.execute(
      `UPDATE tool_maintenance
       SET status = ?
       WHERE id = ?`,
      [status, id]
    );

    await connection.execute(
      `UPDATE tools
       SET status = 'MAINTENANCE'
       WHERE id = ? AND status <> 'SCRAPPED'`,
      [records[0].tool_id]
    );
  });

  return getById(id);
};

// Assign technician
const assignTechnician = async (id, technician_id) => {
  await query(
    `UPDATE tool_maintenance
     SET technician_id = ?
     WHERE id = ?`,
    [technician_id, id]
  );

  return getById(id);
};

// Complete maintenance using a transaction
const complete = async (id, resolution_notes) => {
  await withTransaction(async (connection) => {
    const [records] = await connection.execute(
      `SELECT
         m.id,
         m.tool_id,
         m.status,
         t.condition_status,
         t.status AS tool_status
       FROM tool_maintenance m
       INNER JOIN tools t ON t.id = m.tool_id
       WHERE m.id = ?
       FOR UPDATE`,
      [id]
    );

    if (!records.length) {
      const error = new Error("Maintenance record not found");
      error.statusCode = 404;
      throw error;
    }

    const record = records[0];

    if (["COMPLETED", "SCRAPPED"].includes(record.status)) {
      const error = new Error("Maintenance record is already closed");
      error.statusCode = 400;
      throw error;
    }

    if (record.tool_status === "SCRAPPED") {
      const error = new Error(
        "A scrapped tool cannot be returned to service"
      );
      error.statusCode = 400;
      throw error;
    }

    await connection.execute(
      `UPDATE tool_maintenance
       SET status = 'COMPLETED',
           maintenance_action = ?,
           completed_date = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [resolution_notes, id]
    );

    if (record.condition_status === "SERVICEABLE") {
      await connection.execute(
        `UPDATE tools
         SET status = 'AVAILABLE'
         WHERE id = ? AND status = 'MAINTENANCE'`,
        [record.tool_id]
      );
    }
  });

  return getById(id);
};

// Delete completed maintenance record
const deleteRecord = async (id) => {
  return await withTransaction(async (connection) => {
    const [records] = await connection.execute(
      `SELECT id, status
       FROM tool_maintenance
       WHERE id = ?
       FOR UPDATE`,
      [id]
    );

    if (!records.length) {
      const error = new Error("Maintenance record not found");
      error.statusCode = 404;
      throw error;
    }

    if (records[0].status !== "COMPLETED") {
      const error = new Error(
        "Only completed maintenance records can be deleted"
      );
      error.statusCode = 400;
      throw error;
    }

    await connection.execute(
      `DELETE FROM tool_maintenance
       WHERE id = ? AND status = 'COMPLETED'`,
      [id]
    );

    return true;
  });
};

module.exports = {
  getAll,
  getById,
  create,
  update,
  updateStatus,
  assignTechnician,
  complete,
  deleteRecord,
};
