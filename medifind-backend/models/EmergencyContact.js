const mongoose = require('mongoose');

const emergencyContactSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Contact name is required'],
      trim: true,
      maxlength: 80,
    },
    phone: {
      type: String,
      required: [true, 'Contact phone number is required'],
      trim: true,
      maxlength: 25,
    },
    relationship: {
      type: String,
      enum: ['Family', 'Spouse', 'Parent', 'Sibling', 'Friend', 'Doctor', 'Other'],
      default: 'Family',
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    isPrimary: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

emergencyContactSchema.index({ userId: 1, isPrimary: -1 });

module.exports = mongoose.model('EmergencyContact', emergencyContactSchema);
