



// routes/auth/verify-otp.js
const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../../models/User');

const router = express.Router();
/** 
 * @desc Validation rules for OTP verification
 */
const validateOtp = [
  body('email').isEmail().withMessage('Please enter a valid email'),
  body('otp')
    .isLength({ min: 6, max: 6 })
    .withMessage('OTP must be 6 digits')
    .isNumeric()
    .withMessage('OTP must contain only digits'),
];

/**
 * @swagger
 * /api/auth/verify-otp:
 *   post:
 *     summary: Verify user email with OTP
 *     tags: [Auth]
 *     description: Validates 6-digit OTP sent during registration. Marks user as verified.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - otp
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: john@example.com
 *               otp:
 *                 type: string
 *                 pattern: ^\d{6}$
 *                 example: "483920"
 *     responses:
 *       200:
 *         description: Email verified successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 msg:
 *                   type: string
 *                   example: Email verified successfully
 *       400:
 *         description: Invalid/expired OTP or already verified
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */
router.post('/', validateOtp, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, otp } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    if (user.isVerified) {
      return res.status(400).json({ msg: 'User already verified' });
    }

    if (user.otp !== otp || user.otpExpiry < Date.now()) {
      return res.status(400).json({ msg: 'Invalid or expired OTP' });
    }

    user.isVerified = true;
    user.otp = null;
    user.otpExpiry = null;
    await user.save();

    global.io.emit('user-verified', { userId: user._id, username: user.username });

    res.status(200).json({ msg: 'Email verified successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;