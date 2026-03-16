const express = require('express');
const { body, validationResult } = require('express-validator');
const useragent = require('express-useragent');

const router = express.Router();
router.use(useragent.express());

const authMiddleware = require('../middleware/auth');
const ContactController = require('../controllers/contact.controller');

// Validation middleware
const validateContactForm = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('subject').trim().notEmpty().withMessage('Subject is required'),
  body('message').trim().notEmpty().withMessage('Message is required'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  },
];

// Public route
router.post('/', validateContactForm, ContactController.submitContact);

// Admin routes
router.get('/admin', authMiddleware(['admin', 'superadmin']), ContactController.getAdminContacts);

router.get('/admin/:id', authMiddleware(['admin', 'superadmin']), ContactController.getAdminContactById);

router.patch('/admin/:id/read', authMiddleware(['admin', 'superadmin']), ContactController.markAsRead);

router.delete('/admin/:id', authMiddleware(['admin', 'superadmin']), ContactController.deleteContact);

module.exports = router;