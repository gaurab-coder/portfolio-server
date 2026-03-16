 // routes/register.routes.js

const express = require('express');
const { body, validationResult } = require('express-validator');
const authMiddleware = require('../middleware/auth');
const RegisterController = require('../controllers/register.controller');

const router = express.Router();

/**
 * @desc Reserved usernames that cannot be used
 */
const reservedUsernames = ['admin', 'superadmin', 'root', 'support', 'moderator'];

/**
 * @desc Validation rules shared for both regular and admin registration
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
];

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new regular user
 *     tags: [Auth]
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
 *               username: { type: string }
 *               email: { type: string, format: email }
 *               password: { type: string, format: password }
 *     responses:
 *       201: { description: User registered, OTP sent }
 *       400: { description: Validation error or duplicate user }
 */
router.post(
  '/',
  validateRegister,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Block non-user roles on public registration
    if (req.body.role && req.body.role !== 'user') {
      return res.status(400).json({
        msg: 'Direct registration only allowed for regular users. Admins must be promoted by superadmin.',
      });
    }

    // Block reserved usernames
    if (reservedUsernames.includes(req.body.username?.toLowerCase())) {
      return res.status(400).json({ msg: 'This username is not allowed' });
    }

    next();
  },
  RegisterController.register
);

/**
 * @swagger
 * /api/auth/register/admin:
 *   post:
 *     summary: Register a new admin (Superadmin only) - DEPRECATED
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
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
 *               username: { type: string }
 *               email: { type: string, format: email }
 *               password: { type: string, format: password }
 *     responses:
 *       201: { description: Admin registered, OTP sent }
 *       401: { description: Unauthorized }
 */
router.post(
  '/admin',
  authMiddleware(['superadmin']),
  validateRegister,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    if (reservedUsernames.includes(req.body.username?.toLowerCase())) {
      return res.status(400).json({ msg: 'This username is not allowed' });
    }

    next();
  },
  RegisterController.registerAdmin
);

module.exports = router;