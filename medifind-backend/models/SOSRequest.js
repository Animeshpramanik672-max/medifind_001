const mongoose = require('mongoose');
const { SOS_STATUS_ENUM } = require('./EmergencyStatusHistory');

const embeddedStatusEntrySchema = new mongoose.Schema(
  {
    status: { type: String, enum: SOS_STATUS_ENUM, required: true },
    label: { type: String, required: true },
    note: { type: String, default: '' },
    updatedByRole: {
      type: String,
      enum: ['patient', 'admin', 'system', 'hospital', 'ambulance_provider'],
      default: 'system',
    },
    updatedByName: { type: String, default: 'System' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const sosRequestSchema = new mongoose.Schema(
  {
    emergencyId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    emergencyType: {
      type: String,
      enum: ['critical', 'cardiac', 'trauma', 'breathing', 'stroke', 'maternity', 'other'],
      required: [true, 'Medical emergency category is required'],
      index: true,
    },
    emergencyLabel: {
      type: String,
      required: true,
      trim: true,
    },
    patientDetails: {
      name: { type: String, required: true, trim: true },
      phone: { type: String, default: '', trim: true },
      email: { type: String, default: '', trim: true },
      bloodGroup: { type: String, default: '', trim: true },
      gender: { type: String, default: '', trim: true },
      medicalNotes: { type: String, default: '', trim: true, maxlength: 600 },
    },
    callbackNumber: {
      type: String,
      trim: true,
      default: '',
    },
    emergencyContact: {
      contactId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'EmergencyContact',
        default: null,
      },
      name: { type: String, default: '', trim: true },
      phone: { type: String, default: '', trim: true },
      relationship: { type: String, default: '', trim: true },
      notified: { type: Boolean, default: false },
      notificationStatus: {
        type: String,
        enum: ['not_applicable', 'pending', 'sent', 'failed', 'provider_not_configured', 'test_mode_suppressed'],
        default: 'not_applicable',
      },
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: [true, 'Valid GPS coordinates [longitude, latitude] are required'],
        validate: {
          validator: (arr) =>
            Array.isArray(arr) &&
            arr.length === 2 &&
            typeof arr[0] === 'number' &&
            typeof arr[1] === 'number' &&
            !Number.isNaN(arr[0]) &&
            !Number.isNaN(arr[1]) &&
            arr[0] >= -180 &&
            arr[0] <= 180 &&
            arr[1] >= -90 &&
            arr[1] <= 90,
          message: 'Location coordinates must be valid [longitude, latitude]',
        },
      },
      address: { type: String, default: '', trim: true },
      city: { type: String, default: '', trim: true },
      accuracy: { type: Number, default: null },
      source: {
        type: String,
        enum: ['browser_gps', 'manual_pin', 'manual_address'],
        default: 'browser_gps',
      },
      manuallyAdjusted: { type: Boolean, default: false },
      googleMapsUrl: { type: String, default: '' },
    },
    nearbyHospitalsSnapshot: [
      {
        hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital' },
        name: { type: String, default: '' },
        phone: { type: String, default: '' },
        address: { type: String, default: '' },
        distanceKm: { type: Number, default: null },
        isVerifiedPartner: { type: Boolean, default: false },
        emergencyService: { type: Boolean, default: false },
        coordinates: { type: [Number], default: [] },
      },
    ],
    assignedHospital: {
      hospitalId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Hospital',
        default: null,
      },
      name: { type: String, default: '' },
      phone: { type: String, default: '' },
      address: { type: String, default: '' },
      coordinates: { type: [Number], default: [] },
      distanceKm: { type: Number, default: null },
      isVerifiedPartner: { type: Boolean, default: false },
      contactedAt: { type: Date, default: null },
    },
    assignedAmbulance: {
      ambulanceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Ambulance',
        default: null,
      },
      providerType: { type: String, default: '' },
      providerName: { type: String, default: '' },
      vehicleNumber: { type: String, default: '' },
      vehicleType: { type: String, default: '' },
      driverName: { type: String, default: '' },
      driverPhone: { type: String, default: '' },
      externalReferenceId: { type: String, default: '' },
      dispatchConfirmed: { type: Boolean, default: false },
      liveCoordinates: { type: [Number], default: [] },
      etaMinutes: { type: Number, default: null },
      assignedAt: { type: Date, default: null },
      dispatchedAt: { type: Date, default: null },
    },
    status: {
      type: String,
      enum: SOS_STATUS_ENUM,
      default: 'submitted',
      index: true,
    },
    statusHistory: {
      type: [embeddedStatusEntrySchema],
      default: [],
    },
    notificationHistory: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'EmergencyNotification',
      },
    ],
    cancellationReason: {
      type: String,
      default: '',
      trim: true,
    },
    acknowledgedAt: { type: Date, default: null },
    resolvedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    isTestMode: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

sosRequestSchema.index({ location: '2dsphere' });
sosRequestSchema.index({ patientId: 1, status: 1, createdAt: -1 });
sosRequestSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('SOSRequest', sosRequestSchema);
