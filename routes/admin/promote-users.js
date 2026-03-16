// routes/admin/promote-user.js
const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../../models/User');
const authMiddleware = require('../../middleware/auth');
const transporter = require('../../config/nodemailer');

const router = express.Router();

/** 
 * @desc Validation rules for user promotion
 */ 
const validatePromotion = [
  body('userId')
    .notEmpty()
    .withMessage('User ID is required')
    .isMongoId()
    .withMessage('Invalid user ID'),
  body('newRole')
    .isIn(['admin', 'user'])
    .withMessage('Role must be either admin or user'),
];

/**
 * @swagger
 * /api/admin/promote-user:
 *   post:
 *     summary: Promote user to admin or demote admin to user (Superadmin only)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Allows superadmin to promote a regular user to admin or demote admin to user.
 *       When promoted to admin, user is notified and must set a password before accessing admin features.
 *       When demoted from admin, password requirement is removed.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *               - newRole
 *             properties:
 *               userId:
 *                 type: string
 *                 example: 507f1f77bcf86cd799439011
 *               newRole:
 *                 type: string
 *                 enum: [admin, user]
 *                 example: admin
 *     responses:
 *       200:
 *         description: User role updated successfully
 *       400:
 *         description: Validation error or same role
 *       401:
 *         description: Unauthorized - not superadmin
 *       404:
 *         description: User not found
 */
router.post('/', authMiddleware(['superadmin']), validatePromotion, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { userId, newRole } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    // Prevent promoting/demoting superadmin
    if (user.role === 'superadmin') {
      return res.status(400).json({ msg: 'Cannot modify superadmin role' });
    }

    // Check if role is already the same
    if (user.role === newRole) {
      return res.status(400).json({ msg: `User is already ${newRole}` });
    }

    const oldRole = user.role;
    user.role = newRole;

    // IMPORTANT: When promoting to admin, mark that password is required
    if (newRole === 'admin') {
      user.passwordRequiredAt = new Date();
      
      // If user doesn't have password yet, they must set one
      if (!user.authProviders?.local?.enabled) {
        console.log(`User ${user._id} promoted to admin - password setup required`);
      }
    }

    // When demoting from admin to user, clear password requirements
    if (newRole === 'user' && oldRole === 'admin') {
      user.passwordRequiredAt = null;
    }

    await user.save();

    console.log(`User ${user._id} (${user.username}) role changed: ${oldRole} → ${newRole}`);

    // Send notification email
    const mailOptions = {
      to: user.email,
      from: process.env.EMAIL_FROM,
      subject: newRole === 'admin' 
        ? 'Congratulations! You\'ve Been Promoted to Admin - Aawas'
        : 'Your Admin Role Has Been Removed - Aawas',
      html: newRole === 'admin' 
        ? `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #1a4d80;">Congratulations! You're Now an Admin</h2>
            <p>Dear ${user.username},</p>
            <p>Your account has been promoted to <strong>Admin</strong> by a superadmin.</p>
            ${!user.authProviders?.local?.enabled ? `
            <div style="background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #856404;">Action Required: Set Password</h3>
              <p style="margin-bottom: 0;">Before you can access admin features, you must set a password for enhanced security:</p>
              <ol>
                <li>Log in with Google OAuth</li>
                <li>Complete the password setup process</li>
                <li>After password is set, you can use both Google and password login</li>
              </ol>
            </div>
            ` : `
            <p>You can now access admin features using your existing credentials.</p>
            `}
            <p><strong>With admin access, you can:</strong></p>
            <ul>
              <li>Manage content and articles</li>
              <li>Moderate user activities</li>
              <li>Access analytics and reports</li>
              <li>Manage user roles (except superadmin)</li>
            </ul>
            <p>If you have any questions, please contact us at <a href="mailto:${process.env.EMAIL_FROM}">${process.env.EMAIL_FROM}</a>.</p>
            <p>Best regards,<br/>Aawas Team</p>
          </div>
        `
        : `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #1a4d80;">Admin Role Removed</h2>
            <p>Dear ${user.username},</p>
            <p>Your admin privileges have been removed by a superadmin. Your account has been changed to a regular user account.</p>
            <p>You can still access all regular user features. If you believe this was done in error, please contact us at <a href="mailto:${process.env.EMAIL_FROM}">${process.env.EMAIL_FROM}</a>.</p>
            <p>Best regards,<br/>Aawas Team</p>
          </div>
        `,
    };

    try {
      await transporter.sendMail(mailOptions);
      console.log(`Role change notification email sent to ${user.email}`);
    } catch (emailErr) {
      console.error(`Failed to send role change email to ${user.email}:`, emailErr);
    }

    res.status(200).json({
      msg: `User ${newRole === 'admin' ? 'promoted to' : 'demoted from'} admin successfully`,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        requiresPasswordSetup: user.requiresPasswordSetup(),
        passwordRequiredAt: user.passwordRequiredAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/admin/promote-user/check-password-status/{userId}:
 *   get:
 *     summary: Check if user requires password setup
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Password setup status
 *       404:
 *         description: User not found
 */
router.get('/check-password-status/:userId', authMiddleware(['superadmin', 'admin']), async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    res.status(200).json({
      userId: user._id,
      username: user.username,
      role: user.role,
      requiresPasswordSetup: user.requiresPasswordSetup(),
      passwordSetAt: user.passwordSetAt,
      passwordRequiredAt: user.passwordRequiredAt,
      authProviders: user.authProviders,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;