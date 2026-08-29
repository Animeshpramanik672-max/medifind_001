const EmergencyRequest = require('../models/EmergencyRequest');
const Hospital = require('../models/Hospital');

// Haversine Distance helper (km)
const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return 999999;
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// Formatter for ETA duration
const formatEta = (minutes) => {
  if (minutes < 1) return 'Arriving now';
  if (minutes === 1) return '1 min';
  return `${minutes} mins`;
};

/**
 * POST /api/emergency/dispatch
 * Creates an emergency ambulance dispatch request to the nearest hospital
 */
const createEmergencyDispatch = async (req, res) => {
  try {
    const {
      latitude,
      longitude,
      patientName,
      patientPhone,
      patientEmail,
      emergencyType = 'general_sos',
      notes = '',
      hospitalId,
      address = '',
      city = '',
    } = req.body;

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);

    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({
        success: false,
        message: 'Valid GPS latitude and longitude coordinates are required for emergency dispatch.',
      });
    }

    // 1. Determine the assigned hospital
    let assignedHospital = null;

    if (hospitalId && hospitalId !== 'auto') {
      assignedHospital = await Hospital.findById(hospitalId);
    }

    // If no specific hospital or auto-detect requested, search for the nearest verified hospital
    if (!assignedHospital) {
      const allHospitals = await Hospital.find({ isActive: { $ne: false } }).lean();

      if (!allHospitals || allHospitals.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'No active hospitals found in the network.',
        });
      }

      // Prioritize hospitals with emergency service active
      const scoredHospitals = allHospitals.map((hosp) => {
        const hospLat = hosp.location?.coordinates?.[1] || 22.5726;
        const hospLng = hosp.location?.coordinates?.[0] || 88.3639;
        const dist = calculateDistanceKm(lat, lng, hospLat, hospLng);
        const hasEmergency = hosp.emergencyService || hosp.emergencyAvailable;
        return {
          ...hosp,
          hospLat,
          hospLng,
          dist,
          // Bias emergency facilities slightly closer in ranking
          score: hasEmergency ? dist : dist + 3,
        };
      });

      scoredHospitals.sort((a, b) => a.score - b.score);
      assignedHospital = scoredHospitals[0];
    }

    if (!assignedHospital) {
      return res.status(404).json({
        success: false,
        message: 'Unable to assign an emergency hospital near your coordinates.',
      });
    }

    const hospLat = assignedHospital.location?.coordinates?.[1] || assignedHospital.hospLat || 22.5726;
    const hospLng = assignedHospital.location?.coordinates?.[0] || assignedHospital.hospLng || 88.3639;
    const distanceKm = calculateDistanceKm(lat, lng, hospLat, hospLng);
    const etaMinutes = Math.max(3, Math.round((distanceKm / 28) * 60)); // ~28 km/h urban ambulance speed

    // Generate dedicated Ambulance Unit details
    const randomPlate = Math.floor(1000 + Math.random() * 8999);
    const randomCode = Math.floor(10 + Math.random() * 89);
    const ambulanceUnit = {
      vehicleNumber: `WB-${randomCode}-EM-${randomPlate}`,
      vehicleType: 'Advanced Life Support (ICU on Wheels)',
      driverName: 'Sunil Verma (Lead Paramedic)',
      driverPhone: '+91 98301 92841',
      paramedicLead: 'Dr. Amit Sen (Trauma Specialist)',
      currentCoordinates: [hospLng, hospLat], // Starts at hospital
      etaMinutes,
    };

    const resolvedPatientName =
      patientName || req.user?.name || 'Emergency Patient';
    const resolvedPatientPhone =
      patientPhone || req.user?.phone || '112 Emergency Contact';

    const emergencyRequest = new EmergencyRequest({
      patient: req.user?._id || null,
      patientName: resolvedPatientName,
      patientPhone: resolvedPatientPhone,
      patientEmail: patientEmail || req.user?.email || '',
      hospital: assignedHospital._id,
      hospitalName: assignedHospital.hospitalName || assignedHospital.name || 'Medical Trauma Center',
      hospitalPhone: assignedHospital.phone || assignedHospital.helplineNumber || '112',
      patientLocation: {
        type: 'Point',
        coordinates: [lng, lat],
        address: address || `GPS Location: ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        city: city || 'Your Location',
      },
      hospitalLocation: {
        type: 'Point',
        coordinates: [hospLng, hospLat],
        address: assignedHospital.address?.fullAddress || `${assignedHospital.address?.city || 'City'}, West Bengal`,
        city: assignedHospital.address?.city || '',
      },
      distanceKm: parseFloat(distanceKm.toFixed(2)),
      estimatedDuration: formatEta(etaMinutes),
      emergencyType,
      status: 'dispatched',
      ambulance: ambulanceUnit,
      notes,
    });

    await emergencyRequest.save();

    res.status(201).json({
      success: true,
      message: `🚨 Ambulance dispatched from ${assignedHospital.hospitalName || 'nearest hospital'}! En route to your location.`,
      emergencyRequest,
      hospital: {
        _id: assignedHospital._id,
        name: assignedHospital.hospitalName || assignedHospital.name,
        phone: assignedHospital.phone || '112',
        coordinates: [hospLng, hospLat],
        address: assignedHospital.address?.fullAddress || '',
      },
    });
  } catch (error) {
    console.error('[createEmergencyDispatch] Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process emergency ambulance dispatch.',
      error: error.message,
    });
  }
};

/**
 * GET /api/emergency/:id
 * Retrieve live status and current ambulance telemetry
 */
const getEmergencyStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const emergency = await EmergencyRequest.findById(id);

    if (!emergency) {
      return res.status(404).json({
        success: false,
        message: 'Emergency request not found.',
      });
    }

    res.json({
      success: true,
      emergencyRequest: emergency,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve emergency status.',
      error: error.message,
    });
  }
};

/**
 * POST /api/emergency/:id/cancel
 * Cancel an active emergency request
 */
const cancelEmergency = async (req, res) => {
  try {
    const { id } = req.params;
    const emergency = await EmergencyRequest.findById(id);

    if (!emergency) {
      return res.status(404).json({
        success: false,
        message: 'Emergency request not found.',
      });
    }

    emergency.status = 'cancelled';
    await emergency.save();

    res.json({
      success: true,
      message: 'Emergency ambulance request has been cancelled.',
      emergencyRequest: emergency,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to cancel emergency request.',
      error: error.message,
    });
  }
};

/**
 * GET /api/emergency/hospital/active
 * Get active emergency requests for a logged in hospital
 */
const getHospitalActiveEmergencies = async (req, res) => {
  try {
    const hospitalId = req.hospital?._id || req.user?._id;
    if (!hospitalId) {
      return res.status(401).json({
        success: false,
        message: 'Hospital authentication required.',
      });
    }

    const emergencies = await EmergencyRequest.find({
      hospital: hospitalId,
      status: { $in: ['requested', 'dispatched', 'en_route'] },
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      emergencies,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch hospital emergency requests.',
      error: error.message,
    });
  }
};

module.exports = {
  createEmergencyDispatch,
  getEmergencyStatus,
  cancelEmergency,
  getHospitalActiveEmergencies,
};
