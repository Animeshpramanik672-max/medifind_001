const mongoose = require('mongoose');
const SOSRequest = require('../models/SOSRequest');
const Ambulance = require('../models/Ambulance');
const EmergencyContact = require('../models/EmergencyContact');
const EmergencyStatusHistory = require('../models/EmergencyStatusHistory');
const { SOS_STATUS_ENUM } = require('../models/EmergencyStatusHistory');
const {
  EMERGENCY_CATEGORIES,
  STATUS_META,
  ACTIVE_SOS_STATUSES,
  findNearbyRealHospitals,
  createSosRequestRecord,
  updateSosStatusRecord,
  assignAmbulanceRecord,
} = require('../services/sosCoreService');
const { getIntegrationCapabilities } = require('../services/sosNotificationService');
const { socketEmitter, getSocketStatus } = require('../socket/socketServer');

/**
 * GET /api/sos/service-status
 * Returns real backend availability, Socket.IO readiness, and integrated external provider status.
 */
exports.getSosServiceStatus = async (req, res, next) => {
  try {
    const dbConnected = mongoose.connection.readyState === 1;
    const socketStatus = getSocketStatus();
    const integrations = getIntegrationCapabilities();

    res.status(200).json({
      success: true,
      data: {
        backendOnline: dbConnected,
        databaseConnected: dbConnected,
        realTimeSocket: socketStatus,
        integrations,
        categories: Object.values(EMERGENCY_CATEGORIES),
        statuses: STATUS_META,
        helplines: {
          nationalEmergency: '112',
          medicalAmbulance: '108',
          womenHelpline: '1091',
        },
        checkedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/sos/nearby-hospitals
 * Query nearby real hospitals using MongoDB 2dsphere $geoNear.
 */
exports.getNearbyHospitals = async (req, res, next) => {
  try {
    const lat = Number(req.query.lat ?? req.query.latitude);
    const lng = Number(req.query.lng ?? req.query.longitude);
    const radiusKm = Math.min(Math.max(Number(req.query.radiusKm) || 25, 1), 150);
    const limit = Math.min(Math.max(Number(req.query.limit) || 15, 1), 50);
    const verifiedOnly = req.query.verifiedOnly === 'true';

    if (
      Number.isNaN(lat) ||
      Number.isNaN(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return res.status(400).json({
        success: false,
        message: 'Valid numeric lat and lng query parameters are required.',
      });
    }

    const hospitals = await findNearbyRealHospitals({
      lat,
      lng,
      radiusKm,
      limit,
      verifiedOnly,
    });

    res.status(200).json({
      success: true,
      count: hospitals.length,
      searchCenter: { lat, lng, radiusKm },
      data: hospitals,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/sos
 * Create an authenticated emergency SOS request.
 */
exports.createSos = async (req, res, next) => {
  try {
    const result = await createSosRequestRecord({
      user: req.user,
      payload: req.body,
      socketEmitter,
    });

    res.status(201).json({
      success: true,
      message:
        'Emergency SOS request recorded and MediFind Admin Command Center notified.',
      data: {
        sosRequest: result.sosRequest,
        nearbyHospitals: result.nearbyHospitals,
        activeAdminsOnline: result.activeAdminsOnline,
        integrations: getIntegrationCapabilities(),
      },
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
        ...(err.existingEmergencyId
          ? {
              existingEmergencyId: err.existingEmergencyId,
              existingSosId: err.existingSosId,
            }
          : {}),
      });
    }
    next(err);
  }
};

/**
 * GET /api/sos/my-requests
 * Fetch the logged-in patient's emergency request history + active SOS.
 */
exports.getMySosRequests = async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 100);
    const requests = await SOSRequest.find({ patientId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const activeRequest =
      requests.find((r) => ACTIVE_SOS_STATUSES.includes(r.status)) || null;

    res.status(200).json({
      success: true,
      count: requests.length,
      activeRequest,
      data: requests,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/sos/:id
 * Fetch a single SOS request with audit trail & nearby hospitals.
 * Accessible by owning patient or Admin.
 */
exports.getSosById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { $or: [{ _id: id }, { emergencyId: id }] }
      : { emergencyId: id };

    const sosRequest = await SOSRequest.findOne(query)
      .populate('notificationHistory')
      .lean();

    if (!sosRequest) {
      return res.status(404).json({
        success: false,
        message: 'Emergency SOS request not found.',
      });
    }

    const isOwner = String(sosRequest.patientId) === String(req.user._id);
    const isAdmin = req.role === 'admin' || req.user?.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view this emergency request.',
      });
    }

    const auditHistory = await EmergencyStatusHistory.find({
      sosRequestId: sosRequest._id,
    })
      .sort({ timestamp: 1 })
      .lean();

    // Refresh live nearby hospitals if coordinates exist
    let nearbyHospitals = sosRequest.nearbyHospitalsSnapshot || [];
    if (
      Array.isArray(sosRequest.location?.coordinates) &&
      sosRequest.location.coordinates.length === 2
    ) {
      const [lng, lat] = sosRequest.location.coordinates;
      const freshHospitals = await findNearbyRealHospitals({
        lat,
        lng,
        radiusKm: 25,
        limit: 10,
      });
      if (freshHospitals.length > 0) {
        nearbyHospitals = freshHospitals;
      }
    }

    res.status(200).json({
      success: true,
      data: {
        sosRequest,
        auditHistory,
        nearbyHospitals,
        integrations: getIntegrationCapabilities(),
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/sos/:id/cancel
 * Patient cancels their own active emergency SOS request.
 */
exports.cancelSos = async (req, res, next) => {
  try {
    const { id } = req.params;
    const sos = mongoose.Types.ObjectId.isValid(id)
      ? await SOSRequest.findById(id)
      : await SOSRequest.findOne({ emergencyId: id });

    if (!sos) {
      return res.status(404).json({
        success: false,
        message: 'Emergency SOS request not found.',
      });
    }

    if (String(sos.patientId) !== String(req.user._id) && req.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to cancel this emergency request.',
      });
    }

    const reason = String(req.body?.reason || '').trim() || 'Cancelled by patient';
    const updated = await updateSosStatusRecord({
      sosId: sos._id,
      nextStatus: 'cancelled',
      note: reason,
      actorRole: req.role === 'admin' ? 'admin' : 'patient',
      actorId: req.user._id,
      actorName: req.user.name || 'Patient',
      socketEmitter,
    });

    res.status(200).json({
      success: true,
      message: 'Emergency SOS request has been cancelled.',
      data: updated,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    next(err);
  }
};

/**
 * PATCH /api/sos/:id/location
 * Update live GPS coordinates on an active SOS request.
 */
exports.updateSosLocation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const lat = Number(req.body.latitude);
    const lng = Number(req.body.longitude);
    const { accuracy, address, city, manuallyAdjusted } = req.body;

    if (
      Number.isNaN(lat) ||
      Number.isNaN(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return res.status(400).json({
        success: false,
        message: 'Valid numeric latitude and longitude are required.',
      });
    }

    const sos = mongoose.Types.ObjectId.isValid(id)
      ? await SOSRequest.findById(id)
      : await SOSRequest.findOne({ emergencyId: id });

    if (!sos) {
      return res.status(404).json({ success: false, message: 'Emergency request not found.' });
    }

    if (String(sos.patientId) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Unauthorized location update.' });
    }

    if (!ACTIVE_SOS_STATUSES.includes(sos.status)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot update location on a closed emergency request.',
      });
    }

    sos.location.coordinates = [lng, lat];
    sos.location.googleMapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;
    if (accuracy != null && !Number.isNaN(Number(accuracy))) {
      sos.location.accuracy = Math.round(Number(accuracy));
    }
    if (address) {
      sos.location.address = String(address).trim();
    }
    if (city !== undefined) {
      sos.location.city = String(city).trim();
    }
    if (manuallyAdjusted !== undefined) {
      sos.location.manuallyAdjusted = Boolean(manuallyAdjusted);
      if (manuallyAdjusted) sos.location.source = 'manual_pin';
    }

    await sos.save();

    const payload = {
      sosId: sos._id,
      emergencyId: sos.emergencyId,
      location: sos.location,
    };
    socketEmitter.emitToAdmins('sos:location-updated', payload);
    socketEmitter.emitToPatient(sos.patientId, sos._id, 'sos:location-updated', payload);

    res.status(200).json({
      success: true,
      message: 'Emergency location updated.',
      data: sos.location,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/sos/contacts
 * List saved emergency contacts for the logged-in patient.
 */
exports.getEmergencyContacts = async (req, res, next) => {
  try {
    const contacts = await EmergencyContact.find({ userId: req.user._id })
      .sort({ isPrimary: -1, createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      count: contacts.length,
      data: contacts,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/sos/contacts
 * Add a patient emergency contact.
 */
exports.addEmergencyContact = async (req, res, next) => {
  try {
    const { name, phone, relationship, email, isPrimary } = req.body;
    if (!name || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Contact name and phone number are required.',
      });
    }

    if (isPrimary) {
      await EmergencyContact.updateMany({ userId: req.user._id }, { isPrimary: false });
    }

    const contact = await EmergencyContact.create({
      userId: req.user._id,
      name: String(name).trim(),
      phone: String(phone).trim(),
      relationship: relationship || 'Family',
      email: email ? String(email).trim() : '',
      isPrimary: Boolean(isPrimary),
    });

    res.status(201).json({
      success: true,
      message: 'Emergency contact saved.',
      data: contact,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/sos/contacts/:contactId
 */
exports.deleteEmergencyContact = async (req, res, next) => {
  try {
    const deleted = await EmergencyContact.findOneAndDelete({
      _id: req.params.contactId,
      userId: req.user._id,
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Emergency contact not found.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Emergency contact removed.',
    });
  } catch (err) {
    next(err);
  }
};

// ═══════════════════════════════════════════════════════════════
// ADMIN EMERGENCY MANAGEMENT CONTROLLERS
// ═══════════════════════════════════════════════════════════════

/**
 * GET /api/admin/sos
 * List all SOS requests with filtering and search.
 */
exports.adminGetAllSos = async (req, res, next) => {
  try {
    const {
      status,
      emergencyType,
      search,
      includeTestMode,
      activeOnly,
      page = 1,
      limit = 50,
    } = req.query;

    const filter = {};
    if (includeTestMode !== 'true') {
      filter.isTestMode = { $ne: true };
    }
    if (activeOnly === 'true') {
      filter.status = { $in: ACTIVE_SOS_STATUSES };
    } else if (status && status !== 'all') {
      filter.status = status;
    }
    if (emergencyType && emergencyType !== 'all') {
      filter.emergencyType = emergencyType;
    }
    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { emergencyId: regex },
        { 'patientDetails.name': regex },
        { 'patientDetails.phone': regex },
        { callbackNumber: regex },
        { 'location.address': regex },
      ];
    }

    const pageNum = Math.max(Number(page) || 1, 1);
    const limitNum = Math.min(Math.max(Number(limit) || 50, 1), 200);

    const [requests, total] = await Promise.all([
      SOSRequest.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      SOSRequest.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      data: requests,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/sos/statistics
 * Real MongoDB statistics for the Admin Emergency Command Center.
 */
exports.adminGetSosStatistics = async (req, res, next) => {
  try {
    const includeTestMode = req.query.includeTestMode === 'true';
    const match = includeTestMode ? {} : { isTestMode: { $ne: true } };

    const statusCountsAgg = await SOSRequest.aggregate([
      { $match: match },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const categoryCountsAgg = await SOSRequest.aggregate([
      { $match: match },
      { $group: { _id: '$emergencyType', count: { $sum: 1 } } },
    ]);

    const counts = {};
    statusCountsAgg.forEach((item) => {
      counts[item._id] = item.count;
    });

    const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
    const pending = (counts.submitted || 0) + (counts.admin_notified || 0);
    const acknowledged = (counts.acknowledged || 0) + (counts.hospital_contacted || 0);
    const ambulancesAssigned =
      (counts.ambulance_assigned || 0) +
      (counts.ambulance_dispatched || 0) +
      (counts.approaching || 0) +
      (counts.patient_reached || 0);
    const resolved = counts.resolved || 0;
    const cancelled = counts.cancelled || 0;
    const activeTotal = pending + acknowledged + ambulancesAssigned;

    const registeredAmbulances = await Ambulance.countDocuments({ isActive: true });
    const availableAmbulances = await Ambulance.countDocuments({
      isActive: true,
      status: 'available',
    });

    res.status(200).json({
      success: true,
      data: {
        total,
        activeTotal,
        pending,
        acknowledged,
        ambulancesAssigned,
        resolved,
        cancelled,
        byStatus: counts,
        byCategory: categoryCountsAgg.reduce((acc, c) => {
          acc[c._id] = c.count;
          return acc;
        }, {}),
        fleet: {
          registeredAmbulances,
          availableAmbulances,
        },
        integrations: getIntegrationCapabilities(),
        socketStatus: getSocketStatus(),
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/sos/:id
 * Detailed SOS record for Admin drawer (audit trail, notifications, nearby hospitals).
 */
exports.adminGetSosById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { $or: [{ _id: id }, { emergencyId: id }] }
      : { emergencyId: id };

    const sosRequest = await SOSRequest.findOne(query)
      .populate('notificationHistory')
      .lean();

    if (!sosRequest) {
      return res.status(404).json({
        success: false,
        message: 'Emergency SOS request not found.',
      });
    }

    const auditHistory = await EmergencyStatusHistory.find({
      sosRequestId: sosRequest._id,
    })
      .sort({ timestamp: 1 })
      .lean();

    let nearbyHospitals = sosRequest.nearbyHospitalsSnapshot || [];
    if (
      Array.isArray(sosRequest.location?.coordinates) &&
      sosRequest.location.coordinates.length === 2
    ) {
      const [lng, lat] = sosRequest.location.coordinates;
      const fresh = await findNearbyRealHospitals({ lat, lng, radiusKm: 30, limit: 12 });
      if (fresh.length > 0) nearbyHospitals = fresh;
    }

    res.status(200).json({
      success: true,
      data: {
        sosRequest,
        auditHistory,
        nearbyHospitals,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/admin/sos/:id/status
 * Update emergency status (Acknowledge, Hospital Contacted, Dispatched, Approaching, Patient Reached, Resolved, Cancelled).
 */
exports.adminUpdateSosStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, note, reason, assignedHospitalId } = req.body;

    if (!status || !SOS_STATUS_ENUM.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid emergency status. Must be one of: ${SOS_STATUS_ENUM.join(', ')}`,
      });
    }

    if (status === 'cancelled') {
      const auditReason = String(reason || note || '').trim();
      if (auditReason.length < 3) {
        return res.status(400).json({
          success: false,
          message: 'An audit reason (minimum 3 characters) is required when cancelling an SOS request.',
        });
      }
    }

    const updated = await updateSosStatusRecord({
      sosId: id,
      nextStatus: status,
      note: String(reason || note || '').trim(),
      assignedHospitalId,
      actorRole: 'admin',
      actorId: req.user._id,
      actorName: req.user.name || 'MediFind Admin',
      socketEmitter,
    });

    res.status(200).json({
      success: true,
      message: `Emergency status updated to ${STATUS_META[status]?.label || status}.`,
      data: updated,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    next(err);
  }
};

/**
 * PATCH /api/admin/sos/:id/assign-ambulance
 * Assign a registered DB Ambulance unit or verified external provider dispatch.
 */
exports.adminAssignAmbulance = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updated = await assignAmbulanceRecord({
      sosId: id,
      ambulanceId: req.body.ambulanceId || null,
      hospitalId: req.body.hospitalId || null,
      providerType: req.body.providerType || 'internal_hospital',
      providerName: req.body.providerName || '',
      vehicleNumber: req.body.vehicleNumber || '',
      vehicleType: req.body.vehicleType || 'Basic Life Support',
      driverName: req.body.driverName || '',
      driverPhone: req.body.driverPhone || '',
      externalReferenceId: req.body.externalReferenceId || '',
      etaMinutes: req.body.etaMinutes,
      dispatchImmediately: Boolean(req.body.dispatchImmediately),
      admin: req.user,
      socketEmitter,
    });

    res.status(200).json({
      success: true,
      message: 'Ambulance unit assigned to emergency request.',
      data: updated,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    next(err);
  }
};

/**
 * GET /api/admin/sos/ambulances
 * List registered ambulance fleet units from MongoDB.
 */
exports.adminGetAmbulances = async (req, res, next) => {
  try {
    const filter = { isActive: true };
    if (req.query.status && req.query.status !== 'all') {
      filter.status = req.query.status;
    }

    const ambulances = await Ambulance.find(filter)
      .populate('hospitalId', 'hospitalName name phone address')
      .sort({ status: 1, unitCode: 1 })
      .lean();

    res.status(200).json({
      success: true,
      count: ambulances.length,
      data: ambulances,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/admin/sos/ambulances
 * Register a real ambulance unit into the MediFind Ambulance database collection.
 */
exports.adminCreateAmbulance = async (req, res, next) => {
  try {
    const {
      unitCode,
      vehicleNumber,
      vehicleType,
      driverName,
      driverPhone,
      paramedicName,
      hospitalId,
      providerType,
      providerName,
      latitude,
      longitude,
    } = req.body;

    if (!unitCode || !vehicleNumber || !driverName || !driverPhone) {
      return res.status(400).json({
        success: false,
        message: 'unitCode, vehicleNumber, driverName, and driverPhone are required.',
      });
    }

    const payload = {
      unitCode: String(unitCode).trim().toUpperCase(),
      vehicleNumber: String(vehicleNumber).trim().toUpperCase(),
      vehicleType: vehicleType || 'Basic Life Support',
      driverName: String(driverName).trim(),
      driverPhone: String(driverPhone).trim(),
      paramedicName: paramedicName ? String(paramedicName).trim() : '',
      hospitalId:
        hospitalId && mongoose.Types.ObjectId.isValid(hospitalId) ? hospitalId : null,
      providerType: providerType || 'internal_hospital',
      providerName: providerName ? String(providerName).trim() : 'Hospital Emergency Fleet',
      status: 'available',
    };

    if (latitude != null && longitude != null) {
      const lat = Number(latitude);
      const lng = Number(longitude);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        payload.currentLocation = {
          type: 'Point',
          coordinates: [lng, lat],
          updatedAt: new Date(),
        };
      }
    }

    const ambulance = await Ambulance.create(payload);

    res.status(201).json({
      success: true,
      message: 'Ambulance unit registered.',
      data: ambulance,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An ambulance with this unit code or vehicle number already exists.',
      });
    }
    next(err);
  }
};
