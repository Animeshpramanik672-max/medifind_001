const mongoose = require('mongoose');

const emergencyNotificationSchema = new mongoose.Schema(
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
    recipientType: {
      type: String,
      enum: ['admin', 'emergency_contact', 'hospital', 'patient', 'ambulance_provider'],
      required: true,
    },
    recipientName: {
      type: String,
      default: '',
      trim: true,
    },
    recipientTarget: {
      type: String,
      default: '',
      trim: true,
    },
    channel: {
      type: String,
      enum: ['socket_io', 'email', 'sms', 'whatsapp', 'webhook_api'],
      required: true,
    },
    status: {
      type: String,
      enum: ['sent', 'delivered', 'failed', 'skipped_not_configured', 'test_mode_suppressed'],
      required: true,
    },
    message: {
      type: String,
      default: '',
    },
    providerResponse: {
      type: String,
      default: '',
    },
    errorMessage: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

emergencyNotificationSchema.index({ sosRequestId: 1, createdAt: -1 });

module.exports = mongoose.model('EmergencyNotification', emergencyNotificationSchema);
