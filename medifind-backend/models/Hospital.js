const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const hospitalSchema = new mongoose.Schema(
  {
    hospitalName: {
      type: String,
      required: [true, 'Hospital name is required'],
      trim: true,
      minlength: [2, 'Hospital name must be at least 2 characters'],
      maxlength: [150, 'Hospital name cannot exceed 150 characters'],
    },
    email: {
      type: String,
      required: [true, 'Official email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    hospitalType: {
      type: String,
      trim: true,
      default: 'General Hospital',
    },
    registrationNumber: {
      type: String,
      required: [true, 'Hospital registration/license number is required'],
      unique: true,
      trim: true,
    },
    governmentRegistrationId: {
      type: String,
      trim: true,
      default: '',
    },
    address: {
      fullAddress: { type: String, default: '', trim: true },
      city: { type: String, default: '', trim: true },
      state: { type: String, default: '', trim: true },
      pinCode: { type: String, default: '', trim: true },
      country: { type: String, default: 'India', trim: true },
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [0, 0],
      },
    },
    emergencyService: {
      type: Boolean,
      default: true,
    },
    numberOfDoctors: {
      type: Number,
      default: 0,
      min: [0, 'Number of doctors cannot be negative'],
    },
    numberOfBeds: {
      type: Number,
      default: 0,
      min: [0, 'Number of beds cannot be negative'],
    },
    availableBeds: {
      type: Number,
      default: 0,
      min: [0, 'Available beds cannot be negative'],
    },
    verificationDocument: {
      type: String,
      default: '',
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isAccountVerified: {
      type: Boolean,
      default: false,
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    isApproved: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    role: {
      type: String,
      default: 'hospital',
    },
    // Email verification OTP
    verifyOTP: {
      type: String,
      default: null,
      select: false,
    },
    verifyOTPExpireAt: {
      type: Date,
      default: null,
      select: false,
    },
    // Reset password OTP
    resetOTP: {
      type: String,
      default: null,
      select: false,
    },
    resetOTPExpireAt: {
      type: Date,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// MongoDB Geospatial Index for Map & Location queries
hospitalSchema.index({ location: '2dsphere' });

// Hash password before saving
hospitalSchema.pre('save', async function () {
  if (!this.isModified('password') || !this.password) return;
  this.password = await bcrypt.hash(this.password, 12);
});

// Compare password method
hospitalSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Return safe hospital object (no password, no OTPs)
hospitalSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.verifyOTP;
  delete obj.verifyOTPExpireAt;
  delete obj.resetOTP;
  delete obj.resetOTPExpireAt;
  return obj;
};

const Hospital = mongoose.model('Hospital', hospitalSchema);
module.exports = Hospital;
