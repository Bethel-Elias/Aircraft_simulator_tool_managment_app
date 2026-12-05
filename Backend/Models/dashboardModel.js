const { query } = require("../config/db.config");

const getOverview = async () => {
  const [statistics, statusRows, recentTransactions] = await Promise.all([
    query(`
      SELECT
        COUNT(*) AS totalTools,
        COALESCE(SUM(status = 'AVAILABLE'), 0) AS available,
        COALESCE(SUM(status = 'ISSUED'), 0) AS issued,
        COALESCE(SUM(status = 'MAINTENANCE'), 0) AS maintenance,
        COALESCE(SUM(status = 'MISSING'), 0) AS missing
      FROM tools
    `),

    query(`
      SELECT status, COUNT(*) AS value
      FROM tools
      GROUP BY status
    `),

    // Recent transactions
    query(`
      SELECT
        tr.id,
        tr.transaction_type,
        tr.issue_date,
        tr.expected_return,
        tr.return_date,
        tr.created_at,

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

      ORDER BY tr.created_at DESC
      LIMIT 5
    `),
  ]);

  const overdueRows = await query(`
    SELECT COUNT(DISTINCT tool_id) AS overdue
    FROM tool_transactions
    WHERE transaction_type = 'ISSUE'
      AND return_date IS NULL
      AND expected_return < NOW()
  `);

  const stats = statistics[0];

  return {
    statistics: {
      totalTools: Number(stats.totalTools),
      available: Number(stats.available),
      issued: Number(stats.issued),
      overdue: Number(overdueRows[0].overdue),
      maintenance: Number(stats.maintenance),
      missing: Number(stats.missing),
    },

    toolStatus: statusRows.map((item) => ({
      name: item.status,
      value: Number(item.value),
    })),

    recentTransactions,
  };
};

module.exports = {
  getOverview,
};


