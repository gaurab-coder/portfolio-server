// services/register.service.js

const User = require('../models/User');
const transporter = require('../config/nodemailer');
const { generateOTP } = require('../utils/otp');

const sendVerificationEmail = async (user, isAdmin = false) => {
  const otp = generateOTP();
  user.otp = otp;
  user.otpExpiry = Date.now() + 10 * 60 * 1000; 
  await user.save();

  const subject = isAdmin
    ? 'Admin Account Created – Portfolio Access'
    : 'Admin Email Verification – Portfolio Access';

  const title = isAdmin ? 'Admin Account Created' : 'Verify Your Admin Email';

  const greeting = `Hi ${user.username},`;

  const bodyText = isAdmin
    ? 'An administrator account has been created for you. To verify your email and secure your admin access, please use the OTP below:'
    : 'To complete your admin login setup, please use the following OTP:';

  const extraNote = isAdmin
    ? `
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
    `
    : `
      <p>
        If you did not initiate this login, please secure your account immediately.
      </p>
    `;

  const mailOptions = {
    to: user.email,
    from: process.env.EMAIL_FROM,
    subject,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #1a4d80;">${title}</h2>

        <p>${greeting}</p>

        <p>${bodyText}</p>

        <div style="background-color: #f4f4f4; padding: 15px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 5px; margin: 20px 0;">
          ${otp}
        </div>

        <p>This OTP will expire in 10 minutes.</p>

        ${extraNote}

        <p>
          Best regards,<br />
          <strong>Portfolio Admin System</strong>
        </p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`OTP email sent to ${user.email} (${isAdmin ? 'admin' : 'user'})`);
  } catch (emailErr) {
    console.error(`Failed to send OTP email to ${user.email}:`, emailErr);
    throw new Error('Failed to send verification email');
  }
};

exports.registerUser = async ({ username, email, password, role = 'user' }) => {
  let user = await User.findOne({ $or: [{ email }, { username }] });
  if (user) {
    const err = new Error('User already exists');
    err.statusCode = 400;
    throw err;
  }

  user = new User({
    username,
    email,
    password,
    role: 'user', // Enforced in route already, but safe here too
    authProviders: {
      google: { enabled: false, linkedAt: null },
      local: { enabled: true, linkedAt: new Date() },
    },
  });

  await user.save();
  await sendVerificationEmail(user, false);

  return {
    msg: 'Registration successful, please verify your email',
    email,
    note: 'For regular access, we recommend using Google OAuth login instead.',
  };
};

exports.registerAdmin = async ({ username, email, password }) => {
  let user = await User.findOne({ $or: [{ email }, { username }] });
  if (user) {
    const err = new Error('User already exists');
    err.statusCode = 400;
    throw err;
  }

  user = new User({
    username,
    email,
    password,
    role: 'admin',
    isVerified: true, // Auto-verified when created by superadmin
    authProviders: {
      google: { enabled: false, linkedAt: null },
      local: { enabled: true, linkedAt: new Date() },
    },
  });

  await user.save();
  await sendVerificationEmail(user, true);

  return {
    msg: 'Admin registration successful, please verify email',
    email,
    note: 'Consider using role promotion workflow instead of direct admin registration.',
  };
};