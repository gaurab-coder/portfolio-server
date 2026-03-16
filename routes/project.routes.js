// routes/project.routes.js
const express = require('express');
const router = express.Router();
const multer = require('multer');

const authMiddleware = require('../middleware/auth');
const ProjectController = require('../controllers/project.controller');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only images allowed'), false);
  },
});
 
// Public
router.get('/', ProjectController.getPublishedProjects);
router.get('/slug/:slug', ProjectController.getProjectBySlug);

// Admin only
router.post(
  '/',
  authMiddleware(['admin' , 'superadmin']),
  upload.fields([
    { name: 'thumbnail', maxCount: 1 },
    { name: 'embeddedImages', maxCount: 10 },
  ]),
  ProjectController.createProject
);

router.put(
  '/:id',
  authMiddleware(['admin' , 'superadmin']),
  upload.fields([
    { name: 'thumbnail', maxCount: 1 },
    { name: 'embeddedImages', maxCount: 10 },
  ]),
  ProjectController.updateProject
);

router.delete('/:id', authMiddleware(['admin' , 'superadmin']), ProjectController.deleteProject);

router.get('/admin', authMiddleware(['admin' , 'superadmin']), ProjectController.getAdminProjects);
router.get('/admin/search', authMiddleware(['admin' , 'superadmin']), ProjectController.searchAdminProjects);

router.get(
  '/admin/:id',
  authMiddleware(['admin', 'superadmin']),
  ProjectController.getAdminProjectById
);

module.exports = router;