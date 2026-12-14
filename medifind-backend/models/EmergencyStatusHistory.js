const mongoose = require('mongoose');

const SOS_STATUS_ENUM = [
  'submitted',
  'admin_notified',
  'acknowledged',
  'hospital_contacted',
  'ambulance_assigned',
  'ambulance_dispatched',
  'approaching',
  'patient_reached',
  'resolved',
  'cancelled',
];

const emergencyStatusHistorySchema = new mongoose.Schema(
  {
    sosRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SOSRequest',
      required: true,
      index: true,
    },
    emergencyId: {
      type: String,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: SOS_STATUS_ENUM,
      required: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
    },
    note: {
      type: String,
      default: '',
      trim: true,
    },
    updatedByRole: {
      type: String,
      enum: ['patient', 'admin', 'system', 'hospital', 'ambulance_provider'],
      required: true,
    },
    updatedById: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    updatedByName: {
      type: String,
      default: 'System',
      trim: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
    versionKey: false,
  }
);

emergencyStatusHistorySchema.index({ sosRequestId: 1, timestamp: 1 });

module.exports = mongoose.model('EmergencyStatusHistory', emergencyStatusHistorySchema);
module.exports.SOS_STATUS_ENUM = SOS_STATUS_ENUM;
