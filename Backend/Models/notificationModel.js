const { query } = require("../config/db.config");
// Create a notification for one user
exports.createNotification = async (
  userId,
  title,
  message,
  type = "INFO"
) => {
  return query(
    `INSERT INTO notifications
      (user_id, title, message, type)
     VALUES (?, ?, ?, ?)`,
    [userId, title, message, type]
  );
};

// Get the latest 50 notifications for a user
exports.findNotificationsByUserId = async (userId, limit, offset) => {
  return await query(
    `SELECT id, title, message, type, is_read, created_at
     FROM notifications
     WHERE user_id = ?
     ORDER BY created_at DESC, id DESC
     LIMIT ? OFFSET ?`,
    [userId, limit, offset]
  );
};

// Get total number of notifications for a user
exports.countNotificationsByUserId = async (userId) => {
  const rows = await query(
    `SELECT COUNT(*) AS total
     FROM notifications
     WHERE user_id = ?`,
    [userId]
  );

  return Number(rows[0].total);
}

// Mark one notification as read
exports.markAsRead = async (notificationId, userId) => {
  return await query(
    `UPDATE notifications
     SET is_read = TRUE
     WHERE id = ? AND user_id = ?`,
    [notificationId, userId]
  );
};

// Mark all unread notifications as read
exports.markAllAsRead = async (userId) => {
  return await query(
    `UPDATE notifications
     SET is_read = TRUE
     WHERE user_id = ? AND is_read = FALSE`,
    [userId]
  );
};

// Create notifications for multiple users
exports.createNotifications = async (
  userIds,
  title,
  message,
  type = "INFO"
) => {
  const uniqueIds = [...new Set(userIds.map(Number))].filter(
    (id) => Number.isInteger(id) && id > 0
  );

  if (uniqueIds.length === 0) return;

  return Promise.all(
    uniqueIds.map((userId) =>
      exports.createNotification(userId, title, message, type)
    )
  );
};

// Notify users based on their roles
exports.createNotificationsForRoles = async (
  roles,
  title,
  message,
  type = "INFO",
  excludeUserId = null
) => {
  if (!roles.length) return;

  const placeholders = roles.map(() => "?").join(",");

  const users = await query(
    `SELECT id
     FROM users
     WHERE role IN (${placeholders})
       AND status = 'ACTIVE'
       ${excludeUserId ? "AND id <> ?" : ""}`,
    excludeUserId ? [...roles, excludeUserId] : roles
  );

  const userIds = users.map((user) => user.id);

  return exports.createNotifications(
    userIds,
    title,
    message,
    type
  );
};

// Count unread notifications for a user
exports.countUnreadNotifications = async (userId) => {
  const rows = await query(
    `SELECT COUNT(*) AS total
     FROM notifications
     WHERE user_id = ? AND is_read = FALSE`,
    [userId]
  );

  return Number(rows[0].total);
};