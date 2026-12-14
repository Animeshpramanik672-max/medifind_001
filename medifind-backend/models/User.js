const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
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
      select: false, // Never return password in queries by default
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
      default: 'user',
    },
    // ─── Profile Fields ───────────────────────────────────
    gender: {
      type: String,
      enum: ['male', 'female', 'other', ''],
      default: '',
    },
    bloodGroup: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', ''],
      default: '',
    },
    address: {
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
    profilePhoto: {
      type: String,
      default: '',
    },
    isProfileComplete: {
      type: Boolean,
      default: false,
    },
    isAccountVerified: {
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
    // ─── New Features ───────────────────────────────────
    savedDoctors: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Doctor',
      }
    ],
    notifications: [
      {
        message: { type: String, required: true },
        type: { type: String, enum: ['appointment', 'system', 'doctor'], default: 'system' },
        isRead: { type: Boolean, default: false },
        createdAt: { type: Date, default: Date.now },
        relatedId: { type: mongoose.Schema.Types.ObjectId }, // e.g. Appointment ID
      }
    ]
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Hash password before saving
userSchema.pre('save', async function () {
  if (!this.isModified('password') || !this.password) return;
  this.password = await bcrypt.hash(this.password, 12);
  if (!this.isNew) {
    this.passwordChangedAt = new Date(Date.now() - 1000);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Return safe user object (no password, no OTPs)
userSchema.methods.toSafeObject = function () {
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

const User = mongoose.model('User', userSchema);
module.exports = User;
