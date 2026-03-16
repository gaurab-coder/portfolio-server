


// routes/admin/users.js
const express = require('express');
const { body, validationResult } = require('express-validator');
const authMiddleware = require('../../middleware/auth');
const User = require('../../models/User');
const Notification = require('../../models/Notification');
const transporter = require('../../config/nodemailer');

const router = express.Router();

/**
 * @desc Reserved usernames that cannot be used
 */
const reservedUsernames = ['admin', 'superadmin', 'root', 'support', 'moderator'];

/**
 * @desc Notify user via email, DB, and real-time socket about admin actions
 * @param {Object} user - Mongoose User document
 * @param {Object} options
 * @param {'verify'|'suspend'|'deactivate'|'delete'} options.type - Action type
 * @param {boolean} options.isActive - true = activate/verify, false = suspend/unverify
 * @param {string} [options.note] - Admin note to include
 */
const notifyUser = async (
  user,
  {
    type,
    isActive,
    note = null,
  }
) => {
  let title, emailSubject, emailMessage, dbMessage;
  const adminNote = note ? `<p><strong>Administrator note:</strong> ${note}</p>` : '';

  switch (type) {
    case 'verify':
      title = isActive ? 'Account Verified' : 'Account Unverified';
      emailSubject = `Your Aawas Account Has Been ${isActive ? 'Verified' : 'Unverified'}`;
      emailMessage = isActive
        ? 'Your account has been manually verified by an administrator.'
        : 'Your account has been manually un-verified by an administrator.';
      dbMessage = `${isActive ? 'Verified' : 'Unverified'} by admin`;
      break;

    case 'suspend':
      title = isActive ? 'Account Unsuspended' : 'Account Suspended';
      emailSubject = `Your Aawas Account Has Been ${isActive ? 'Unsuspended' : 'Suspended'}`;
      emailMessage = isActive
        ? 'Your account has been unsuspended and is now active again.'
        : 'Your account has been suspended by an administrator.';
      dbMessage = `${isActive ? 'Unsuspended' : 'Suspended'} by admin`;
      break;

    case 'deactivate':
      title = 'Account Deactivated';
      emailSubject = 'Your Aawas Account Has Been Deactivated';
      emailMessage = 'Your account has been deactivated by an administrator.';
      dbMessage = 'Deactivated by admin';
      break;

    case 'delete':
      title = 'Account Marked for Deletion';
      emailSubject = 'Your Aawas Account Is Scheduled for Deletion';
      emailMessage = 'Your account has been marked for permanent deletion. It will be removed in 60 days.';
      dbMessage = 'Marked for deletion by admin';
      break;

    default:
      return;
  }

  const mailOptions = {
    to: user.email,
    from: process.env.EMAIL_FROM,
    subject: emailSubject,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin:auto; padding:20px; border:1px solid #e0e0e0; border-radius:8px;">
        <h2 style="color:#1a4d80; text-align:center;">${title}</h2>
        <p>Dear <strong>${user.username}</strong>,</p>
        <p>${emailMessage}</p>
        ${adminNote}
        <p>If you believe this action was taken in error, please contact us at
          <a href="mailto:${process.env.EMAIL_FROM}">${process.env.EMAIL_FROM}</a>.
        </p>
        <hr style="margin:20px 0; border:none; border-top:1px solid #eee;" />
        <p style="font-size:12px; color:#666;">
          This is an automated message from Aawas. Do not reply directly.
        </p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Email sent to ${user.email} (${emailSubject})`);
  } catch (err) {
    console.error(`Failed to send email to ${user.email}:`, err.message);
  }

  let notification;
  try {
    notification = await Notification.create({
      userId: user._id,
      message: dbMessage + (note ? ` – ${note}` : ''),
      type: type === 'verify' ? 'verification' : type,
      details: { note },
    });
  } catch (err) {
    console.error('Failed to create notification record:', err);
  }

  if (global.io && notification) {
    const userIdStr = user._id.toString();
    const payload = {
      _id: notification._id,
      type: notification.type,
      message: notification.message,
      userId: user._id,
      isRead: false,
      timestamp: notification.timestamp,
      details: notification.details,
    };

    global.io.to(userIdStr).emit('notification:new', payload);

    const unread = await Notification.countDocuments({
      userId: user._id,
      isRead: false,
    });
    global.io.to(userIdStr).emit('notification:count', unread);
  }
};

/**
 * @desc Validation rules for updating user profile
 */
const validateUpdateUser = [
  body('username')
    .optional()
    .trim()
    .isLength({ min: 3 })
    .withMessage('Username must be at least 3 characters'),
  body('email').optional().isEmail().withMessage('Please enter a valid email'),
  body('role')
    .optional()
    .isIn(['superadmin', 'admin', 'user'])
    .withMessage('Invalid role'),
];

/**
 * @desc Validation rules for verifying user
 */
const validateVerifyUser = [
  body('isVerified')
    .isBoolean()
    .withMessage('isVerified must be a boolean'),
  body('verificationNotes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Verification notes must be 500 characters or less'),
];

/**
 * @desc Validation rules for suspending/unsuspending user
 */
const validateStatus = [
  body('status')
    .isIn(['active', 'suspended'])
    .withMessage('Invalid status. Must be active or suspended'),
  body('suspensionNote')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Suspension note cannot exceed 500 characters'),
];

/**
 * @desc Validation rules for deactivating user
 */
const validateDeactivateUser = [
  body('reason')
    .optional()
    .isIn([
      'no_longer_needed',
      'privacy_concerns',
      'too_many_emails',
      'switching_platforms',
      'other',
    ])
    .withMessage('Invalid reason'),
];

/**
 * @desc Validation rules for marking user for deletion
 */
const validateDeleteUser = [
  body('reason')
    .optional()
    .isIn([
      'no_longer_needed',
      'privacy_concerns',
      'too_many_emails',
      'switching_platforms',
      'other',
    ])
    .withMessage('Invalid reason'),
];

/**
 * @swagger
 * tags:
 *   name: Admin - Users
 *   description: Admin panel user management (Admin/Superadmin only)
 */

/**
 * @swagger
 * /api/admin/users:
 *   get:
 *     summary: Get paginated list of all users
 *     tags: [Admin - Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Users per page
 *     responses:
 *       200:
 *         description: Paginated list of users
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 users:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       _id: { type: string }
 *                       username: { type: string }
 *                       email: { type: string }
 *                       role: { type: string, enum: [user, admin, superadmin] }
 *                       status: { type: string }
 *                       isVerified: { type: boolean }
 *                       verificationNotes: { type: string, nullable: true }
 *                       statusMessage: { type: string }
 *                       deletionDate: { type: string, format: date-time, nullable: true }
 *                       createdAt: { type: string, format: date-time }
 *                       updatedAt: { type: string, format: date-time }
 *                 page: { type: integer }
 *                 pages: { type: integer }
 *                 total: { type: integer }
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - insufficient role
 */
router.get(
  '/',
  authMiddleware(['admin', 'superadmin']),
  async (req, res, next) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;
      const skip = (page - 1) * limit;

      const users = await User.find()
        .select(
          'username email role status isVerified verificationNotes statusMessage deletionDate createdAt updatedAt'
        )
        .skip(skip)
        .limit(limit)
        .lean();

      const total = await User.countDocuments();
      const pages = Math.ceil(total / limit);

      res.json({ users, page, pages, total });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * @swagger
 * /api/admin/users/by-username/{username}:
 *   get:
 *     summary: Get user by username
 *     tags: [Admin - Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: username
 *         required: true
 *         schema:
 *           type: string
 *         example: johndoe
 *     responses:
 *       200:
 *         description: User found
 *       404:
 *         description: User not found
 *       401:
 *         description: Unauthorized
 */
router.get(
  '/by-username/:username',
  authMiddleware(['admin', 'superadmin']),
  async (req, res) => {
    const user = await User.findOne({ username: req.params.username })
      .select(
        'username email role status isVerified verificationNotes statusMessage _id'
      )
      .lean();

    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  }
);

/**
 * @swagger
 * /api/admin/users/{id}:
 *   put:
 *     summary: Update user profile (username, email, role)
 *     tags: [Admin - Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               username:
 *                 type: string
 *                 minLength: 3
 *               email:
 *                 type: string
 *                 format: email
 *               role:
 *                 type: string
 *                 enum: [user, admin, superadmin]
 *     responses:
 *       200:
 *         description: User updated
 *       400:
 *         description: Validation error or duplicate
 *       403:
 *         description: Cannot modify superadmin
 *       404:
 *         description: User not found
 */
router.put(
  '/:id',
  authMiddleware(['admin', 'superadmin']),
  validateUpdateUser,
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const { id } = req.params;
      const { username, email, role } = req.body;

      const user = await User.findById(id);
      if (!user) return res.status(404).json({ message: 'User not found' });

      if (user.role === 'superadmin' && req.user.role !== 'superadmin')
        return res.status(403).json({ message: 'Cannot modify superadmin user' });

      if (username && username !== user.username) {
        if (reservedUsernames.includes(username.toLowerCase()))
          return res.status(400).json({ message: 'This username is not allowed' });

        const exists = await User.findOne({ username });
        if (exists && exists._id.toString() !== id)
          return res.status(400).json({ message: 'Username already exists' });

        user.username = username;
      }

      if (email && email !== user.email) {
        const exists = await User.findOne({ email });
        if (exists && exists._id.toString() !== id)
          return res.status(400).json({ message: 'Email already exists' });

        user.email = email;
      }

      if (
        role &&
        (role === 'superadmin' || user.role === 'superadmin') &&
        req.user.role !== 'superadmin'
      )
        return res
          .status(403)
          .json({ message: 'Only superadmin can assign or modify superadmin role' });

      if (role) user.role = role;

      await user.save();

      res.json({
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        status: user.status,
        isVerified: user.isVerified,
        verificationNotes: user.verificationNotes,
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * @swagger
 * /api/admin/users/{id}/verify:
 *   patch:
 *     summary: Verify or unverify user
 *     tags: [Admin - Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - isVerified
 *             properties:
 *               isVerified:
 *                 type: boolean
 *               verificationNotes:
 *                 type: string
 *                 maxLength: 500
 *     responses:
 *       200:
 *         description: Verification status updated
 *       400:
 *         description: Validation error
 *       403:
 *         description: Cannot verify superadmin
 *       404:
 *         description: User not found
 */
router.patch(
  '/:id/verify',
  authMiddleware(['admin', 'superadmin']),
  validateVerifyUser,
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const { id } = req.params;
      const { isVerified, verificationNotes } = req.body;

      const user = await User.findById(id);
      if (!user) return res.status(404).json({ message: 'User not found' });

      if (user.role === 'superadmin' && req.user.role !== 'superadmin')
        return res.status(403).json({ message: 'Cannot verify superadmin user' });

      const changed = user.isVerified !== isVerified;
      user.isVerified = isVerified;
      if (verificationNotes !== undefined) user.verificationNotes = verificationNotes;

      await user.save();

      if (changed) {
        await notifyUser(user, {
          type: 'verify',
          isActive: isVerified,
          note: verificationNotes,
        });
      }

      res.json({
        id: user._id,
        username: user.username,
        isVerified: user.isVerified,
        verificationNotes: user.verificationNotes,
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * @swagger
 * /api/admin/users/{id}/suspend:
 *   patch:
 *     summary: Suspend or unsuspend user
 *     tags: [Admin - Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [active, suspended]
 *               suspensionNote:
 *                 type: string
 *                 maxLength: 500
 *     responses:
 *       200:
 *         description: Status updated
 *       400:
 *         description: Cannot modify deleted user
 *       403:
 *         description: Cannot suspend superadmin
 *       404:
 *         description: User not found
 */
router.patch(
  '/:id/suspend',
  authMiddleware(['admin', 'superadmin']),
  validateStatus,
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const { id } = req.params;
      const { status, suspensionNote } = req.body;

      const user = await User.findById(id);
      if (!user) return res.status(404).json({ message: 'User not found' });

      if (user.role === 'superadmin' && req.user.role !== 'superadmin')
        return res.status(403).json({ message: 'Cannot suspend superadmin user' });

      if (user.status === 'deleted' && user.deletionDate) {
        const expiry = new Date(user.deletionDate.getTime() + 60 * 24 * 60 * 60 * 1000);
        if (expiry > Date.now())
          return res
            .status(400)
            .json({ message: 'User is scheduled for permanent deletion and cannot be modified' });
      }

      const changed = user.status !== status;
      user.status = status;
      user.statusMessage =
        status === 'suspended' && suspensionNote
          ? suspensionNote
          : status === 'active'
          ? 'User is active'
          : user.statusMessage;

      if (status === 'active') user.deletionDate = null;

      await user.save();

      if (changed) {
        await notifyUser(user, {
          type: 'suspend',
          isActive: status === 'active',
          note: suspensionNote,
        });
      }

      res.json({
        id: user._id,
        username: user.username,
        status: user.status,
        statusMessage: user.statusMessage,
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * @swagger
 * /api/admin/users/{id}/deactivate:
 *   patch:
 *     summary: Deactivate user account
 *     tags: [Admin - Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason:
 *                 type: string
 *                 enum: [no_longer_needed, privacy_concerns, too_many_emails, switching_platforms, other]
 *     responses:
 *       200:
 *         description: User deactivated
 *       400:
 *         description: User not active
 *       403:
 *         description: Cannot deactivate superadmin
 *       404:
 *         description: User not found
 */
router.patch(
  '/:id/deactivate',
  authMiddleware(['admin', 'superadmin']),
  validateDeactivateUser,
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const { id } = req.params;
      const { reason } = req.body;

      const user = await User.findById(id);
      if (!user) return res.status(404).json({ message: 'User not found' });

      if (user.role === 'superadmin' && req.user.role !== 'superadmin')
        return res.status(403).json({ message: 'Cannot deactivate superadmin user' });

      if (user.status !== 'active')
        return res
          .status(400)
          .json({ message: `Cannot deactivate: user status is ${user.status}` });

      user.status = 'deactivated';
      user.statusMessage = reason
        ? reason.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        : 'Deactivated by admin';

      await user.save();

      await notifyUser(user, {
        type: 'deactivate',
        isActive: false,
        note: reason
          ? reason.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
          : null,
      });

      res.json({ message: 'User account deactivated successfully' });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * @swagger
 * /api/admin/users/{id}/delete:
 *   patch:
 *     summary: Mark user for deletion (60-day grace)
 *     tags: [Admin - Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason:
 *                 type: string
 *                 enum: [no_longer_needed, privacy_concerns, too_many_emails, switching_platforms, other]
 *     responses:
 *       200:
 *         description: User marked for deletion
 *       400:
 *         description: Already marked
 *       403:
 *         description: Cannot delete superadmin
 *       404:
 *         description: User not found
 */
router.patch(
  '/:id/delete',
  authMiddleware(['admin', 'superadmin']),
  validateDeleteUser,
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const { id } = req.params;
      const { reason } = req.body;

      const user = await User.findById(id);
      if (!user) return res.status(404).json({ message: 'User not found' });

      if (user.role === 'superadmin' && req.user.role !== 'superadmin')
        return res.status(403).json({ message: 'Cannot delete superadmin user' });

      if (user.status === 'deleted')
        return res.status(400).json({ message: 'User account already marked for deletion' });

      user.status = 'deleted';
      user.statusMessage = reason
        ? reason.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        : 'Deleted by admin';
      user.deletionDate = new Date();

      await user.save();

      await notifyUser(user, {
        type: 'delete',
        isActive: false,
        note: reason
          ? reason.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
          : null,
      });

      res.json({
        message:
          'User account marked for deletion. It will be permanently removed after 60 days.',
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * @swagger
 * /api/admin/users/{id}:
 *   delete:
 *     summary: Permanently delete user (Superadmin only)
 *     tags: [Admin - Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: User deleted permanently
 *       404:
 *         description: User not found
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Only superadmin
 */
router.delete(
  '/:id',
  authMiddleware(['superadmin']),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const user = await User.findById(id);
      if (!user) return res.status(404).json({ message: 'User not found' });

      await User.deleteOne({ _id: id });

      res.json({ message: 'User deleted permanently' });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * @swagger
 * /api/admin/users/stats:
 *   get:
 *     summary: Get user analytics and growth stats
 *     tags: [Admin - Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Analytics data
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 summary:
 *                   type: object
 *                   properties:
 *                     totalUsers: { type: integer }
 *                     activeUsers: { type: integer }
 *                     suspendedUsers: { type: integer }
 *                     verifiedUsers: { type: integer }
 *                     newSignupsToday: { type: integer }
 *                     newSignupsThisWeek: { type: integer }
 *                 growthTrend:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       date: { type: string, format: date }
 *                       count: { type: integer }
 *       401:
 *         description: Unauthorized
 */
router.get(
  '/stats',
  authMiddleware(['admin', 'superadmin']),
  async (req, res, next) => {
    try {
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const startOfWeek = new Date(now - 7 * 24 * 60 * 60 * 1000);
      const startOfMonth = new Date(now - 30 * 24 * 60 * 60 * 1000);

      const [totalUsers, activeUsers, suspendedUsers, verifiedUsers, newSignupsToday, newSignupsThisWeek] =
        await Promise.all([
          User.countDocuments(),
          User.countDocuments({ status: 'active' }),
          User.countDocuments({ status: 'suspended' }),
          User.countDocuments({ isVerified: true }),
          User.countDocuments({ createdAt: { $gte: startOfToday } }),
          User.countDocuments({ createdAt: { $gte: startOfWeek } }),
        ]);

      const growthTrend = await User.aggregate([
        { $match: { createdAt: { $gte: startOfMonth } } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
              day: { $dayOfMonth: '$createdAt' },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
      ]);

      const formattedTrend = growthTrend.map((item) => {
        const { year, month, day } = item._id;
        return {
          date: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
          count: item.count,
        };
      });

      res.json({
        summary: {
          totalUsers,
          activeUsers,
          suspendedUsers,
          verifiedUsers,
          newSignupsToday,
          newSignupsThisWeek,
        },
        growthTrend: formattedTrend,
      });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;