// routes/index.js 
const express = require('express');
const router = express.Router();

/** 
 * Auth
 */
router.use('/auth/register', require('./register.routes'));
router.use('/auth/login', require('./login.routes'));
router.use('/auth/guest', require('./auth/guest'));
router.use('/auth/verify-otp', require('./verifyOtp.routes'));

router.use('/auth/change-password', require('./auth/change-password'));
router.use('/auth/setup-admin-password', require('./auth/setup-admin-password'));

/**
 * User / Profile
 */
router.use('/profile', require('./profile'));
router.use('/profiles', require('./profiles.routes'));
router.use('/user', require('./user'));

/**
 * Admin
 */
router.use('/admin/promote-user', require('./admin/promote-users'));
router.use('/admin/users', require('./admin/users'));
router.use('/admin/analytics/system', require('./admin/analytics/system'));


/** 
 * Pages 
 */


router.use('/about-me', require('./aboutMe.routes'));
router.use('/series', require('./series.routes')); 
router.use('/blogs', require('./blog.routes')); 

router.use('/projects', require('./project.routes'));
router.use('/experience', require('./experience.routes'));
router.use('/skills', require('./skill.routes'));

/**
 * Communication
 */
router.use('/contact', require('./contact.routes'));
router.use('/notification', require('./notifications.routes'));
router.use('/image', require('./image'));

module.exports = router;