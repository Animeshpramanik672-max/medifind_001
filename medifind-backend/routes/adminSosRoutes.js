const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  adminGetAllSos,
  adminGetSosStatistics,
  adminGetSosById,
  adminUpdateSosStatus,
  adminAssignAmbulance,
  adminGetAmbulances,
  adminCreateAmbulance,
} = require('../controllers/sosController');

router.use(protect, authorize('admin'));

// Specific routes BEFORE /:id parameterized routes
router.get('/statistics', adminGetSosStatistics);
router.get('/ambulances', adminGetAmbulances);
router.post('/ambulances', adminCreateAmbulance);

router.get('/', adminGetAllSos);
router.get('/:id', adminGetSosById);
router.patch('/:id/status', adminUpdateSosStatus);
router.patch('/:id/assign-ambulance', adminAssignAmbulance);

module.exports = router;
