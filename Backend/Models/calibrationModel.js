const { query } = require("../config/db.config");

// ==========================================
// GET ALL CALIBRATIONS
// ==========================================

// const getAll = async (filter = "ALL", search = "") => {
//   let sql = `
//     SELECT
//       c.id,
//       c.tool_id,
//       t.tool_id AS tool_code,
//       t.tool_name,
//       c.calibration_date,
//       c.next_calibration_date,
//       c.certificate_number,
//       c.calibration_provider,
//       c.result,
//       c.certificate_file,
//       c.remarks,
//       c.created_at,
//       CASE
//         WHEN c.result = 'FAIL' THEN 'FAILED'
//         WHEN c.next_calibration_date < CURDATE() THEN 'OVERDUE'
//         WHEN c.next_calibration_date <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)
//           THEN 'DUE_SOON'
//         ELSE 'VALID'
//       END AS status
//     FROM calibrations c
//     INNER JOIN tools t ON t.id = c.tool_id
//     WHERE 1 = 1
//   `;

//   const params = [];

//   if (filter === "DUE_SOON") {
//     sql += `
//       AND c.result = 'PASS'
//       AND c.next_calibration_date >= CURDATE()
//       AND c.next_calibration_date <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)
//     `;
//   } else if (filter === "OVERDUE") {
//     sql += `
//       AND c.result = 'PASS'
//       AND c.next_calibration_date < CURDATE()
//     `;
//   } else if (filter === "FAILED") {
//     sql += ` AND c.result = 'FAIL' `;
//   }

//   if (search.trim()) {
//     sql += `
//       AND (
//         t.tool_id LIKE ?
//         OR t.tool_name LIKE ?
//         OR c.certificate_number LIKE ?
//         OR c.calibration_provider LIKE ?
//       )
//     `;

//     const keyword = `%${search.trim()}%`;

//     params.push(keyword, keyword, keyword, keyword);
//   }

//   sql += ` ORDER BY c.next_calibration_date ASC`;

//   return await query(sql, params);
// };

// ==========================================
// GET ALL CALIBRATIONS WITH PAGINATION
// ==========================================

const getAll = async (
  filter = "ALL",
  search = "",
  page = 1,
  limit = 10
) => {
  const offset = (page - 1) * limit;

  let whereSql = `
    FROM calibrations c
    INNER JOIN tools t ON t.id = c.tool_id
    WHERE 1 = 1
  `;

  const params = [];

  // FILTER
  if (filter === "DUE_SOON") {
    whereSql += `
      AND c.result = 'PASS'
      AND c.next_calibration_date >= CURDATE()
      AND c.next_calibration_date <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)
    `;
  } else if (filter === "OVERDUE") {
    whereSql += `
      AND c.result = 'PASS'
      AND c.next_calibration_date < CURDATE()
    `;
  } else if (filter === "FAILED") {
    whereSql += ` AND c.result = 'FAIL' `;
  }

  // SEARCH
  if (search.trim()) {
    whereSql += `
      AND (
        t.tool_id LIKE ?
        OR t.tool_name LIKE ?
        OR c.certificate_number LIKE ?
        OR c.calibration_provider LIKE ?
      )
    `;

    const keyword = `%${search.trim()}%`;

    params.push(keyword, keyword, keyword, keyword);
  }

  // TOTAL MATCHING RECORDS
  const countRows = await query(
    `SELECT COUNT(*) AS total ${whereSql}`,
    params
  );

  const total = Number(countRows[0]?.total || 0);

  // PAGINATED RECORDS
  const sql = `
    SELECT
      c.id,
      c.tool_id,
      t.tool_id AS tool_code,
      t.tool_name,
      c.calibration_date,
      c.next_calibration_date,
      c.certificate_number,
      c.calibration_provider,
      c.result,
      c.certificate_file,
      c.remarks,
      c.created_at,
      CASE
        WHEN c.result = 'FAIL' THEN 'FAILED'
        WHEN c.next_calibration_date < CURDATE() THEN 'OVERDUE'
        WHEN c.next_calibration_date <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)
          THEN 'DUE_SOON'
        ELSE 'VALID'
      END AS status
    ${whereSql}
    ORDER BY c.next_calibration_date ASC, c.id DESC
    LIMIT ? OFFSET ?
  `;

  const records = await query(sql, [
    ...params,
    limit,
    offset,
  ]);

  return {
    data: records,
    total,
  };
};


// ==========================================
// GET CALIBRATION BY ID
// ==========================================

const getById = async (id) => {
  const rows = await query(
    `
      SELECT
        c.id,
        c.tool_id,
        t.tool_id AS tool_code,
        t.tool_name,
        c.calibration_date,
        c.next_calibration_date,
        c.certificate_number,
        c.calibration_provider,
        c.result,
        c.certificate_file,
        c.remarks,
        c.created_at,
        CASE
          WHEN c.result = 'FAIL' THEN 'FAILED'
          WHEN c.next_calibration_date < CURDATE() THEN 'OVERDUE'
          WHEN c.next_calibration_date <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)
            THEN 'DUE_SOON'
          ELSE 'VALID'
        END AS status
      FROM calibrations c
      INNER JOIN tools t ON t.id = c.tool_id
      WHERE c.id = ?
    `,
    [id]
  );

  return rows[0] || null;
};

// ==========================================
// GET TOOLS FOR CALIBRATION FORM
// ==========================================

const getTools = async () => {
  return await query(
    `
      SELECT
        id,
        tool_id,
        tool_name
      FROM tools
      WHERE status NOT IN ('SCRAPPED')
      ORDER BY tool_name ASC
    `
  );
};

// ==========================================
// CREATE CALIBRATION
// ==========================================

const create = async (data) => {
  const result = await query(
    `
      INSERT INTO calibrations (
        tool_id,
        calibration_date,
        next_calibration_date,
        certificate_number,
        calibration_provider,
        result,
        certificate_file,
        remarks
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      data.tool_id,
      data.calibration_date,
      data.next_calibration_date,
      data.certificate_number,
      data.calibration_provider || null,
      data.result,
      data.certificate_file || null,
      data.remarks || null,
    ]
  );

  return await getById(result.insertId);
};

// ==========================================
// UPDATE CALIBRATION
// ==========================================

const update = async (id, data) => {
  const result = await query(
    `
      UPDATE calibrations
      SET
        tool_id = ?,
        calibration_date = ?,
        next_calibration_date = ?,
        certificate_number = ?,
        calibration_provider = ?,
        result = ?,
        certificate_file = ?,
        remarks = ?
      WHERE id = ?
    `,
    [
      data.tool_id,
      data.calibration_date,
      data.next_calibration_date,
      data.certificate_number,
      data.calibration_provider || null,
      data.result,
      data.certificate_file || null,
      data.remarks || null,
      id,
    ]
  );

  if (result.affectedRows === 0) {
    return null;
  }

  return await getById(id);
};

// ==========================================
// DELETE CALIBRATION
// ==========================================

const deleteById = async (id) => {
  return await query(`DELETE FROM calibrations WHERE id = ?`, [id]);
};

// ==========================================
// DASHBOARD CALIBRATION SUMMARY
// ==========================================

const getSummary = async () => {
  const rows = await query(`
    SELECT
      COUNT(*) AS total,

      SUM(
        CASE
          WHEN result = 'PASS'
            AND next_calibration_date > DATE_ADD(CURDATE(), INTERVAL 30 DAY)
          THEN 1 ELSE 0
        END
      ) AS valid,

      SUM(
        CASE
          WHEN result = 'PASS'
            AND next_calibration_date >= CURDATE()
            AND next_calibration_date <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)
          THEN 1 ELSE 0
        END
      ) AS due_soon,

      SUM(
        CASE
          WHEN result = 'PASS'
            AND next_calibration_date < CURDATE()
          THEN 1 ELSE 0
        END
      ) AS overdue,

      SUM(
        CASE
          WHEN result = 'FAIL'
          THEN 1 ELSE 0
        END
      ) AS failed

    FROM calibrations
  `);

  return rows[0];
};

module.exports = {
  getAll,
  getById,
  getTools,
  create,
  update,
  deleteById,
  getSummary,
};
