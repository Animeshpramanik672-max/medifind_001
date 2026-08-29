const mongoose = require('mongoose');

const emergencyRequestSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    patientName: {
      type: String,
      required: [true, 'Patient name is required'],
      trim: true,
    },
    patientPhone: {
      type: String,
      required: [true, 'Contact phone number is required'],
      trim: true,
    },
    patientEmail: {
      type: String,
      trim: true,
      default: '',
    },
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      required: [true, 'Assigned hospital is required'],
    },
    hospitalName: {
      type: String,
      required: true,
      trim: true,
    },
    hospitalPhone: {
      type: String,
      default: '112',
    },
    patientLocation: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
      address: {
        type: String,
        default: '',
      },
      city: {
        type: String,
        default: '',
      },
    },
    hospitalLocation: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
      address: {
        type: String,
        default: '',
      },
      city: {
        type: String,
        default: '',
      },
    },
    distanceKm: {
      type: Number,
      default: 0,
    },
    estimatedDuration: {
      type: String,
      default: '8 mins',
    },
    emergencyType: {
      type: String,
      enum: ['general_sos', 'cardiac', 'trauma_accident', 'respiratory', 'pregnancy', 'stroke', 'other'],
      default: 'general_sos',
    },
    status: {
      type: String,
      enum: ['requested', 'dispatched', 'en_route', 'arrived', 'completed', 'cancelled'],
      default: 'dispatched',
    },
    ambulance: {
      vehicleNumber: {
        type: String,
        default: 'WB-02-EM-9941',
      },
      vehicleType: {
        type: String,
        default: 'Advanced Life Support (ICU on Wheels)',
      },
      driverName: {
        type: String,
        default: 'Sunil Verma',
      },
      driverPhone: {
        type: String,
        default: '+91 98301 92841',
      },
      paramedicLead: {
        type: String,
        default: 'Dr. Amit Sen (Trauma Specialist)',
      },
      currentCoordinates: {
        type: [Number], // [longitude, latitude]
        default: [],
      },
      etaMinutes: {
        type: Number,
        default: 8,
      },
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Geo index for spatial queries
emergencyRequestSchema.index({ 'patientLocation.coordinates': '2dsphere' });
emergencyRequestSchema.index({ 'hospitalLocation.coordinates': '2dsphere' });

const EmergencyRequest = mongoose.model('EmergencyRequest', emergencyRequestSchema);
module.exports = EmergencyRequest;
