 const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const NotificationsController = require('../controllers/notifications.controller');

// All routes require auth
router.use(authMiddleware());

router.get('/', NotificationsController.getAllNotifications);
router.patch('/:id/read', NotificationsController.markAsRead);
router.get('/unread/count', NotificationsController.getUnreadCount);
router.get('/unread', NotificationsController.getUnreadNotifications);

module.exports = router; 
 