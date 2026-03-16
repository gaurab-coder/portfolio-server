/**
 * @desc Utility to send notifications to a user
 * @usage Saves a notification in the database and emits it in real-time via Socket.IO
 * @param {string|ObjectId} userId - ID of the user to notify
 * @param {string} type - Type of notification (e.g., 'message', 'alert')
 * @param {string} message - Notification message content
 * @param {Object} details - Optional additional data related to the notification
 * @returns {Object} The saved notification object
 * @note Emits 'notification:new' and 'notification:count' events via global.io if Socket.IO is initialized
 */

const Notification = require('../models/Notification');

async function sendNotification(userId, type, message, details = {}) {
  try {
    // Save notification to DB
    const notification = await Notification.create({
      userId,
      type,
      message,
      details
    });

    // Count unread notifications
    const unreadCount = await Notification.countDocuments({ userId, isRead: false });

    // Emit real-time notification via socket.io
    if (global.io) {
      const userIdStr = userId.toString();
      global.io.to(userIdStr).emit('notification:new', notification);
      global.io.to(userIdStr).emit('notification:count', unreadCount);
    }

    return notification;
  } catch (error) {
    console.error("Error sending notification:", error);
  }
}

module.exports = sendNotification;
