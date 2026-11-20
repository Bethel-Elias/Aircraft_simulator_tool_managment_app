const { query } = require("../config/db.config");

const getAll = async () => {
  return await query(`
    SELECT
      id,
      simulator_code,
      simulator_type AS name,
      simulator_type AS aircraft_type,
      manufacturer,
      location,
      status,
      description,
      created_at,
      updated_at
    FROM simulators
    ORDER BY id DESC
  `);
};

const getById = async (id) => {
  const rows = await query(
    `SELECT
      id,
      simulator_code,
      simulator_type AS name,
      simulator_type AS aircraft_type,
      manufacturer,
      location,
      status,
      description,
      created_at,
      updated_at
    FROM simulators
    WHERE id = ?`,
    [id]
  );

  return rows[0];
};

const create = async (data) => {
  const result = await query(
    `INSERT INTO simulators
      (simulator_code, simulator_type, manufacturer,
       location, status, description)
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

const updateStatus = async (id, status) => {
  await query("UPDATE simulators SET status = ? WHERE id = ?", [status, id]);

  return getById(id);
};

const remove = async (id) => {
  return await query("DELETE FROM simulators WHERE id = ?", [id]);
};

const getWorkOrders = async (id) => {
  return await query(
    `SELECT
      id,
      work_order_number,
      simulator_id,
      system_name,
      priority,
      status
     FROM work_orders
     WHERE simulator_id = ?
     ORDER BY id DESC`,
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
  getWorkOrders,
};
