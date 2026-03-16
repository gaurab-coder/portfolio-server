// services/login.service.js

const User = require('../models/User');
const {Notification} = require('../models/Notification');
const transporter = require('../config/nodemailer');
const { generateAccessToken, generateRefreshToken } = require('../utils/jwt');
const geoip = require('geoip-lite');

const sendReactivationEmail = async (user) => {
const mailOptions = {
  to: user.email,
  from: process.env.EMAIL_FROM,
  subject: 'Admin Login Detected – Portfolio Access',
  html: `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #1a4d80;">Admin Login Notification</h2>

      <p>Hi ${user.username},</p>

      <p>
        This is a confirmation that an administrator has successfully logged in to your portfolio dashboard.
      </p>

      <p>
        If this login was initiated by you, no further action is required.
        If you do not recognize this activity, please review your account security immediately.
      </p>

      <p>
        For assistance, contact:
        <a href="mailto:${process.env.EMAIL_FROM}">
          ${process.env.EMAIL_FROM}
        </a>
      </p>

      <p>
        Best regards,<br />
        <strong>Portfolio System</strong>
      </p>
    </div>
  `,
};


  try {
    await transporter.sendMail(mailOptions);
    console.log(`Reactivation email sent to ${user.email}`);
  } catch (emailErr) {
    console.error(`Failed to send reactivation email to ${user.email}:`, emailErr);
  }
};

const reactivateAccountIfNeeded = async (user) => {
  let isReactivated = false;

  if (user.status === 'deactivated' || (user.status === 'deleted' && user.deletionDate)) {
    if (user.status === 'deleted') {
      const deletionExpiry = new Date(user.deletionDate.getTime() + 60 * 24 * 60 * 60 * 1000);
      if (deletionExpiry < Date.now()) {
        throw new Error('Account scheduled for permanent deletion');
      }
    }

    user.status = 'active';
    user.statusMessage = 'User is active';
    user.deletionDate = null;
    await user.save();
    isReactivated = true;
    console.log(`Reactivated user: ${user._id}, Status: ${user.status}`);

    await sendReactivationEmail(user);
  }

  return isReactivated;
};

const createLoginNotification = async (user, req) => {
  const { browser, os, platform, source } = req.useragent;

  const clientIp = Array.isArray(req.headers['x-forwarded-for'])
    ? req.headers['x-forwarded-for'][0]
    : req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
  const cleanIp = clientIp.split(',')[0].trim();

  const lookupIp = ['::1', '127.0.0.1', '::ffff:127.0.0.1'].includes(cleanIp)
    ? '8.8.8.8'
    : cleanIp;

  const geo = geoip.lookup(lookupIp);
  const location = geo ? `${geo.city || 'Unknown'}, ${geo.country || 'Unknown'}` : 'Unknown location';

  const notificationMessage = `Admin logged in from ${location} using ${browser} on ${os}`;

  // Create notification
  const notification = await Notification.create({
    userId: user._id,
    adminId: user._id, 
    message: notificationMessage,
    type: 'admin',           
    action: 'logged_in',     
    entityType: 'Admin',     
    isAdminNotification: true, 
    priority: 'medium',        
  });

  // Count unread notifications for this admin
  const unreadCount = await Notification.countDocuments({
    userId: user._id,
    isRead: false,
  });

  // Emit real-time via socket.io if available
  if (global.io) {
    const userId = user._id.toString();
    global.io.to(userId).emit('notification:new', {
      _id: notification._id,
      type: 'admin',
      message: notificationMessage,
      userId: user._id,
      isRead: false,
      timestamp: notification.createdAt,
    });
    global.io.to(userId).emit('notification:count', unreadCount);
  }

  console.log('Admin login notification sent:', notificationMessage);
};


exports.loginUser = async (email, password, req) => {
  const user = await User.findOne({ email });
  if (!user) {
    throw new Error('Invalid credentials');
  }

  // Check if local auth is enabled
  if (!user.authProviders?.local?.enabled) {
    if ((user.role === 'admin' || user.role === 'superadmin') && user.authProviders?.google?.enabled) {
      const err = new Error('Admin accounts must set a password first');
      err.requiresPasswordSetup = true;
      err.userId = user._id;
      err.statusCode = 403;
      throw err;
    }
    throw new Error('Password login is not enabled for this account. Please use Google login.');
  }

  if (!(await user.comparePassword(password))) {
    throw new Error('Invalid credentials');
  }

  // Regular users must be verified
  if (!user.isVerified && user.role === 'user') {
    const err = new Error('Please verify your email');
    err.statusCode = 403;
    throw err;
  }

  const isReactivated = await reactivateAccountIfNeeded(user);

  // Create notification for login
  await createLoginNotification(user, req);

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  return {
    accessToken,
    refreshToken,
    user: {
      id: user._id,
      username: user.username,
      role: user.role,
      isOnboarded: user.isOnboarded,
      requiresPasswordSetup: user.requiresPasswordSetup(),
    },
    isReactivated,
  };
};

exports.refreshTokens = async (user) => {
  const isReactivated = await reactivateAccountIfNeeded(user);

  const newAccessToken = generateAccessToken(user);
  const newRefreshToken = generateRefreshToken(user);

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
    user: {
      id: user._id,
      username: user.username,
      role: user.role,
      isOnboarded: user.isOnboarded,
      requiresPasswordSetup: user.requiresPasswordSetup(),
    },
    isReactivated,
  };
};

exports.getCurrentUser = async (userId) => {
  const user = await User.findById(userId).select('-password').lean();
  if (!user) {
    throw new Error('User not found');
  }

  return {
    _id: user._id,
    username: user.username,
    email: user.email,
    role: user.role,
    isVerified: user.isVerified,
    status: user.status,
    isOnboarded: user.isOnboarded,
    authProviders: user.authProviders,
    requiresPasswordSetup: (user.role === 'admin' || user.role === 'superadmin') && !user.authProviders?.local?.enabled,
    passwordSetAt: user.passwordSetAt,
  };
};