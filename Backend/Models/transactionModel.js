const { query, withTransaction } = require("../config/db.config");


// ==========================================
// GET ALL TRANSACTIONS WITH PAGINATION
// ==========================================

const getAll = async ({
  page = 1,
  limit = 10,
  search = "",
  type = "ALL",
}) => {
  const offset = (page - 1) * limit;

  const conditions = [];
  const params = [];

  // Transaction type filter
  if (type !== "ALL") {
    conditions.push("tr.transaction_type = ?");
    params.push(type);
  }

  // Search filter
  if (search) {
    conditions.push(`(
      t.tool_id LIKE ?
      OR t.tool_name LIKE ?
      OR tech.full_name LIKE ?
      OR reporter.full_name LIKE ?
      OR s.simulator_code LIKE ?
      OR tr.transaction_type LIKE ?
      OR tr.from_location LIKE ?
      OR tr.to_location LIKE ?
    )`);

    const searchValue = `%${search}%`;

    params.push(
      searchValue,
      searchValue,
      searchValue,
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

  const joins = `
    FROM tool_transactions tr

    INNER JOIN tools t
      ON t.id = tr.tool_id

    LEFT JOIN users tech
      ON tech.id = tr.technician_id

    LEFT JOIN users reporter
      ON reporter.id = tr.reported_by

    LEFT JOIN users returner
      ON returner.id = tr.returned_by

    LEFT JOIN simulators s
      ON s.id = tr.simulator_id

    ${whereClause}
  `;

  // Paginated transaction records
  const records = await query(
    `SELECT
        tr.id,
        tr.tool_id,
        t.tool_id AS tool_code,
        t.tool_name,

        tr.technician_id,
        tech.full_name AS technician_name,

        tr.reported_by,
        reporter.full_name AS reporter_name,

        tr.returned_by,
        returner.full_name AS returned_by_name,

        tr.simulator_id,
        s.simulator_code,
        s.simulator_type,

        tr.transaction_type,
        tr.from_location,
        tr.to_location,

        tr.issue_date,
        tr.expected_return,
        tr.return_date,

        tr.condition_before,
        tr.condition_after,
        tr.comments,
        tr.created_at

     ${joins}

     ORDER BY tr.created_at DESC, tr.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  // Total records matching the current filters
  const countRows = await query(
    `SELECT COUNT(*) AS total
     ${joins}`,
    params
  );

  // Global statistics (not limited by search or pagination)
  const statsRows = await query(
    `SELECT
        COUNT(*) AS total,

        COALESCE(SUM(
          CASE
            WHEN transaction_type = 'ISSUE'
              AND return_date IS NULL
            THEN 1 ELSE 0
          END
        ), 0) AS issued,

        COALESCE(SUM(
          CASE
            WHEN transaction_type = 'MISSING'
            THEN 1 ELSE 0
          END
        ), 0) AS missing,

        COALESCE(SUM(
          CASE
            WHEN transaction_type = 'DAMAGED'
            THEN 1 ELSE 0
          END
        ), 0) AS damaged

     FROM tool_transactions`
  );

  return {
    records,
    total: Number(countRows[0]?.total || 0),
    stats: {
      total: Number(statsRows[0]?.total || 0),
      issued: Number(statsRows[0]?.issued || 0),
      missing: Number(statsRows[0]?.missing || 0),
      damaged: Number(statsRows[0]?.damaged || 0),
    },
  };
};

// ==========================================
// GET TRANSACTION BY ID
// ==========================================

const getById = async (id) => {
  const rows = await query(
    `SELECT
        tr.*,

        t.tool_id AS tool_code,
        t.tool_name,

        tech.full_name AS technician_name,
        reporter.full_name AS reporter_name,
        returner.full_name AS returned_by_name,

        s.simulator_code,
        s.simulator_type

     FROM tool_transactions tr

     INNER JOIN tools t
       ON t.id = tr.tool_id

     LEFT JOIN users tech
       ON tech.id = tr.technician_id

     LEFT JOIN users reporter
       ON reporter.id = tr.reported_by

     LEFT JOIN users returner
       ON returner.id = tr.returned_by

     LEFT JOIN simulators s
       ON s.id = tr.simulator_id

     WHERE tr.id = ?`,
    [id]
  );

  return rows[0] || null;
};

// ==========================================
// ISSUE TOOL
// ==========================================

const issue = async (data) => {
  const id = await withTransaction(async (connection) => {
    const [tools] = await connection.execute(
      `SELECT
          id,
          status,
          condition_status,
          location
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

    const tool = tools[0];

    if (tool.status !== "AVAILABLE") {
      const error = new Error("Only available tools can be issued");
      error.statusCode = 400;
      throw error;
    }

    if (tool.condition_status !== "SERVICEABLE") {
      const error = new Error("Only serviceable tools can be issued");
      error.statusCode = 400;
      throw error;
    }

    if (data.simulator_id) {
      const [simulators] = await connection.execute(
        `SELECT id, status
         FROM simulators
         WHERE id = ?`,
        [data.simulator_id]
      );

      if (!simulators.length) {
        const error = new Error("Simulator not found");
        error.statusCode = 404;
        throw error;
      }

      if (simulators[0].status !== "OPERATIONAL") {
        const error = new Error(
          "Tools can only be issued to operational simulators"
        );
        error.statusCode = 400;
        throw error;
      }
    }

    const [result] = await connection.execute(
      `INSERT INTO tool_transactions (
          tool_id,
          technician_id,
          reported_by,
          simulator_id,
          transaction_type,
          issue_date,
          expected_return,
          condition_before,
          comments
       )
       VALUES (?, ?, ?, ?, 'ISSUE', NOW(), ?, ?, ?)`,
      [
        data.tool_id,
        data.technician_id,
        data.reported_by,
        data.simulator_id || null,
        data.expected_return,
        tool.condition_status,
        data.comments || null,
      ]
    );

    await connection.execute(
      `UPDATE tools
       SET status = 'ISSUED'
       WHERE id = ?`,
      [data.tool_id]
    );

    return result.insertId;
  });

  return getById(id);
};

// ==========================================
// RETURN TOOL
// Update the original ISSUE transaction
// ==========================================

const returnTool = async (data) => {
  await withTransaction(async (connection) => {
    const [records] = await connection.execute(
      `SELECT
          tr.id,
          tr.tool_id,
          tr.transaction_type,
          tr.return_date,
          t.condition_status,
          t.status AS tool_status

       FROM tool_transactions tr

       INNER JOIN tools t
         ON t.id = tr.tool_id

       WHERE tr.id = ?
       FOR UPDATE`,
      [data.transaction_id]
    );

    if (!records.length) {
      const error = new Error("Transaction not found");
      error.statusCode = 404;
      throw error;
    }

    const record = records[0];

    if (record.transaction_type !== "ISSUE" || record.return_date !== null) {
      const error = new Error("This tool has no outstanding issue transaction");
      error.statusCode = 400;
      throw error;
    }

    if (record.tool_status !== "ISSUED") {
      const error = new Error(
        "Tool status does not allow this return operation"
      );
      error.statusCode = 400;
      throw error;
    }

    await connection.execute(
      `UPDATE tool_transactions
       SET
          return_date = NOW(),
          returned_by = ?,
          condition_after = ?,
          comments = COALESCE(?, comments)
       WHERE id = ?`,
      [
        data.returned_by,
        data.condition_after,
        data.comments || null,
        data.transaction_id,
      ]
    );

    let nextStatus;

    if (data.condition_after === "SERVICEABLE") {
      nextStatus = "AVAILABLE";
    } else {
      nextStatus = "MAINTENANCE";
    }

    await connection.execute(
      `UPDATE tools
       SET
          status = ?,
          condition_status = ?
       WHERE id = ?`,
      [nextStatus, data.condition_after, record.tool_id]
    );
  });

  return getById(data.transaction_id);
};

// ==========================================
// TRANSFER TOOL
// ==========================================

const transfer = async (data) => {
  const id = await withTransaction(async (connection) => {
    const [tools] = await connection.execute(
      `SELECT id, status, location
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

    const tool = tools[0];

    if (tool.status !== "AVAILABLE") {
      const error = new Error("Only available tools can be transferred");
      error.statusCode = 400;
      throw error;
    }

    const [result] = await connection.execute(
      `INSERT INTO tool_transactions (
          tool_id,
          technician_id,
          reported_by,
          transaction_type,
          from_location,
          to_location,
          comments
       )
       VALUES (?, ?, ?, 'TRANSFER', ?, ?, ?)`,
      [
        data.tool_id,
        data.technician_id || null,
        data.reported_by,
        tool.location,
        data.to_location,
        data.comments || null,
      ]
    );

    await connection.execute(
      `UPDATE tools
       SET location = ?
       WHERE id = ?`,
      [data.to_location, data.tool_id]
    );

    return result.insertId;
  });

  return getById(id);
};

// ==========================================
// REPORT MISSING TOOL
// ==========================================

const reportMissing = async (data) => {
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
      const error = new Error("Tool cannot be reported missing");
      error.statusCode = 400;
      throw error;
    }

    const [result] = await connection.execute(
      `INSERT INTO tool_transactions (
          tool_id,
          technician_id,
          reported_by,
          transaction_type,
          comments
       )
       VALUES (?, ?, ?, 'MISSING', ?)`,
      [
        data.tool_id,
        data.technician_id || null,
        data.reported_by,
        data.comments || null,
      ]
    );

    await connection.execute(
      `UPDATE tools
       SET status = 'MISSING'
       WHERE id = ?`,
      [data.tool_id]
    );

    return result.insertId;
  });

  return getById(id);
};

// ==========================================
// REPORT DAMAGED TOOL
// ==========================================

const reportDamaged = async (data) => {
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
      const error = new Error("This tool cannot be reported damaged");
      error.statusCode = 400;
      throw error;
    }

    const [result] = await connection.execute(
      `INSERT INTO tool_transactions (
          tool_id,
          technician_id,
          reported_by,
          transaction_type,
          comments
       )
       VALUES (?, ?, ?, 'DAMAGED', ?)`,
      [
        data.tool_id,
        data.technician_id || null,
        data.reported_by,
        data.comments || null,
      ]
    );

    await connection.execute(
      `UPDATE tools
       SET
          status = 'MAINTENANCE',
          condition_status = 'DAMAGED'
       WHERE id = ?`,
      [data.tool_id]
    );

    return result.insertId;
  });

  return getById(id);
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  getAll,
  getById,
  issue,
  returnTool,
  transfer,
  reportMissing,
  reportDamaged,
};
