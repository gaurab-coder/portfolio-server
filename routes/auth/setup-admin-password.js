// routes/auth/setup-admin-password.js
const express = require('express');
const { body, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const User = require('../../models/User');
const transporter = require('../../config/nodemailer');

const router = express.Router();

/**
 * @desc Validation for admin password setup
 */
const validateAdminPasswordSetup = [
  body('token')
    .notEmpty()
    .withMessage('Setup token is required'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
];

/**
 * @swagger
 * /api/auth/setup-admin-password:
 *   post:
 *     summary: Set password for newly-promoted admin using one-time setup token
 *     tags: [Auth]
 *     description: |
 *       Public endpoint that allows newly-promoted admins (who logged in via Google)
 *       to set their first password. Uses a one-time token from Google OAuth callback.
 *       Does NOT require authentication.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *               - password
 *             properties:
 *               token:
 *                 type: string
 *                 description: One-time setup token from Google OAuth callback
 *                 example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *               password:
 *                 type: string
 *                 format: password
 *                 example: SecurePass123!
 *                 description: Must be at least 8 characters with uppercase, lowercase, and number
 *     responses:
 *       200:
 *         description: Password set successfully, returns login tokens
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 msg:
 *                   type: string
 *                   example: Password set successfully! You are now logged in.
 *                 accessToken:
 *                   type: string
 *                 refreshToken:
 *                   type: string
 *                 user:
 *                   type: object
 *       400:
 *         description: Invalid token or validation error
 *       404:
 *         description: User not found
 *       410:
 *         description: Token expired or already used
 */
router.post('/', validateAdminPasswordSetup, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { token, password } = req.body;

    // Verify the setup token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      // Verify token purpose
      if (decoded.purpose !== 'admin_password_setup') {
        return res.status(400).json({ 
          msg: 'Invalid token purpose. This token is only for admin password setup.' 
        });
      }
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(410).json({ 
          msg: 'Setup token has expired. Please login with Google again to get a new token.' 
        });
      }
      return res.status(400).json({ 
        msg: 'Invalid setup token. Please login with Google again.' 
      });
    }

    const user = await User.findById(decoded.userId);
    
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    // Verify email matches
    if (user.email !== decoded.email) {
      return res.status(400).json({ 
        msg: 'Token email does not match user account' 
      });
    }

    // Check if user is actually an admin who needs password setup
    if (!user.requiresPasswordSetup()) {
      return res.status(400).json({ 
        msg: 'Password already set or this account does not require password setup' 
      });
    }

    // Check if user is admin (should be, but double-check)
    if (!['admin', 'superadmin'].includes(user.role)) {
      return res.status(400).json({ 
        msg: 'Only admin accounts can set password using this endpoint' 
      });
    }

    // Set password and enable local auth
    user.password = password;
    

    // Ensure authProviders object exists
if (!user.authProviders) { 
  user.authProviders = {};
}

// Ensure google object exists
if (!user.authProviders.google) {
  user.authProviders.google = { enabled: false, linkedAt: null };
}

// Ensure local object exists
if (!user.authProviders.local) {
  user.authProviders.local = { enabled: false, linkedAt: null };
}

// Now safely enable local auth
user.authProviders.local.enabled = true;
user.authProviders.local.linkedAt = new Date();

    user.passwordSetAt = new Date();
    user.passwordRequiredAt = null;
    user.isVerified = true;

    await user.save();

    console.log(`Admin ${user._id} (${user.username}) set initial password via setup token`);

    // Generate proper login tokens
    const { generateAccessToken, generateRefreshToken } = require('../../utils/jwt');
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

   // Send admin password setup confirmation email
const mailOptions = {
  to: user.email,
  from: process.env.EMAIL_FROM,
  subject: 'Admin Password Setup Completed',
  html: `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #1a4d80;">Admin Account Ready</h2>

      <p>Hi ${user.username},</p>

      <p>
        Your administrator account has been successfully secured.
        The password setup process is now complete.
      </p>

      <p><strong>What this means:</strong></p>
      <ul>
        <li>Your admin password has been set</li>
        <li>Password-based authentication is enabled</li>
        <li>You now have full access to the admin dashboard</li>
      </ul>

      <p><strong>Admin login details:</strong></p>
      <ul>
        <li><strong>Email:</strong> ${user.email}</li>
        <li><strong>Authentication:</strong> Email & password</li>
      </ul>

      <p>
        For security reasons, please ensure your password remains private and
        is changed periodically.
      </p>

      <p>
        If you did not initiate this setup or notice any unusual activity,
        contact me immediately at
        <a href="mailto:${process.env.EMAIL_FROM}">
          ${process.env.EMAIL_FROM}
        </a>.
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
      console.log(`Password setup confirmation email sent to ${user.email}`);
    } catch (emailErr) {
      console.error(`Failed to send password setup email to ${user.email}:`, emailErr);
    }

    res.status(200).json({
      msg: 'Password set successfully! You are now logged in with full admin access.',
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
        authProviders: user.authProviders,
      },
    });

  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/auth/setup-admin-password/validate-token:
 *   post:
 *     summary: Validate a setup token without setting password
 *     tags: [Auth]
 *     description: Check if a setup token is valid and get user info
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *             properties:
 *               token:
 *                 type: string
 *     responses:
 *       200:
 *         description: Token is valid
 *       400:
 *         description: Invalid token
 *       410:
 *         description: Token expired 
 */
router.post('/validate-token', async (req, res, next) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({ msg: 'Token is required' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      if (decoded.purpose !== 'admin_password_setup') {
        return res.status(400).json({ 
          valid: false,
          msg: 'Invalid token purpose' 
        });
      }
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(410).json({ 
          valid: false,
          msg: 'Token has expired' 
        });
      }
      return res.status(400).json({ 
        valid: false,
        msg: 'Invalid token' 
      });
    }

    const user = await User.findById(decoded.userId);
    
    if (!user) {
      return res.status(400).json({ 
        valid: false,
        msg: 'User not found' 
      });
    }

    if (!user.requiresPasswordSetup()) {
      return res.status(400).json({ 
        valid: false,
        msg: 'Password already set' 
      });
    }

    res.status(200).json({
      valid: true,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
      expiresAt: decoded.exp ? new Date(decoded.exp * 1000) : null,
    });

  } catch (err) {
    next(err);
  }
});

module.exports = router;