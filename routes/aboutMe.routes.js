const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const AboutMeController = require('../controllers/aboutMe.controller');
const multer = require('multer');

// Configure multer
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only images allowed'), false);
  },
});

// Public
router.get('/', AboutMeController.getPublicAboutMe);

// Admin
router.get('/admin', authMiddleware(['admin', 'superadmin']), AboutMeController.getAdminAboutMe);

router.post(
  '/',
  authMiddleware(['admin', 'superadmin']),
  upload.array('embeddedImages', 20),
  AboutMeController.updateAboutMe
);

module.exports = router;