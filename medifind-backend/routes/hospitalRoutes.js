const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const hospitalController = require('../controllers/hospitalController');
const hospitalAuthController = require('../controllers/hospitalAuthController');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const { uploadHospitalDoc, uploadHospitalMedia, uploadReviewMedia } = require('../middleware/uploadMiddleware');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    message: 'Too many registration attempts. Please try again in 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ── Public Registration Endpoint ─────────────────────────────
// Matches POST /api/hospitals/register
router.post(
  '/register',
  authLimiter,
  uploadHospitalMedia,
  hospitalAuthController.registerHospital
);

// ── Public User/Patient Discovery Endpoints ───────────────────
// Matches GET /api/hospitals
router.get('/', hospitalController.getPublicHospitals);

// Matches GET /api/hospitals/nearby
router.get('/nearby', hospitalController.getNearbyHospitals);

// Matches GET /api/hospitals/directory (includes registered & unregistered listings)
router.get('/directory', hospitalController.getDirectoryHospitals);

// Matches GET /api/hospitals/:id
router.get('/:id', hospitalController.getHospitalById);

// Matches PUT /api/hospitals/profile/staff-services (Hospital Owner)
router.put('/profile/staff-services', protect, hospitalAuthController.updateHospitalStaffAndServices);

// Matches PUT /api/hospitals/:id (Hospital Owner or Admin)
router.put('/:id', protect, uploadHospitalMedia, hospitalController.updateHospital);

// Matches DELETE /api/hospitals/:id (Admin only)
router.delete('/:id', protect, adminOnly, hospitalController.deleteHospital);

// Patient Review for Hospital
router.post('/:id/review', protect, uploadReviewMedia, hospitalController.addHospitalReview);

module.exports = router;
