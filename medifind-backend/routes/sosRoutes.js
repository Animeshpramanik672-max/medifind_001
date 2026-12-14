const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getSosServiceStatus,
  getNearbyHospitals,
  createSos,
  getMySosRequests,
  getSosById,
  cancelSos,
  updateSosLocation,
  getEmergencyContacts,
  addEmergencyContact,
  deleteEmergencyContact,
} = require('../controllers/sosController');

const sosCreateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 6,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many emergency requests in a short window. Please wait a moment or call 112/108.',
  },
});

// Public / authenticated backend capability & service status check
router.get('/service-status', getSosServiceStatus);

// Protected Patient Emergency Routes
router.get('/nearby-hospitals', protect, getNearbyHospitals);
router.get('/contacts', protect, authorize('user'), getEmergencyContacts);
router.post('/contacts', protect, authorize('user'), addEmergencyContact);
router.delete('/contacts/:contactId', protect, authorize('user'), deleteEmergencyContact);

router.get('/my-requests', protect, authorize('user'), getMySosRequests);
router.post('/', protect, authorize('user'), sosCreateLimiter, createSos);
router.get('/:id', protect, getSosById);
router.patch('/:id/cancel', protect, cancelSos);
router.patch('/:id/location', protect, authorize('user'), updateSosLocation);

module.exports = router;
