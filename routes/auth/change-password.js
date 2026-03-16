
const express = require('express');
const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs'); 
const User = require('../../models/User');
const authMiddleware = require('../../middleware/auth');
const transporter = require('../../config/nodemailer');

const router = express.Router();

// Validation rules for changing password
const validateChangePassword = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 8 })
    .withMessage('New password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('New password must contain at least one uppercase letter, one lowercase letter, and one number'),
  body('newPassword')
    .custom((value, { req }) => {
      if (value === req.body.currentPassword) {
        throw new Error('New password must be different from current password');
      }
      return true;
    }),
];

router.post(
  '/',
  authMiddleware(['admin', 'superadmin']),
  validateChangePassword,
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { currentPassword, newPassword } = req.body;
      const user = await User.findById(req.user.id);

      if (!user) {
        return res.status(404).json({ msg: 'User not found' });
      }

      // Verify current password
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        return res.status(401).json({ msg: 'Current password is incorrect' });
      }

 
      if (!user.authProviders?.local?.enabled) {
        return res.status(400).json({ msg: 'Local authentication not enabled' });
      }

   
      user.password = newPassword; 
      user.passwordSetAt = new Date();
      await user.save();

      

  // fire and forget
const mailOptions = {
  to: user.email,
  from: process.env.EMAIL_FROM,
  subject: 'Admin Password Changed – Portfolio Access',
  html: `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #1a4d80;">Admin Password Updated</h2>

      <p>Hi ${user.username},</p>

      <p>
        Your administrator account password was successfully changed on ${new Date().toLocaleString()}.
      </p>

      <p>If you initiated this change, no further action is needed.</p>

      <p><strong>If you did NOT make this change:</strong></p>
      <ul>
        <li>Reset your password immediately from the login page</li>
        <li>Contact me at <a href="mailto:${process.env.EMAIL_FROM}">${process.env.EMAIL_FROM}</a></li>
      </ul>

      <p>For added security, consider enabling two-factor authentication if available.</p>

      <p>
        Best regards,<br />
        <strong>Portfolio Admin System</strong>
      </p>
    </div>
  `,
};


      try {
        await transporter.sendMail(mailOptions);
        console.log(`Password change notification sent to ${user.email}`);
      } catch (emailErr) {
        console.error(`Failed to send password change email:`, emailErr);
      
      }

      return res.json({ msg: 'Password changed successfully' });
    } catch (err) {
      console.error('Change password error:', err);
      return res.status(500).json({ msg: 'Server error' });
    }
  }
);

module.exports = router;