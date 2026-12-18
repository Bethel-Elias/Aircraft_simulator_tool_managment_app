
const { query } = require("../config/db.config");

// Find a user by employee ID, including the password hash
async function findUserByEmployeeId(employeeId) {
  const users = await query(
    `SELECT id, employee_id, full_name, email,
            role, status, password_hash
     FROM users
     WHERE employee_id = ?
     LIMIT 1`,
    [employeeId]
  );

  return users[0] || null;
}

// Find a user by database ID
async function findUserById(id) {
  const users = await query(
    `SELECT id, employee_id, full_name, email, role, status
     FROM users
     WHERE id = ?
     LIMIT 1`,
    [id]
  );

  return users[0] || null;
}

// Retrieve the user's password hash
async function findPasswordHashById(id) {
  const users = await query(
    `SELECT password_hash
     FROM users
     WHERE id = ?
     LIMIT 1`,
    [id]
  );

  return users[0] || null;
}

// Update the user's password
async function updatePassword(id, passwordHash) {
  const result = await query(
    `UPDATE users
     SET password_hash = ?
     WHERE id = ?`,
    [passwordHash, id]
  );

  return result.affectedRows;
}

// Check whether another user already uses this email
async function findUserByEmail(email, excludeId) {
  const users = await query(
    `SELECT id
     FROM users
     WHERE email = ? AND id != ?
     LIMIT 1`,
    [email, excludeId]
  );

  return users[0] || null;
}

// Update the logged-in user's profile
async function updateProfile(id, fullName, email) {
  const result = await query(
    `UPDATE users
     SET full_name = ?, email = ?
     WHERE id = ?`,
    [fullName, email, id]
  );

  return result.affectedRows;
}

module.exports = {
  findUserByEmployeeId,
  findUserById,
  findPasswordHashById,
  updatePassword,
  findUserByEmail,
  updateProfile,
};
