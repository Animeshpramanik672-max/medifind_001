const mongoose = require('mongoose');
const SOSRequest = require('../models/SOSRequest');
const Hospital = require('../models/Hospital');
const Ambulance = require('../models/Ambulance');
const EmergencyContact = require('../models/EmergencyContact');
const EmergencyStatusHistory = require('../models/EmergencyStatusHistory');
const {
  logNotification,
  notifyEmergencyContact,
  forwardToExternalAmbulanceProvider,
} = require('./sosNotificationService');

const EMERGENCY_CATEGORIES = {
  critical: { id: 'critical', label: 'Critical Emergency', priority: 1 },
  cardiac: { id: 'cardiac', label: 'Heart / Cardiac Emergency', priority: 1 },
  trauma: { id: 'trauma', label: 'Accident / Trauma', priority: 1 },
  breathing: { id: 'breathing', label: 'Breathing Difficulty', priority: 1 },
  stroke: { id: 'stroke', label: 'Stroke / Neurological Emergency', priority: 1 },
  maternity: { id: 'maternity', label: 'Pregnancy / Maternity Emergency', priority: 2 },
  other: { id: 'other', label: 'Other Medical Emergency', priority: 3 },
};

const STATUS_META = {
  submitted: { order: 1, label: 'Emergency request submitted' },
  admin_notified: { order: 2, label: 'Admin notified' },
  acknowledged: { order: 3, label: 'Emergency request acknowledged' },
  hospital_contacted: { order: 4, label: 'Hospital contacted' },
  ambulance_assigned: { order: 5, label: 'Ambulance assigned' },
  ambulance_dispatched: { order: 6, label: 'Ambulance dispatched' },
  approaching: { order: 7, label: 'Ambulance approaching' },
  patient_reached: { order: 8, label: 'Patient reached' },
  resolved: { order: 9, label: 'Emergency resolved' },
  cancelled: { order: 0, label: 'Emergency cancelled' },
};

const ACTIVE_SOS_STATUSES = [
  'submitted',
  'admin_notified',
  'acknowledged',
  'hospital_contacted',
  'ambulance_assigned',
  'ambulance_dispatched',
  'approaching',
  'patient_reached',
];

const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return parseFloat((R * c).toFixed(2));
};

const generateEmergencyId = () => {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const randomPart = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `SOS-${datePart}-${randomPart}`;
};

const hasValidCoords = (coords) =>
  Array.isArray(coords) &&
  coords.length === 2 &&
  typeof coords[0] === 'number' &&
  typeof coords[1] === 'number' &&
  !(coords[0] === 0 && coords[1] === 0) &&
  coords[0] >= -180 &&
  coords[0] <= 180 &&
  coords[1] >= -90 &&
  coords[1] <= 90;

const formatHospitalRecord = (hosp, patientLat, patientLng, computedDistanceKm = null) => {
  const coords = hasValidCoords(hosp.location?.coordinates) ? hosp.location.coordinates : [];
  const distanceKm =
    computedDistanceKm != null
      ? parseFloat(computedDistanceKm.toFixed(2))
      : coords.length === 2
      ? calculateDistanceKm(patientLat, patientLng, coords[1], coords[0])
      : null;

  const isVerifiedPartner = Boolean(
    hosp.isApproved === true ||
      hosp.isVerified === true ||
      hosp.verificationStatus === 'approved' ||
      hosp.status === 'approved'
  );

  const addressText =
    hosp.address?.fullAddress ||
    [hosp.address?.city || hosp.city, hosp.address?.state || hosp.state]
      .filter(Boolean)
      .join(', ') ||
    'Address not specified';

  return {
    hospitalId: hosp._id,
    _id: hosp._id,
    name: hosp.hospitalName || hosp.name || 'Hospital',
    hospitalType: hosp.hospitalType || 'General Hospital',
    phone: hosp.phone || '',
    address: addressText,
    city: hosp.address?.city || hosp.city || '',
    coordinates: coords,
    distanceKm,
    isVerifiedPartner,
    registrationStatus: hosp.verificationStatus || hosp.status || (isVerifiedPartner ? 'approved' : 'pending'),
    emergencyService: Boolean(hosp.emergencyService || hosp.emergencyAvailable),
    is24Hours: Boolean(hosp.is24Hours),
  };
};

/**
 * Find nearby hospitals using MongoDB 2dsphere $geoNear and real coordinates.
 * Never fabricates hospital records or emergency bed availability.
 */
const findNearbyRealHospitals = async ({
  lat,
  lng,
  radiusKm = 25,
  limit = 15,
  verifiedOnly = false,
}) => {
  const validLat = Number(lat);
  const validLng = Number(lng);

  if (Number.isNaN(validLat) || Number.isNaN(validLng)) {
    throw new Error('Valid latitude and longitude are required for hospital search.');
  }

  const maxDistanceMeters = Math.max(1, Math.min(Number(radiusKm) || 25, 200)) * 1000;
  const maxLimit = Math.max(1, Math.min(Number(limit) || 15, 50));

  const baseMatch = { isActive: { $ne: false } };
  if (verifiedOnly) {
    baseMatch.$or = [
      { status: 'approved' },
      { verificationStatus: 'approved' },
      { isApproved: true },
      { isVerified: true },
    ];
  }

  let geoResults = [];
  try {
    geoResults = await Hospital.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [validLng, validLat] },
          distanceField: 'distanceMeters',
          maxDistance: maxDistanceMeters,
          spherical: true,
          query: baseMatch,
        },
      },
      { $limit: maxLimit },
      {
        $project: {
          password: 0,
          verifyOTP: 0,
          verifyOTPExpireAt: 0,
          resetOTP: 0,
          resetOTPExpireAt: 0,
        },
      },
    ]);
  } catch (geoErr) {
    console.warn('[SOSCore] $geoNear query fallback triggered:', geoErr.message);
  }

  const seenIds = new Set();
  const formatted = [];

  for (const hosp of geoResults) {
    if (!hasValidCoords(hosp.location?.coordinates)) continue;
    seenIds.add(String(hosp._id));
    formatted.push(formatHospitalRecord(hosp, validLat, validLng, hosp.distanceMeters / 1000));
  }

  // Sort verified emergency partners ahead of unverified listings at comparable distances
  formatted.sort((a, b) => {
    if (a.isVerifiedPartner !== b.isVerifiedPartner) {
      return a.isVerifiedPartner ? -1 : 1;
    }
    return (a.distanceKm ?? 999999) - (b.distanceKm ?? 999999);
  });

  return formatted;
};

const appendStatusHistory = async ({
  sosRequest,
  status,
  note = '',
  updatedByRole = 'system',
  updatedById = null,
  updatedByName = 'System',
  metadata = null,
}) => {
  const meta = STATUS_META[status] || { label: status };
  const timestamp = new Date();

  sosRequest.status = status;
  sosRequest.statusHistory.push({
    status,
    label: meta.label,
    note,
    updatedByRole,
    updatedByName,
    timestamp,
  });

  await EmergencyStatusHistory.create({
    sosRequestId: sosRequest._id,
    emergencyId: sosRequest.emergencyId,
    status,
    label: meta.label,
    note,
    updatedByRole,
    updatedById,
    updatedByName,
    metadata,
    timestamp,
  });
};

/**
 * Create a new SOSRequest record from an authenticated patient.
 */
const createSosRequestRecord = async ({ user, payload = {}, socketEmitter = null }) => {
  if (!user || !user._id) {
    const err = new Error('Patient authentication is required.');
    err.statusCode = 401;
    throw err;
  }

  const lat = Number(payload.latitude);
  const lng = Number(payload.longitude);
  if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    const err = new Error('Valid GPS latitude and longitude are required.');
    err.statusCode = 400;
    throw err;
  }

  const emergencyType = EMERGENCY_CATEGORIES[payload.emergencyType]
    ? payload.emergencyType
    : 'critical';
  const emergencyLabel = EMERGENCY_CATEGORIES[emergencyType].label;

  // Duplicate emergency request protection (active SOS within last 120 seconds or open active request)
  const twoMinutesAgo = new Date(Date.now() - 120 * 1000);
  const existingRecent = await SOSRequest.findOne({
    patientId: user._id,
    status: { $in: ACTIVE_SOS_STATUSES },
    createdAt: { $gte: twoMinutesAgo },
  }).sort({ createdAt: -1 });

  if (existingRecent) {
    const err = new Error(
      `An active emergency request (${existingRecent.emergencyId}) was recently submitted and is currently being tracked.`
    );
    err.statusCode = 409;
    err.existingRequest = existingRecent;
    throw err;
  }

  // Resolve optional emergency contact from user's saved contacts or payload
  let resolvedContact = {
    contactId: null,
    name: '',
    phone: '',
    relationship: '',
    notified: false,
    notificationStatus: 'not_applicable',
  };

  if (payload.emergencyContactId && mongoose.Types.ObjectId.isValid(payload.emergencyContactId)) {
    const savedContact = await EmergencyContact.findOne({
      _id: payload.emergencyContactId,
      userId: user._id,
    });
    if (savedContact) {
      resolvedContact = {
        contactId: savedContact._id,
        name: savedContact.name,
        phone: savedContact.phone,
        relationship: savedContact.relationship,
        notified: false,
        notificationStatus: 'pending',
      };
    }
  } else {
    const primaryContact = await EmergencyContact.findOne({ userId: user._id }).sort({
      isPrimary: -1,
      createdAt: -1,
    });
    if (primaryContact) {
      resolvedContact = {
        contactId: primaryContact._id,
        name: primaryContact.name,
        phone: primaryContact.phone,
        relationship: primaryContact.relationship,
        notified: false,
        notificationStatus: 'pending',
      };
    } else if (payload.emergencyContactPhone) {
      resolvedContact = {
        contactId: null,
        name: (payload.emergencyContactName || 'Emergency Contact').trim(),
        phone: String(payload.emergencyContactPhone).trim(),
        relationship: 'Family',
        notified: false,
        notificationStatus: 'pending',
      };
    }
  }

  // Discover nearby real hospitals via 2dsphere query
  const nearbyHospitals = await findNearbyRealHospitals({
    lat,
    lng,
    radiusKm: Number(payload.radiusKm) || 25,
    limit: 10,
  });

  const googleMapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;
  const emergencyId = generateEmergencyId();
  const isTestMode =
    Boolean(payload.isTestMode) && process.env.NODE_ENV !== 'production';

  const sosRequest = new SOSRequest({
    emergencyId,
    patientId: user._id,
    emergencyType,
    emergencyLabel,
    patientDetails: {
      name: user.name,
      phone: user.phone || '',
      email: user.email || '',
      bloodGroup: user.bloodGroup || '',
      gender: user.gender || '',
      medicalNotes: String(payload.medicalNotes || '').trim().slice(0, 600),
    },
    callbackNumber: String(payload.callbackNumber || user.phone || '').trim(),
    emergencyContact: resolvedContact,
    location: {
      type: 'Point',
      coordinates: [lng, lat],
      address: String(payload.address || '').trim() || `GPS: ${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      city: String(payload.city || '').trim(),
      accuracy: payload.accuracy != null && !Number.isNaN(Number(payload.accuracy))
        ? Math.round(Number(payload.accuracy))
        : null,
      source: ['browser_gps', 'manual_pin', 'manual_address'].includes(payload.locationSource)
        ? payload.locationSource
        : 'browser_gps',
      manuallyAdjusted: Boolean(payload.manuallyAdjusted),
      googleMapsUrl,
    },
    nearbyHospitalsSnapshot: nearbyHospitals.map((h) => ({
      hospitalId: h.hospitalId,
      name: h.name,
      phone: h.phone,
      address: h.address,
      distanceKm: h.distanceKm,
      isVerifiedPartner: h.isVerifiedPartner,
      emergencyService: h.emergencyService,
      coordinates: h.coordinates,
    })),
    status: 'submitted',
    statusHistory: [],
    isTestMode,
  });

  await sosRequest.save();

  // Stage 1: submitted
  await appendStatusHistory({
    sosRequest,
    status: 'submitted',
    note: `Patient submitted ${emergencyLabel} request.`,
    updatedByRole: 'patient',
    updatedById: user._id,
    updatedByName: user.name,
    metadata: { coordinates: [lng, lat], isTestMode },
  });

  // Notify Emergency Contact (honest SMS/WhatsApp/Email attempt)
  const contactResult = await notifyEmergencyContact({
    sosRequest,
    contact: resolvedContact.phone ? resolvedContact : null,
  });
  sosRequest.emergencyContact.notified = contactResult.notified;
  sosRequest.emergencyContact.notificationStatus = contactResult.status;
  contactResult.logs.forEach((l) => sosRequest.notificationHistory.push(l._id));

  // Optional external ambulance provider integration (never simulated!)
  const providerResult = await forwardToExternalAmbulanceProvider(sosRequest);
  if (providerResult.log) {
    sosRequest.notificationHistory.push(providerResult.log._id);
  }
  if (providerResult.dispatched && providerResult.externalReferenceId) {
    sosRequest.assignedAmbulance = {
      providerType: 'external_api',
      providerName: process.env.AMBULANCE_PROVIDER_NAME || 'External Ambulance Provider',
      externalReferenceId: providerResult.externalReferenceId,
      vehicleNumber: providerResult.ambulance?.vehicleNumber || '',
      vehicleType: providerResult.ambulance?.vehicleType || '',
      driverName: providerResult.ambulance?.driverName || '',
      driverPhone: providerResult.ambulance?.driverPhone || '',
      dispatchConfirmed: true,
      assignedAt: new Date(),
      dispatchedAt: new Date(),
    };
  }

  // Notify Admin Dashboard via Socket.IO
  let adminNotifiedViaSocket = false;
  if (socketEmitter && typeof socketEmitter.emitToAdmins === 'function') {
    adminNotifiedViaSocket = socketEmitter.emitToAdmins('sos:new-request', {
      sosRequest: sosRequest.toObject(),
    });
  }

  const adminLog = await logNotification({
    sosRequestId: sosRequest._id,
    emergencyId: sosRequest.emergencyId,
    recipientType: 'admin',
    recipientName: 'MediFind Admin Console',
    recipientTarget: 'admin:sos',
    channel: 'socket_io',
    status: adminNotifiedViaSocket ? 'delivered' : 'sent',
    message: `New ${emergencyLabel} request (${sosRequest.emergencyId}) queued for admin console.`,
  });
  if (adminLog) sosRequest.notificationHistory.push(adminLog._id);

  // Stage 2: admin_notified
  await appendStatusHistory({
    sosRequest,
    status: 'admin_notified',
    note: adminNotifiedViaSocket
      ? 'Real-time alert broadcast to active Admin Emergency Console.'
      : 'Emergency alert queued in Admin Emergency Console.',
    updatedByRole: 'system',
    updatedByName: 'MediFind SOS Engine',
  });

  await sosRequest.save();

  return {
    sosRequest,
    nearbyHospitals,
    ambulanceDispatched: Boolean(sosRequest.assignedAmbulance?.dispatchConfirmed),
    providerIntegrated: providerResult.integrated,
  };
};

/**
 * Update SOS status (Admin action or authorized patient cancel)
 */
const updateSosStatusRecord = async ({
  sosId,
  nextStatus,
  note = '',
  assignedHospitalId = null,
  actorRole,
  actorId,
  actorName,
  socketEmitter = null,
}) => {
  const sosRequest = await SOSRequest.findById(sosId);
  if (!sosRequest) {
    const err = new Error('Emergency request not found.');
    err.statusCode = 404;
    throw err;
  }

  if (!STATUS_META[nextStatus]) {
    const err = new Error(`Invalid status transition target: ${nextStatus}`);
    err.statusCode = 400;
    throw err;
  }

  if (sosRequest.status === 'resolved' || sosRequest.status === 'cancelled') {
    const err = new Error(`Cannot update a ${sosRequest.status} emergency request.`);
    err.statusCode = 400;
    throw err;
  }

  if (actorRole === 'patient') {
    if (String(sosRequest.patientId) !== String(actorId)) {
      const err = new Error('Forbidden. You can only modify your own emergency requests.');
      err.statusCode = 403;
      throw err;
    }
    if (nextStatus !== 'cancelled') {
      const err = new Error('Patients may only cancel their own emergency request.');
      err.statusCode = 403;
      throw err;
    }
  }

  if (assignedHospitalId && mongoose.Types.ObjectId.isValid(assignedHospitalId)) {
    const hosp = await Hospital.findById(assignedHospitalId).lean();
    if (hosp) {
      const patientLng = sosRequest.location.coordinates[0];
      const patientLat = sosRequest.location.coordinates[1];
      const formatted = formatHospitalRecord(hosp, patientLat, patientLng);
      sosRequest.assignedHospital = {
        hospitalId: hosp._id,
        name: formatted.name,
        phone: formatted.phone,
        address: formatted.address,
        coordinates: formatted.coordinates,
        distanceKm: formatted.distanceKm,
        isVerifiedPartner: formatted.isVerifiedPartner,
        contactedAt: new Date(),
      };
    }
  }

  const now = new Date();
  if (nextStatus === 'acknowledged' && !sosRequest.acknowledgedAt) {
    sosRequest.acknowledgedAt = now;
  }
  if (nextStatus === 'resolved') {
    sosRequest.resolvedAt = now;
    if (sosRequest.assignedAmbulance?.ambulanceId) {
      await Ambulance.findByIdAndUpdate(sosRequest.assignedAmbulance.ambulanceId, {
        status: 'available',
        activeEmergencyId: null,
      });
    }
  }
  if (nextStatus === 'cancelled') {
    sosRequest.cancelledAt = now;
    sosRequest.cancellationReason = note || 'Cancelled by requester';
    if (sosRequest.assignedAmbulance?.ambulanceId) {
      await Ambulance.findByIdAndUpdate(sosRequest.assignedAmbulance.ambulanceId, {
        status: 'available',
        activeEmergencyId: null,
      });
    }
  }
  if (nextStatus === 'ambulance_dispatched' && sosRequest.assignedAmbulance) {
    sosRequest.assignedAmbulance.dispatchConfirmed = true;
    sosRequest.assignedAmbulance.dispatchedAt = now;
  }

  await appendStatusHistory({
    sosRequest,
    status: nextStatus,
    note,
    updatedByRole: actorRole,
    updatedById: actorId,
    updatedByName: actorName,
  });

  await sosRequest.save();

  if (socketEmitter) {
    const payload = { sosRequest: sosRequest.toObject() };
    socketEmitter.emitToAdmins('sos:request-updated', payload);
    socketEmitter.emitToPatient(sosRequest.patientId, sosRequest._id, 'sos:status-updated', payload);

    if (nextStatus === 'acknowledged') {
      socketEmitter.emitToPatient(sosRequest.patientId, sosRequest._id, 'sos:acknowledged', payload);
    } else if (nextStatus === 'ambulance_dispatched') {
      socketEmitter.emitToPatient(
        sosRequest.patientId,
        sosRequest._id,
        'sos:ambulance-dispatched',
        payload
      );
    } else if (nextStatus === 'resolved') {
      socketEmitter.emitToPatient(sosRequest.patientId, sosRequest._id, 'sos:resolved', payload);
    }
  }

  return sosRequest;
};

/**
 * Assign a real registered Ambulance unit or verified external provider dispatch (Admin only).
 */
const assignAmbulanceRecord = async ({
  sosId,
  ambulanceId = null,
  hospitalId = null,
  providerType = 'internal_hospital',
  providerName = '',
  vehicleNumber = '',
  vehicleType = '',
  driverName = '',
  driverPhone = '',
  externalReferenceId = '',
  etaMinutes = null,
  dispatchImmediately = false,
  admin,
  socketEmitter = null,
}) => {
  const sosRequest = await SOSRequest.findById(sosId);
  if (!sosRequest) {
    const err = new Error('Emergency request not found.');
    err.statusCode = 404;
    throw err;
  }

  if (['resolved', 'cancelled'].includes(sosRequest.status)) {
    const err = new Error(`Cannot assign an ambulance to a ${sosRequest.status} emergency.`);
    err.statusCode = 400;
    throw err;
  }

  let ambulanceDoc = null;
  if (ambulanceId && mongoose.Types.ObjectId.isValid(ambulanceId)) {
    ambulanceDoc = await Ambulance.findById(ambulanceId);
    if (!ambulanceDoc) {
      const err = new Error('Selected ambulance unit was not found in the registry.');
      err.statusCode = 404;
      throw err;
    }
    ambulanceDoc.status = dispatchImmediately ? 'dispatched' : 'assigned';
    ambulanceDoc.activeEmergencyId = sosRequest._id;
    await ambulanceDoc.save();
  }

  const finalVehicleNumber = ambulanceDoc?.vehicleNumber || vehicleNumber.trim();
  const finalDriverName = ambulanceDoc?.driverName || driverName.trim();
  const finalDriverPhone = ambulanceDoc?.driverPhone || driverPhone.trim();

  if (!finalVehicleNumber || !finalDriverName || !finalDriverPhone) {
    const err = new Error(
      'An ambulance unit from the database or verified vehicle number, driver name, and driver phone are required.'
    );
    err.statusCode = 400;
    throw err;
  }

  if (hospitalId && mongoose.Types.ObjectId.isValid(hospitalId)) {
    const hosp = await Hospital.findById(hospitalId).lean();
    if (hosp) {
      const formatted = formatHospitalRecord(
        hosp,
        sosRequest.location.coordinates[1],
        sosRequest.location.coordinates[0]
      );
      sosRequest.assignedHospital = {
        hospitalId: hosp._id,
        name: formatted.name,
        phone: formatted.phone,
        address: formatted.address,
        coordinates: formatted.coordinates,
        distanceKm: formatted.distanceKm,
        isVerifiedPartner: formatted.isVerifiedPartner,
        contactedAt: sosRequest.assignedHospital?.contactedAt || new Date(),
      };
    }
  }

  const now = new Date();
  sosRequest.assignedAmbulance = {
    ambulanceId: ambulanceDoc?._id || null,
    providerType: ambulanceDoc?.providerType || providerType,
    providerName: ambulanceDoc?.providerName || providerName || 'Hospital Dispatch Unit',
    vehicleNumber: finalVehicleNumber,
    vehicleType: ambulanceDoc?.vehicleType || vehicleType || 'Basic Life Support',
    driverName: finalDriverName,
    driverPhone: finalDriverPhone,
    externalReferenceId: externalReferenceId || ambulanceDoc?.externalUnitId || '',
    dispatchConfirmed: Boolean(dispatchImmediately),
    liveCoordinates: ambulanceDoc?.currentLocation?.coordinates || [],
    etaMinutes: etaMinutes != null && !Number.isNaN(Number(etaMinutes)) ? Number(etaMinutes) : null,
    assignedAt: now,
    dispatchedAt: dispatchImmediately ? now : null,
  };

  await appendStatusHistory({
    sosRequest,
    status: 'ambulance_assigned',
    note: `Assigned unit ${finalVehicleNumber} (${finalDriverName}, ${finalDriverPhone}).`,
    updatedByRole: 'admin',
    updatedById: admin._id,
    updatedByName: admin.name || 'Admin',
  });

  if (dispatchImmediately) {
    await appendStatusHistory({
      sosRequest,
      status: 'ambulance_dispatched',
      note: `Ambulance ${finalVehicleNumber} dispatched toward patient location.`,
      updatedByRole: 'admin',
      updatedById: admin._id,
      updatedByName: admin.name || 'Admin',
    });
  }

  await sosRequest.save();

  if (socketEmitter) {
    const payload = { sosRequest: sosRequest.toObject() };
    socketEmitter.emitToAdmins('sos:ambulance-assigned', payload);
    socketEmitter.emitToPatient(sosRequest.patientId, sosRequest._id, 'sos:status-updated', payload);
    if (dispatchImmediately) {
      socketEmitter.emitToPatient(
        sosRequest.patientId,
        sosRequest._id,
        'sos:ambulance-dispatched',
        payload
      );
    }
  }

  return sosRequest;
};

module.exports = {
  EMERGENCY_CATEGORIES,
  STATUS_META,
  ACTIVE_SOS_STATUSES,
  calculateDistanceKm,
  findNearbyRealHospitals,
  createSosRequestRecord,
  updateSosStatusRecord,
  assignAmbulanceRecord,
};
