// utils/notifyAdmin.js
const User = require('../models/User');
const {Notification} = require('../models/Notification');

const notifyAdmin = async (initiatorId, action, itemType, itemTitle = '', link = null) => {
  const actionMessages = {
    create: `New ${itemType}: "${itemTitle}"`,
    update: `${itemType} updated: "${itemTitle}"`,
    delete: `${itemType} deleted: "${itemTitle}"`,
    publish: `${itemType} published: "${itemTitle}"`, 
    unpublish: `${itemType} unpublished: "${itemTitle}"`,
    status_change: `${itemType} status changed: "${itemTitle}"`,
    reply: `New reply on ${itemType}: "${itemTitle}"`,
  };

  const message = actionMessages[action] || `${itemType} ${action}: "${itemTitle}"`;

  try {
    // Find all admins (exclude initiator only if they are admin and we don't want self-notify)
    const adminQuery = { role: { $in: ['admin', 'superadmin'] } };
    if (initiatorId) {
      adminQuery._id = { $ne: initiatorId }; // Safe: if initiator not admin → no effect
    }

    const admins = await User.find(adminQuery).select('_id');

    if (admins.length === 0) {
      console.log('No admins found to notify (or only the initiator is admin)');
      return;
    }

    // Create notifications
  const notifications = admins.map(admin => ({
  userId: admin._id,
  message,
  type: 'system',
  isAdminNotification: true,
  details: {
    initiatorId: initiatorId || null,
    action,
    itemType,
    itemTitle,
    link,
  },
}));


    const createdNotifs = await Notification.insertMany(notifications);

    // Map created notifications by userId for fast lookup
    const notifMap = {};
    createdNotifs.forEach(n => {
      notifMap[n.userId.toString()] = {
        _id: n._id,
        message: n.message,
        type: n.type,
        createdAt: n.createdAt,
        isRead: n.isRead,
        details: n.details,
      };
    });

    if (global.io) {
      for (const admin of admins) {
        const uid = admin._id.toString();
        const notif = notifMap[uid];

        if (notif) {
          global.io.to(uid).emit('notification:new', notif);
        }

        // Update unread count
        const unread = await Notification.countDocuments({
          userId: admin._id,
          isRead: false,
        });
        global.io.to(uid).emit('notification:count', unread);
      }
    }

    console.log(`Admin notification sent to ${admins.length} admin(s): ${message}`);
  } catch (err) {
    console.error('Failed to notify admins:', err.message);
  }
};

module.exports = notifyAdmin;