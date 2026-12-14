const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const doctorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email'],
    },
    password: {
      type: String,
      required: function() { return this.authProvider === 'local'; },
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    authProvider: {
      type: String,
      enum: ['local', 'google'],
      default: 'local'
    },
    googleId: {
      type: String,
      sparse: true,
      unique: true
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    dob: {
      type: Date,
      default: null,
    },
    role: {
      type: String,
      default: 'doctor',
    },
    // ─── Profile Fields ──────────────────────────────────
    specialization: {
      type: String,
      trim: true,
      default: '',
    },
    experienceYears: {
      type: Number,
      default: 0,
    },
    consultationFee: {
      type: Number,
      default: 0,
    },
    clinicAddress: {
      type: String,
      trim: true,
      default: '',
    },
    city: {
      type: String,
      trim: true,
      default: '',
    },
    state: {
      type: String,
      trim: true,
      default: '',
    },
    pinCode: {
      type: String,
      trim: true,
      default: '',
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [88.3639, 22.5726],
      },
      city: { type: String, default: '', trim: true },
      state: { type: String, default: '', trim: true },
      pinCode: { type: String, default: '', trim: true },
    },
    hospitalName: {
      type: String,
      trim: true,
      default: '',
    },
    hospitalAddress: {
      type: String,
      trim: true,
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [1000, 'Bio cannot exceed 1000 characters'],
      default: '',
    },
    profilePhoto: {
      type: String,
      default: '',
    },
    // ─── License & Documents ──────────────────────────────
    licenseNumber: {
      type: String,
      trim: true,
      default: '',
    },
    licenseDocument: {
      type: String,   // file path/URL
      default: '',
    },
    documents: {
      type: [String], // array of file paths/URLs
      default: [],
    },
    // ★ Ratings & Feedback
    ratings: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        rating: { type: Number, required: true },
        review: { type: String, default: '' },
        date: { type: Date, default: Date.now },
      }
    ],
    averageRating: {
      type: Number,
      default: 0,
    },
    totalRatings: {
      type: Number,
      default: 0,
    },
    isProfileComplete: {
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
    // ─── High-Security Session & Lockout Controls ────────
    tokenVersion: {
      type: Number,
      default: 0,
    },
    passwordChangedAt: {
      type: Date,
      default: null,
    },
    failedLoginAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
    lockUntil: {
      type: Date,
      default: null,
      select: false,
    },
    otpAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
    otpLockedUntil: {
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

// Spatial index for location-based doctor discovery
doctorSchema.index({ 'location.coordinates': '2dsphere' });

// Hash password before saving
doctorSchema.pre('save', async function () {
  if (!this.isModified('password') || !this.password) return;
  this.password = await bcrypt.hash(this.password, 12);
  if (!this.isNew) {
    this.passwordChangedAt = new Date(Date.now() - 1000);
  }
});

// Compare password method
doctorSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Return safe user object (no password, no OTPs)
doctorSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.verifyOTP;
  delete obj.verifyOTPExpireAt;
  delete obj.resetOTP;
  delete obj.resetOTPExpireAt;
  delete obj.tokenVersion;
  delete obj.failedLoginAttempts;
  delete obj.lockUntil;
  delete obj.otpAttempts;
  delete obj.otpLockedUntil;
  return obj;
};

const Doctor = mongoose.model('Doctor', doctorSchema);
module.exports = Doctor;
