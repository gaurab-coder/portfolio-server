 // routes/series.routes.js
const express = require('express');
const router = express.Router();
const multer = require('multer');

const authMiddleware = require('../middleware/auth');
const optionalAuth = require('../middleware/optionalAuth');
const SeriesController = require('../controllers/series.controller');

// routes/series.routes.js
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only images allowed'), false);
  },
});



// Public routes
router.get('/', optionalAuth(), SeriesController.getPublishedSeries);
router.get('/:slug', optionalAuth(), SeriesController.getSeriesBySlug);

router.post(
  '/',
  authMiddleware(['admin', 'superadmin']),
  upload.fields([{ name: 'thumbnail', maxCount: 1 }]),
  SeriesController.createSeries
);

router.put(
  '/:id',
  authMiddleware(['admin', 'superadmin']),
  upload.fields([{ name: 'thumbnail', maxCount: 1 }]),
  SeriesController.updateSeries
);

router.delete('/:id', authMiddleware(['admin', 'superadmin']), SeriesController.deleteSeries);

router.get('/admin/series', authMiddleware(['admin', 'superadmin']), SeriesController.getAllSeriesAdmin);
router.get('/admin/series/:id', authMiddleware(['admin', 'superadmin']), SeriesController.getSeriesAdminById);

module.exports = router;