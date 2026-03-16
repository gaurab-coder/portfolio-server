 // routes/skill.routes.js
const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const SkillController = require('../controllers/skill.controller');

// Public
router.get('/', SkillController.getAllPublic);
router.get('/category/:category', SkillController.getByCategory);
router.get('/id/:id', SkillController.getByIdPublic);

// Admin
router.post('/', authMiddleware(['admin', 'superadmin']), SkillController.create);
router.put('/:id', authMiddleware(['admin', 'superadmin']), SkillController.update);
router.delete('/:id', authMiddleware(['admin', 'superadmin']), SkillController.remove);

router.get('/admin', authMiddleware(['admin', 'superadmin']), SkillController.getAllAdmin);
router.get('/admin/search', authMiddleware(['admin', 'superadmin']), SkillController.searchAdmin);
router.get(
  '/admin/:id',
  authMiddleware(['admin', 'superadmin']),
  SkillController.getAdminSkillById
);

module.exports = router;