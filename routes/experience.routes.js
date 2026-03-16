// routes/experience.routes.js
const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const ExperienceController = require('../controllers/experience.controller');

// Public
router.get('/', ExperienceController.getAllPublic);
router.get('/id/:id', ExperienceController.getByIdPublic);

// Admin
router.post('/', authMiddleware(['admin', 'superadmin']), ExperienceController.create);
router.put('/:id', authMiddleware(['admin', 'superadmin']), ExperienceController.update);
router.delete('/:id', authMiddleware(['admin', 'superadmin']), ExperienceController.remove);

router.get('/admin', authMiddleware(['admin', 'superadmin']), ExperienceController.getAllAdmin);
router.get('/admin/search', authMiddleware(['admin', 'superadmin']), ExperienceController.searchAdmin);
router.get(
  '/admin/:id',
  authMiddleware(['admin', 'superadmin']),
  ExperienceController.getAdminExperienceById
);

module.exports = router;