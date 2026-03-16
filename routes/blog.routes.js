 const express = require('express');
const router = express.Router();
const multer = require('multer');

const authMiddleware = require('../middleware/auth');
const optionalAuth = require('../middleware/optionalAuth');
const BlogController = require('../controllers/blog.controller');

// Multer config: thumbnail + embedded images
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only images allowed'), false);
  },
});

// Public routes
router.get('/', optionalAuth(), BlogController.getPublishedBlogs);
router.get('/:slug', optionalAuth(), BlogController.getBlogBySlug);

// Admin routes
router.post(
  '/',
  authMiddleware(['admin', 'superadmin']),
  upload.fields([
    { name: 'thumbnail', maxCount: 1 },
    { name: 'embeddedImages', maxCount: 50 },
  ]),
  BlogController.createBlog
);

router.put(
  '/:id',
  authMiddleware(['admin', 'superadmin']),
  upload.fields([
    { name: 'thumbnail', maxCount: 1 },
    { name: 'embeddedImages', maxCount: 50 },
  ]),
  BlogController.updateBlog
);

router.delete('/:id', authMiddleware(['admin', 'superadmin']), BlogController.deleteBlog);

router.get('/admin/blogs', authMiddleware(['admin', 'superadmin']), BlogController.getAllBlogsAdmin);
router.get('/admin/blogs/:id', authMiddleware(['admin' , 'superadmin']), BlogController.getBlogAdminById);

module.exports = router;