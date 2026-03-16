



const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');
const transporter = require('../config/nodemailer');
const { generateOTP } = require('../utils/otp');

const router = express.Router();
const reservedUsernames = ['admin', 'superadmin', 'root', 'support', 'moderator'];

/**
 * @desc Validation rules for OTP-based account deactivation or deletion
 */
const validateOtp = [
  body('username')
    .trim()
    .notEmpty()
    .withMessage('Username is required')
    .isLength({ min: 3 })
    .withMessage('Username must be at least 3 characters'),
  body('otp').isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits'),
  body('reason')
    .optional()
    .isIn(['no_longer_needed', 'privacy_concerns', 'too_many_emails', 'switching_platforms', 'other'])
    .withMessage('Invalid reason'),
];

/**
 * @desc Validation rules for username change
 */
const validateUsername = [
  body('username')
    .trim()
    .notEmpty()
    .withMessage('Username is required')
    .isLength({ min: 3 })
    .withMessage('Username must be at least 3 characters'),
];

/**
 * @desc Validation rules for status updates (admin/superadmin only)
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
 * @swagger
 * tags:
 *   name: Account Management
 *   description: User account actions - deactivation, deletion, username change, status control
 */

/**
 * @swagger
 * /api/account/deactivate/request-otp:
 *   post:
 *     summary: Request OTP to deactivate account
 *     tags: [Account Management]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: OTP sent to email
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 msg:
 *                   type: string
 *                   example: OTP sent to your email for deactivation
 *       400:
 *         description: Account not active
 *       404:
 *         description: User not found
 *       401:
 *         description: Unauthorized
 */
router.post('/deactivate/request-otp', authMiddleware(['user', 'admin', 'superadmin']), async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });
    if (user.status !== 'active') return res.status(400).json({ msg: `Cannot deactivate: user status is ${user.status}` });

    const otp = generateOTP();
    user.otp = otp;
    user.otpExpiry = Date.now() + 10 * 60 * 1000;
    await user.save();

    const mailOptions = {
      to: user.email,
      from: process.env.EMAIL_FROM,
      subject: 'Deactivate Your Account - Aawas',
      html: `...`, // email HTML omitted for brevity
    };

    await transporter.sendMail(mailOptions);
    res.status(200).json({ msg: 'OTP sent to your email for deactivation' });
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/account/deactivate:
 *   post:
 *     summary: Confirm account deactivation with OTP
 *     tags: [Account Management]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - username
 *               - otp
 *             properties:
 *               username:
 *                 type: string
 *                 minLength: 3
 *               otp:
 *                 type: string
 *                 pattern: ^\d{6}$
 *               reason:
 *                 type: string
 *                 enum: [no_longer_needed, privacy_concerns, too_many_emails, switching_platforms, other]
 *     responses:
 *       200:
 *         description: Account deactivated
 *       400:
 *         description: Invalid OTP or validation error
 *       404:
 *         description: User not found
 */
router.post('/deactivate', validateOtp, authMiddleware(['user', 'admin', 'superadmin']), async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { username, otp, reason } = req.body;
    const user = await User.findOne({ username, _id: req.user.id });
    if (!user) return res.status(404).json({ msg: 'User not found' });
    if (user.otp !== otp || user.otpExpiry < Date.now()) return res.status(400).json({ msg: 'Invalid or expired OTP' });

    user.status = 'deactivated';
    user.statusMessage = reason ? reason.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) : 'Deactivated by user';
    user.otp = null;
    user.otpExpiry = null;
    await user.save();

    res.status(200).json({ msg: 'Account deactivated successfully' });
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/account/delete/request-otp:
 *   post:
 *     summary: Request OTP to permanently delete account
 *     tags: [Account Management]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: OTP sent
 *       400:
 *         description: Already marked for deletion
 *       404:
 *         description: User not found
 */
router.post('/delete/request-otp', authMiddleware(['user', 'admin', 'superadmin']), async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });
    if (user.status === 'deleted') return res.status(400).json({ msg: 'Account already marked for deletion' });

    const otp = generateOTP();
    user.otp = otp;
    user.otpExpiry = Date.now() + 10 * 60 * 1000;
    await user.save();

    const mailOptions = {
      to: user.email,
      from: process.env.EMAIL_FROM,
      subject: 'Delete Your Account - Aawas',
      html: `...`,
    };

    await transporter.sendMail(mailOptions);
    res.status(200).json({ msg: 'OTP sent to your email for deletion' });
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/account/delete:
 *   post:
 *     summary: Confirm permanent account deletion (60-day grace)
 *     tags: [Account Management]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - username
 *               - otp
 *             properties:
 *               username:
 *                 type: string
 *               otp:
 *                 type: string
 *                 pattern: ^\d{6}$
 *               reason:
 *                 type: string
 *                 enum: [no_longer_needed, privacy_concerns, too_many_emails, switching_platforms, other]
 *     responses:
 *       200:
 *         description: Account scheduled for deletion
 *       400:
 *         description: Invalid OTP
 *       404:
 *         description: User not found
 */
router.post('/delete', validateOtp, authMiddleware(['user', 'admin', 'superadmin']), async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { username, otp, reason } = req.body;
    const user = await User.findOne({ username, _id: req.user.id });
    if (!user) return res.status(404).json({ msg: 'User not found' });
    if (user.otp !== otp || user.otpExpiry < Date.now()) return res.status(400).json({ msg: 'Invalid or expired OTP' });

    user.status = 'deleted';
    user.statusMessage = reason ? reason.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) : 'Deleted by user';
    user.deletionDate = new Date();
    user.otp = null;
    user.otpExpiry = null;
    await user.save();

    res.status(200).json({ msg: 'Account marked for deletion. It will be permanently removed after 60 days.' });
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/account/status/{userId}:
 *   patch:
 *     summary: "Admin: Update user status (active/suspended)"
 *     tags: [Account Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         example: 67a1b2c3d4e5f6789abcdef0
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
 *                 example: suspended
 *               suspensionNote:
 *                 type: string
 *                 maxLength: 500
 *                 example: Repeated violation of community guidelines
 *     responses:
 *       200:
 *         description: User status updated successfully
 *       400:
 *         description: Invalid input or user scheduled for deletion
 *       404:
 *         description: User not found
 *       403:
 *         description: Not authorized (not admin/superadmin)
 */

router.patch('/status/:userId', validateStatus, authMiddleware(['admin', 'superadmin']), async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { userId } = req.params;
    const { status, suspensionNote } = req.body;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    if (user.status === 'deleted' && user.deletionDate) {
      const deletionExpiry = new Date(user.deletionDate.getTime() + 60 * 24 * 60 * 60 * 1000);
      if (deletionExpiry < Date.now()) return res.status(400).json({ msg: 'User is scheduled for permanent deletion and cannot be modified.' });
    }

    user.status = status;
    user.statusMessage = status === 'suspended' && suspensionNote ? suspensionNote : status === 'active' ? 'User is active' : user.statusMessage;
    if (status === 'active') user.deletionDate = null;

    await user.save();
    res.status(200).json({ msg: `User status updated to ${status}` });
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/account/username:
 *   patch:
 *     summary: Change logged-in user's username
 *     tags: [Account Management]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - username
 *             properties:
 *               username:
 *                 type: string
 *                 minLength: 3
 *                 example: newusername123
 *     responses:
 *       200:
 *         description: Username changed
 *       400:
 *         description: Username taken or reserved
 *       404:
 *         description: User not found
 */
router.patch('/username', validateUsername, authMiddleware(['user', 'admin', 'superadmin']), async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { username } = req.body;
    if (reservedUsernames.includes(username.toLowerCase())) return res.status(400).json({ msg: 'This username is not allowed' });

    const existingUser = await User.findOne({ username });
    if (existingUser && existingUser._id.toString() !== req.user.id) return res.status(400).json({ msg: 'Username already taken' });

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    user.username = username;
    await user.save();
    res.status(200).json({ msg: 'Username updated successfully', username });
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/account/check-username/{username}:
 *   get:
 *     summary: Check if username is available
 *     tags: [Account Management]
 *     parameters:
 *       - in: path
 *         name: username
 *         required: true
 *         schema:
 *           type: string
 *           minLength: 3
 *     responses:
 *       200:
 *         description: Availability result
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 available:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       400:
 *         description: Invalid or reserved username
 */
router.get('/check-username/:username', async (req, res, next) => {
  try {
    const { username } = req.params;

    if (!username || username.length < 3) return res.status(400).json({ available: false, message: 'Username must be at least 3 characters' });
    if (reservedUsernames.includes(username.toLowerCase())) return res.status(400).json({ available: false, message: 'This username is not allowed' });

    const existingUser = await User.findOne({ username });
    const isAvailable = !existingUser;

    res.status(200).json({ available: isAvailable, message: isAvailable ? 'Username available' : 'Username already taken' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;