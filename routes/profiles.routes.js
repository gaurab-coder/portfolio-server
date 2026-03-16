// routes/profile.js

const express = require('express');
const router = express.Router();
const multer = require('multer');
const authMiddleware = require('../middleware/auth');
const ProfileController = require('../controllers/profile.controller');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only images allowed'), false);
  },
});

// Create or update (onboarding) - POST
router.post(
  '/',
  authMiddleware(['user', 'admin', 'superadmin']),
  upload.single('profilePicture'),
  ProfileController.createOrUpdateProfile
);

// Get own profile
router.get('/', authMiddleware(['user', 'admin', 'superadmin']), ProfileController.getOwnProfile);

// Partial update - PATCH
router.patch(
  '/',
  authMiddleware(['user', 'admin', 'superadmin']),
  upload.single('profilePicture'),
  ProfileController.updateProfile
);

// Remove profile picture
router.delete('/profile-picture', authMiddleware(['user', 'admin', 'superadmin']), ProfileController.removeProfilePicture);

// Public routes
router.get('/username/:username', ProfileController.getProfileByUsername);
router.get('/:userId', ProfileController.getProfileById);

// Delete entire profile
router.delete('/', authMiddleware(['user', 'admin', 'superadmin']), ProfileController.deleteProfile);


// me 
router.get(
  '/me',
  authMiddleware(['user', 'admin', 'superadmin']),
  ProfileController.getMe
);

router.put(
  '/me',
  authMiddleware(['user', 'admin', 'superadmin']),
  ProfileController.updateMe
);

module.exports = router;