const {Notification} = require('../models/Notification');
const AppError = require('../errors/appError');

exports.getAll = async (userId) => {
  const notifications = await Notification.find({ userId }).sort({ timestamp: -1 });
  // Optional: throw if no notifications found
  // if (!notifications.length) throw new AppError('No notifications found', 404);
  return notifications;
};

exports.markAsRead = async (notificationId, userId) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { isRead: true },
    { new: true }
  );

  if (!notification) {
    throw new AppError('Notification not found or unauthorized', 404);
  }

  // Update unread count via Socket.IO
  const unreadCount = await Notification.countDocuments({ userId, isRead: false });
  if (global.io) {
    global.io.to(userId.toString()).emit('notification:count', unreadCount);
  }

  return { msg: 'Notification marked as read', notification };
};

exports.getUnreadCount = async (userId) => {
  return Notification.countDocuments({ userId, isRead: false });
};

exports.getUnread = async (userId) => {
  return Notification.find({ userId, isRead: false }).sort({ timestamp: -1 });
};
