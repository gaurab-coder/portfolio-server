


const express = require('express');
const authMiddleware = require('../../middleware/auth');
const User = require('../../models/User');

const router = express.Router();

/** 
 * @swagger
 * tags:
 *   name: Me
 *   description: Authenticated user's own profile management
 */

/**
 * @swagger
 * /api/me:
 *   get:
 *     summary: Get current user's profile
 *     tags: [Me]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile data (excluding password & OTP fields)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserPublic'
 *       404: 
 *         description: User not found
 *       401:
 *         description: Unauthorized
 */
router.get('/', authMiddleware(['superadmin', 'admin', 'user']), async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('-password -otp -otpExpiry');
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }
    res.status(200).json(user);
  } catch (err) {
    next(err);
  }
});
 
/**
 * @swagger
 * /api/me:
 *   put:
 *     summary: Update current user's profile
 *     tags: [Me]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               username:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 msg:
 *                   type: string
 *                   example: Profile updated successfully
 *       404:
 *         description: User not found
 *       401:
 *         description: Unauthorized
 */
router.put('/', authMiddleware(['superadmin', 'admin', 'user']), async (req, res, next) => {
  try {
    const { username, email } = req.body;
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    if (username) user.username = username;
    if (email) user.email = email;

    await user.save();
    res.status(200).json({ msg: 'Profile updated successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;