


// routes/auth/register.js
const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../../models/User');
const transporter = require('../../config/nodemailer');
const { generateOTP } = require('../../utils/otp');
const authMiddleware = require('../../middleware/auth');

const router = express.Router();

/**
 * @desc Reserved usernames that cannot be used
 */
const reservedUsernames = ['admin', 'superadmin', 'root', 'support', 'moderator'];

/**
 * @desc Validation rules for user registration
 */
const validateRegister = [
  body('username')
    .trim()
    .notEmpty()
    .withMessage('Username is required')
    .isLength({ min: 3 })
    .withMessage('Username must be at least 3 characters'),
  body('email').isEmail().withMessage('Please enter a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  body('role')
    .optional()
    .isIn(['superadmin', 'admin', 'user'])
    .withMessage('Invalid role'),
];

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication routes
 */

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new user (Direct registration - preserved for future 2FA)
 *     tags: [Auth]
 *     description: |
 *       Creates user with email/password, sends 6-digit OTP for verification. Blocks reserved usernames.
 *       NOTE: For news portal, regular users should use Google OAuth. This route is preserved for:
 *       - Future 2FA implementation
 *       - Testing purposes
 *       - Special cases where email/password registration is needed
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - username
 *               - email
 *               - password
 *             properties:
 *               username:
 *                 type: string
 *                 example: johndoe
 *               email:
 *                 type: string
 *                 format: email
 *                 example: john@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: securePass123
 *               role:
 *                 type: string 
 *                 enum: [user]
 *                 example: user
 *     responses:
 *       201:
 *         description: User registered, OTP sent
 *       400:
 *         description: Validation error, duplicate user, or reserved username
 *       500:
 *         description: Email sending failed
 */
router.post('/', validateRegister, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { username, email, password, role = 'user' } = req.body;

    // Enforce role restrictions
    if (role !== 'user') {
      return res.status(400).json({ 
        msg: 'Direct registration only allowed for regular users. Admins must be promoted by superadmin.' 
      });
    }

    if (reservedUsernames.includes(username.toLowerCase())) {
      return res.status(400).json({ msg: 'This username is not allowed' });
    }

    let user = await User.findOne({ $or: [{ email }, { username }] });
    if (user) {
      return res.status(400).json({ msg: 'User already exists' });
    }

    // UPDATED: Create user with local auth enabled
    user = new User({ 
      username, 
      email, 
      password, 
      role: 'user',
      authProviders: {
        google: {
          enabled: false,
          linkedAt: null,
        },
        local: {
          enabled: true,
          linkedAt: new Date(),
        },
      },
    });

    const otp = generateOTP();
    user.otp = otp;
    user.otpExpiry = Date.now() + 10 * 60 * 1000;
    await user.save();

 const mailOptions = {
  to: email,
  from: process.env.EMAIL_FROM,
  subject: 'Admin Email Verification – Portfolio Access',
  html: `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #1a4d80;">Verify Your Admin Email</h2>

      <p>Hi ${username},</p>

      <p>
        To complete your admin login setup, please use the following OTP:
      </p>

      <div style="background-color: #f4f4f4; padding: 15px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 5px; margin: 20px 0;">
        ${otp}
      </div>

      <p>This OTP will expire in 10 minutes.</p>

      <p>
        If you did not initiate this login, please secure your account immediately.
      </p>

      <p>
        Best regards,<br />
        <strong>Portfolio Admin System</strong>
      </p>
    </div>
  `,
};


    try {
      await transporter.sendMail(mailOptions);
      console.log(`OTP email sent to ${email}`);
    } catch (emailErr) {
      console.error(`Failed to send OTP to ${email}:`, emailErr);
      return res.status(500).json({ msg: 'Failed to send verification email' });
    }

    res.status(201).json({ 
      msg: 'Registration successful, please verify your email', 
      email,
      note: 'For regular access, we recommend using Google OAuth login instead.'
    });
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/auth/register/admin:
 *   post:
 *     summary: Register a new admin (Superadmin only) - DEPRECATED
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       DEPRECATED: Use role promotion endpoint instead.
 *       This endpoint creates admin with email/password directly.
 *       Better workflow: Create user via Google OAuth → Promote to admin → Admin sets password
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - username
 *               - email
 *               - password
 *             properties:
 *               username:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 format: password
 *     responses:
 *       201:
 *         description: Admin registered, OTP sent
 *       400:
 *         description: Validation or duplicate error
 *       401:
 *         description: Unauthorized - not superadmin
 */
router.post('/admin', authMiddleware(['superadmin']), validateRegister, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { username, email, password } = req.body;

    if (reservedUsernames.includes(username.toLowerCase())) {
      return res.status(400).json({ msg: 'This username is not allowed' });
    }

    let user = await User.findOne({ $or: [{ email }, { username }] });
    if (user) {
      return res.status(400).json({ msg: 'User already exists' });
    }

    // UPDATED: Create admin with local auth enabled
    user = new User({ 
      username, 
      email, 
      password, 
      role: 'admin',
      authProviders: {
        google: {
          enabled: false,
          linkedAt: null,
        },
        local: {
          enabled: true,
          linkedAt: new Date(),
        },
      },
      isVerified: true, // Admins created by superadmin are auto-verified
    });

    const otp = generateOTP();
    user.otp = otp;
    user.otpExpiry = Date.now() + 10 * 60 * 1000;
    await user.save();

 const mailOptions = {
  to: email,
  from: process.env.EMAIL_FROM,
  subject: 'Admin Account Created – Portfolio Access',
  html: `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #1a4d80;">Admin Account Created</h2>

      <p>Hi ${username},</p>

      <p>
        An administrator account has been created for you. To verify your email and secure your admin access, please use the OTP below:
      </p>

      <div style="background-color: #f4f4f4; padding: 15px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 5px; margin: 20px 0;">
        ${otp}
      </div>

      <p>This OTP will expire in 10 minutes.</p>

      <p><strong>Recommended admin setup workflow:</strong></p>
      <ol>
        <li>Register via Google OAuth (optional)</li>
        <li>Superadmin creates or promotes user to admin</li>
        <li>Admin sets a secure password for access</li>
      </ol>

      <p>
        If you did not expect this account creation, please contact me immediately at 
        <a href="mailto:${process.env.EMAIL_FROM}">${process.env.EMAIL_FROM}</a>.
      </p>

      <p>
        Best regards,<br />
        <strong>Portfolio Admin System</strong>
      </p>
    </div>
  `,
};


    try {
      await transporter.sendMail(mailOptions);
      console.log(`Admin OTP email sent to ${email}`);
    } catch (emailErr) {
      console.error(`Failed to send admin OTP to ${email}:`, emailErr);
      return res.status(500).json({ msg: 'Failed to send verification email' });
    }

    res.status(201).json({ 
      msg: 'Admin registration successful, please verify email', 
      email,
      note: 'Consider using role promotion workflow instead of direct admin registration.'
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;  