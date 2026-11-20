const { query } = require("../config/db.config");

const getAll = async () => {
  return await query(`
    SELECT id, name, description, created_at, updated_at
    FROM tool_categories
    ORDER BY name ASC
  `);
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
  getById,
  create,
  update,
  remove,
};
