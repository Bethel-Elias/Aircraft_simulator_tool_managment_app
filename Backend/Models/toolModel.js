const { query } = require("../config/db.config");

const getAll = async ({
  search = "",
  status = "",
  category_id = "",
  location = "",
  page = 1,
  limit = 20,
}) => {
  const conditions = [];
  const params = [];

  if (search.trim()) {
    conditions.push(`(
      t.tool_id LIKE ?
      OR t.tool_name LIKE ?
      OR t.part_number LIKE ?
      OR t.serial_number LIKE ?
    )`);

    const value = `%${search.trim()}%`;
    params.push(value, value, value, value);
  }

  if (status) {
    conditions.push("t.status = ?");
    params.push(status);
  }

  if (category_id) {
    conditions.push("t.category_id = ?");
    params.push(category_id);
  }

  if (location) {
    conditions.push("t.location = ?");
    params.push(location);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const countRows = await query(
    `SELECT COUNT(*) AS total
     FROM tools t
     ${where}`,
    params
  );

  const total = Number(countRows[0].total);

  const offset = (page - 1) * limit;

  const data = await query(
    `SELECT
      t.id,
      t.tool_id,
      t.tool_name,
      t.part_number,
      t.serial_number,
      t.category_id,
      c.name AS category_name,
      t.manufacturer,
      t.location,
      t.status,
      t.condition_status,
      t.qr_code,
      t.purchase_date,
      t.notes,

      active.simulator_code,
      active.simulator_type,

      calibration.next_calibration_date,
      calibration.result AS calibration_result

    FROM tools t

    LEFT JOIN tool_categories c
      ON c.id = t.category_id

    LEFT JOIN (
      SELECT
        tr.tool_id,
        s.simulator_code,
        s.simulator_type
      FROM tool_transactions tr
      INNER JOIN simulators s
        ON s.id = tr.simulator_id
      WHERE tr.transaction_type = 'ISSUE'
        AND tr.return_date IS NULL
        AND tr.id = (
          SELECT MAX(tr2.id)
          FROM tool_transactions tr2
          WHERE tr2.tool_id = tr.tool_id
            AND tr2.transaction_type = 'ISSUE'
            AND tr2.return_date IS NULL
        )
    ) active ON active.tool_id = t.id

    LEFT JOIN (
      SELECT
        cal.tool_id,
        cal.next_calibration_date,
        cal.result
      FROM calibrations cal
      WHERE cal.id = (
        SELECT MAX(cal2.id)
        FROM calibrations cal2
        WHERE cal2.tool_id = cal.tool_id
      )
    ) calibration ON calibration.tool_id = t.id

    ${where}

    ORDER BY t.created_at DESC
    LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const getById = async (id) => {
  const rows = await query(
    `SELECT
      t.*,
      c.name AS category_name
    FROM tools t
    LEFT JOIN tool_categories c
      ON c.id = t.category_id
    WHERE t.id = ?`,
    [id]
  );

  return rows[0] || null;
};

const create = async (tool) => {
  const {
    tool_id,
    tool_name,
    part_number,
    serial_number,
    category_id,
    manufacturer,
    location,
    condition_status,
    purchase_date,
    notes,
  } = tool;

  const result = await query(
    `INSERT INTO tools (
      tool_id,
      tool_name,
      part_number,
      serial_number,
      category_id,
      manufacturer,
      location,
      condition_status,
      purchase_date,
      notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      tool_id,
      tool_name,
      part_number || null,
      serial_number || null,
      category_id || null,
      manufacturer || null,
      location || null,
      condition_status || "SERVICEABLE",
      purchase_date || null,
      notes || null,
    ]
  );

  return getById(result.insertId);
};

const update = async (id, tool) => {
  const {
    tool_id,
    tool_name,
    part_number,
    serial_number,
    category_id,
    manufacturer,
    location,
    condition_status,
    purchase_date,
    notes,
  } = tool;

  await query(
    `UPDATE tools SET
      tool_id = ?,
      tool_name = ?,
      part_number = ?,
      serial_number = ?,
      category_id = ?,
      manufacturer = ?,
      location = ?,
      condition_status = ?,
      purchase_date = ?,
      notes = ?
    WHERE id = ?`,
    [
      tool_id,
      tool_name,
      part_number || null,
      serial_number || null,
      category_id || null,
      manufacturer || null,
      location || null,
      condition_status,
      purchase_date || null,
      notes || null,
      id,
    ]
  );

  return getById(id);
};

const updateStatus = async (id, status) => {
  await query(`UPDATE tools SET status = ? WHERE id = ?`, [status, id]);

  return getById(id);
};

const remove = async (id) => {
  return await query(`DELETE FROM tools WHERE id = ?`, [id]);
};

const getHistory = async (id) => {
  return await query(
    `SELECT
      tr.*,
      u.full_name AS technician_name,
      s.simulator_code
    FROM tool_transactions tr
    LEFT JOIN users u ON u.id = tr.technician_id
    LEFT JOIN simulators s ON s.id = tr.simulator_id
    WHERE tr.tool_id = ?
    ORDER BY tr.created_at DESC`,
    [id]
  );
};

const getCalibrationHistory = async (id) => {
  return await query(
    `SELECT *
     FROM calibrations
     WHERE tool_id = ?
     ORDER BY calibration_date DESC`,
    [id]
  );
};

module.exports = {
  getAll,
  getById,
  create,
  update,
  updateStatus,
  remove,
  getHistory,
  getCalibrationHistory,
};
