


// const express = require('express');
// const { body, validationResult } = require('express-validator');
// const useragent = require('express-useragent');
// const geoip = require('geoip-lite');
// const User = require('../../models/User');
// const {Notification } = require('../../models/Notification');
// const { verifyRefreshToken, generateAccessToken, generateRefreshToken } = require('../../utils/jwt');
// const authMiddleware = require('../../middleware/auth');
// const transporter = require('../../config/nodemailer');

// const router = express.Router(); 

// /**
//  * @desc Parse user-agent for device, browser, and OS detection
//  */
// router.use(useragent.express());

// /**
//  * @desc Validation rules for user login
//  */
// const validateLogin = [
//   body('email').isEmail().withMessage('Please enter a valid email'),
//   body('password').notEmpty().withMessage('Password is required'),
// ];

// /**
//  * @swagger
//  * tags:
//  *   name: Auth
//  *   description: Authentication routes
//  */

// /**
//  * @swagger
//  * /api/auth/login:
//  *   post:
//  *     summary: Login user with email and password
//  *     tags: [Auth]
//  *     description: Authenticates a user, reactivates deleted/deactivated accounts if eligible, issues JWT access & refresh tokens, and logs login details.
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             properties:
//  *               email:
//  *                 type: string
//  *                 example: johndoe@example.com
//  *               password:
//  *                 type: string
//  *                 example: strongPassword123
//  *     responses:
//  *       200:
//  *         description: Login successful
//  *       400:
//  *         description: Validation error
//  *       401:
//  *         description: Invalid credentials or token
//  *       403:
//  *         description: Email not verified or account scheduled for deletion
//  */
// router.post('/', validateLogin, async (req, res, next) => {
//   try {
//     const errors = validationResult(req);
//     if (!errors.isEmpty()) {
//       return res.status(400).json({ errors: errors.array() });
//     }

//     const { email, password } = req.body;
//     const user = await User.findOne({ email });

//     if (!user) {
//       return res.status(401).json({ msg: 'Invalid credentials' });
//     }

//     // UPDATED: Check if local auth is enabled for this user
//     if (!user.authProviders?.local?.enabled) {
//       // Special case: Admin who needs to set password
//       if ((user.role === 'admin' || user.role === 'superadmin') && user.authProviders?.google?.enabled) {
//         return res.status(403).json({ 
//           msg: 'Admin accounts must set a password first',
//           requiresPasswordSetup: true,
//           userId: user._id
//         });
//       }
      
//       // Regular user with only Google auth
//       return res.status(401).json({ 
//         msg: 'Password login is not enabled for this account. Please use Google login.'
//       });
//     }

//     if (!(await user.comparePassword(password))) {
//       return res.status(401).json({ msg: 'Invalid credentials' });
//     }

    
//     // Admins/superadmins who set passwords are automatically verified
//     if (!user.isVerified && user.role === 'user') {
//       return res.status(403).json({ msg: 'Please verify your email' });
//     }

//     // Reactivate account if deactivated or deleted (within 60 days)
//     let isReactivated = false;
//     if (user.status === 'deactivated' || (user.status === 'deleted' && user.deletionDate)) {
//       if (user.status === 'deleted') {
//         const deletionExpiry = new Date(user.deletionDate.getTime() + 60 * 24 * 60 * 60 * 1000);
//         if (deletionExpiry < Date.now()) {
//           return res.status(403).json({ msg: 'Account scheduled for permanent deletion' });
//         }
//       }
//       user.status = 'active';
//       user.statusMessage = 'User is active';
//       user.deletionDate = null;
//       await user.save();
//       isReactivated = true;
//       console.log(`Reactivated user: ${user._id}, Status: ${user.status}`);

//       // Send reactivation email
//       const mailOptions = {
//         to: user.email,
//         from: process.env.EMAIL_FROM,
//         subject: 'Your Account Has Been Reactivated - Aawas',
//         html: `
//           <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
//             <h2 style="color: #1a4d80;">Account Reactivated</h2>
//             <p>Dear ${user.username},</p>
//             <p>We're pleased to inform you that your Aawas account has been reactivated following a successful login.</p>
//             <p>You can now access all features of your account. If you did not initiate this reactivation, please contact us immediately at <a href="mailto:${process.env.EMAIL_FROM}">${process.env.EMAIL_FROM}</a>.</p>
//             <p>Best regards,<br/>Aawas Team</p>
//           </div>
//         `,
//       };

//       try {
//         await transporter.sendMail(mailOptions);
//         console.log(`Reactivation email sent to ${user.email}`);
//       } catch (emailErr) {
//         console.error(`Failed to send reactivation email to ${user.email}:`, emailErr);
//       }
//     }

//     const accessToken = generateAccessToken(user);
//     const refreshToken = generateRefreshToken(user);

//     // Extract device, OS, and browser from user-agent
//     const { browser, os, platform, source } = req.useragent;

//     // Get client IP address
//     const clientIp = Array.isArray(req.headers['x-forwarded-for'])
//       ? req.headers['x-forwarded-for'][0]
//       : req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
//     const cleanIp = clientIp.split(',')[0].trim();

//     // Get geolocation from IP
//     const lookupIp = ['::1', '127.0.0.1', '::ffff:127.0.0.1'].includes(cleanIp)
//       ? '8.8.8.8'
//       : cleanIp;

//     const geo = geoip.lookup(lookupIp);
//     const location = geo ? `${geo.city || 'Unknown'}, ${geo.country || 'Unknown'}` : 'Unknown location';

//     // Create detailed notification message
//     const notificationMessage = `Logged in via password from ${location} using ${browser} on ${os}`;

    
// const notification = await Notification.create({
//   userId: user._id,
//   message: notificationMessage,
//   type: "login",              
//   action: "logged_in",        
//   entityType: "None",
//   details: {
//     ip: cleanIp,
//     location: geo ? { city: geo.city, country: geo.country, ll: geo.ll } : null,
//     device: { browser, os, platform, userAgent: source },
//   },
// });

//     // Calculate unread count
//     const unreadCount = await Notification.countDocuments({ userId: user._id, isRead: false });

//     // Emit notification and count (real-time)
//     if (global.io) {
//       const userId = user._id.toString();
//       global.io.to(userId).emit('notification:new', {
//         _id: notification._id,
//         type: 'login',
//         message: notificationMessage,
//         userId: user._id,
//         isRead: false,
//         timestamp: notification.timestamp,
//         details: {
//           ip: cleanIp,
//           location: geo ? { city: geo.city, country: geo.country, ll: geo.ll } : null,
//           device: { browser, os, platform, userAgent: source },
//         },
//       });
//       global.io.to(userId).emit('notification:count', unreadCount);
//     }

//     console.log('Notification sent:', notificationMessage);

//     res.status(200).json({
//       accessToken,
//       refreshToken,
//       user: { 
//         id: user._id, 
//         username: user.username, 
//         role: user.role,
//         isOnboarded: user.isOnboarded,
//         requiresPasswordSetup: user.requiresPasswordSetup()
//       },
//       isReactivated,
//     });
//   } catch (err) {
//     next(err);
//   }
// });

// /**
//  * @desc Refresh access token using valid refresh token
//  * @route POST /refresh
//  * @access Public
//  */
// router.post('/refresh', async (req, res, next) => {
//   try {
//     const { refreshToken } = req.body;
//     if (!refreshToken) {
//       return res.status(400).json({ msg: 'No refresh token provided' });
//     }

//     let decoded;
//     try {
//       decoded = verifyRefreshToken(refreshToken);
//     } catch (err) {
//       if (err.name === 'TokenExpiredError') {
//         return res.status(401).json({ msg: 'Refresh token expired' });
//       }
//       return res.status(401).json({ msg: 'Invalid refresh token' });
//     }

//     const user = await User.findById(decoded.id);
//     if (!user) {
//       return res.status(401).json({ msg: 'User not found' });
//     } 

//     // Reactivate account if deactivated or deleted (within 60 days)
//     let isReactivated = false;
//     if (user.status === 'deactivated' || (user.status === 'deleted' && user.deletionDate)) {
//       if (user.status === 'deleted') {
//         const deletionExpiry = new Date(user.deletionDate.getTime() + 60 * 24 * 60 * 60 * 1000);
//         if (deletionExpiry < Date.now()) {
//           return res.status(401).json({ msg: 'Account scheduled for permanent deletion' });
//         }
//       }
//       user.status = 'active';
//       user.statusMessage = 'User is active';
//       user.deletionDate = null;
//       await user.save();
//       isReactivated = true;
//       console.log(`Reactivated user: ${user._id}, Status: ${user.status}`);

//       // Send reactivation email
//       const mailOptions = {
//         to: user.email,
//         from: process.env.EMAIL_FROM,
//         subject: 'Your Account Has Been Reactivated - Aawas',
//         html: `
//           <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
//             <h2 style="color: #1a4d80;">Account Reactivated</h2>
//             <p>Dear ${user.username},</p>
//             <p>We're pleased to inform you that your Aawas account has been reactivated following a successful login.</p>
//             <p>You can now access all features of your account. If you did not initiate this reactivation, please contact us immediately at <a href="mailto:${process.env.EMAIL_FROM}">${process.env.EMAIL_FROM}</a>.</p>
//             <p>Best regards,<br/>Aawas Team</p>
//           </div>
//         `,
//       };

//       try {
//         await transporter.sendMail(mailOptions);
//         console.log(`Reactivation email sent to ${user.email}`);
//       } catch (emailErr) {
//         console.error(`Failed to send reactivation email to ${user.email}:`, emailErr);
//       }
//     }

//     const newAccessToken = generateAccessToken(user);
//     const newRefreshToken = generateRefreshToken(user);

//     res.status(200).json({
//       accessToken: newAccessToken,
//       refreshToken: newRefreshToken,
//       user: { 
//         id: user._id, 
//         username: user.username, 
//         role: user.role,
//         isOnboarded: user.isOnboarded,
//         requiresPasswordSetup: user.requiresPasswordSetup()
//       },
//       isReactivated,
//     });
//   } catch (err) {
//     next(err);
//   }
// });

// /** 
//  * @desc Get current authenticated user's details
//  * @route GET /me
//  * @access User/Admin/Superadmin
//  */
// router.get('/me', authMiddleware(['user', 'admin', 'superadmin']), async (req, res) => {
//   try {
//     console.log('GET /api/auth/me: Request received', { user: req.user.id });
//     const user = await User.findById(req.user.id).select('-password').lean();
//     if (!user) {
//       return res.status(404).json({ message: 'User not found' });
//     }
//     res.status(200).json({
//       _id: user._id,
//       username: user.username,
//       email: user.email,
//       role: user.role,
//       isVerified: user.isVerified,
//       status: user.status,
//       isOnboarded: user.isOnboarded,
//       authProviders: user.authProviders,
//       requiresPasswordSetup: (user.role === 'admin' || user.role === 'superadmin') && !user.authProviders?.local?.enabled,
//       passwordSetAt: user.passwordSetAt,
//     });
//   } catch (error) {
//     console.error('GET /api/auth/me: Error', error.message, error.stack);
//     res.status(500).json({ message: 'Failed to fetch user details', error: error.message });
//   }
// });

// module.exports = router;     