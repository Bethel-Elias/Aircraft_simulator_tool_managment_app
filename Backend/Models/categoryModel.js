const { query } = require("../config/db.config");

const getAll = async () => {
  return await query(`
    SELECT id, name, description, created_at, updated_at
    FROM tool_categories
    ORDER BY name ASC
  `);
};

const getPaginated = async ({ page, limit, search = "" }) => {
  const searchTerm = `%${search}%`;

  const countRows = await query(
    `SELECT COUNT(*) AS totalRecords
     FROM tool_categories
     WHERE name LIKE ? OR description LIKE ?`,
    [searchTerm, searchTerm]
  );

  const totalRecords = Number(countRows[0]?.totalRecords || 0);
  const totalPages = Math.ceil(totalRecords / limit);

  // Keep the requested page within the available range.
  const currentPage = totalPages === 0 ? 1 : Math.min(page, totalPages);

  const offset = (currentPage - 1) * limit;

  const data = await query(
    `SELECT id, name, description, created_at, updated_at
     FROM tool_categories
     WHERE name LIKE ? OR description LIKE ?
     ORDER BY name ASC, id ASC
     LIMIT ? OFFSET ?`,
    [searchTerm, searchTerm, limit, offset]
  );

  return {
    data,
    pagination: {
      currentPage,
      pageSize: limit,
      totalRecords,
      totalPages,
    },
  };
};

const getById = async (id) => {
  const rows = await query(
    `SELECT id, name, description
     FROM tool_categories
     WHERE id = ?`,
    [id]
  );

  return rows[0] || null;
};

const create = async ({ name, description }) => {
  const result = await query(
    `INSERT INTO tool_categories (name, description)
     VALUES (?, ?)`,
    [name, description || null]
  );

  return getById(result.insertId);
};

const update = async (id, { name, description }) => {
  await query(
    `UPDATE tool_categories
     SET name = ?, description = ?
     WHERE id = ?`,
    [name, description || null, id]
  );

  return getById(id);
};

const remove = async (id) => {
  return await query(`DELETE FROM tool_categories WHERE id = ?`, [id]);
};

module.exports = {
  getAll,
  getPaginated,
  getById,
  create,
  update,
  remove,
};
