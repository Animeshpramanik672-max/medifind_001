const mongoose = require('mongoose');

const ambulanceSchema = new mongoose.Schema(
  {
    unitCode: {
      type: String,
      required: [true, 'Ambulance unit code is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    vehicleNumber: {
      type: String,
      required: [true, 'Vehicle registration number is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    vehicleType: {
      type: String,
      enum: [
        'Basic Life Support',
        'Advanced Life Support',
        'Cardiac Care Unit',
        'Neonatal Ambulance',
        'Patient Transport',
      ],
      default: 'Basic Life Support',
    },
    driverName: {
      type: String,
      required: [true, 'Driver name is required'],
      trim: true,
    },
    driverPhone: {
      type: String,
      required: [true, 'Driver phone number is required'],
      trim: true,
    },
    paramedicName: {
      type: String,
      trim: true,
      default: '',
    },
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      default: null,
      index: true,
    },
    providerType: {
      type: String,
      enum: ['internal_hospital', 'external_api', 'partner_fleet'],
      default: 'internal_hospital',
    },
    providerName: {
      type: String,
      trim: true,
      default: 'Hospital Emergency Fleet',
    },
    externalUnitId: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['available', 'assigned', 'dispatched', 'maintenance', 'offline'],
      default: 'available',
      index: true,
    },
    currentLocation: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: undefined,
      },
      updatedAt: {
        type: Date,
        default: null,
      },
    },
    activeEmergencyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SOSRequest',
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

ambulanceSchema.index({ currentLocation: '2dsphere' }, { sparse: true });

module.exports = mongoose.model('Ambulance', ambulanceSchema);
