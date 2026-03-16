// routes/verifyOtp.routes.js

const express = require('express');
const { body, validationResult } = require('express-validator');
const VerifyOtpController = require('../controllers/verifyOtp.controller');

const router = express.Router();

/**
 * @desc Validation rules for OTP verification
 */
const validateOtp = [
  body('email').isEmail().withMessage('Please enter a valid email'),
  body('otp')
    .isLength({ min: 6, max: 6 })
    .withMessage('OTP must be exactly 6 digits')
    .isNumeric()
    .withMessage('OTP must contain only digits'),
];

/**
 * @swagger
 * /api/auth/verify-otp:
 *   post:
 *     summary: Verify user email with OTP
 *     tags: [Auth]
 *     description: Validates the 6-digit OTP sent during registration and marks the user as verified.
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
 *               otp:
 *                 type: string
 *                 example: "483920"
 *     responses:
 *       200:
 *         description: Email verified successfully
 *       400:
 *         description: Invalid/expired OTP, already verified, or validation error
 *       404:
 *         description: User not found
 */
router.post(
  '/',
  validateOtp,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  },
  VerifyOtpController.verifyOtp
);

module.exports = router;