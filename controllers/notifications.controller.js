const NotificationService = require('../services/notifications.service');
const catchAsync = require('../utils/catchAsync');

/**
 * GET /api/notifications
 */
exports.getAllNotifications = catchAsync(async (req, res) => {
  const notifications = await NotificationService.getAll(req.user.id);
  res.json(notifications);
});

/**
 * PATCH /api/notifications/:id/read
 */
exports.markAsRead = catchAsync(async (req, res) => {
  const result = await NotificationService.markAsRead(req.params.id, req.user.id);
  res.json(result);
});

/**
 * GET /api/notifications/unread/count
 */
exports.getUnreadCount = catchAsync(async (req, res) => {
  const count = await NotificationService.getUnreadCount(req.user.id);
  res.json({ count });
});

/**
 * GET /api/notifications/unread
 */
exports.getUnreadNotifications = catchAsync(async (req, res) => {
  const notifications = await NotificationService.getUnread(req.user.id);
  res.json(notifications);
});
