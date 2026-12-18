const notificationModel = require("../Models/notificationModel");

// Notifications must not interrupt a successful business operation.
exports.safeNotify = async (callback) => {
  try {
    await callback();
  } catch (error) {
    console.error("Notification creation failed:", error);
  }
};
