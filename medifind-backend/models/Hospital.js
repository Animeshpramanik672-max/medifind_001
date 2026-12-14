const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    userName: {
      type: String,
      default: 'Anonymous Patient',
      trim: true,
    },
    userPhoto: {
      type: String,
      default: '',
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      trim: true,
      default: '',
    },
    reviewPicture: {
      type: String,
      default: '',
    },
    pictures: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const hospitalSchema = new mongoose.Schema(
  {
    // Hospital Identification (both name and hospitalName supported)
    hospitalName: {
      type: String,
      required: [true, 'Hospital name is required'],
      trim: true,
      minlength: [2, 'Hospital name must be at least 2 characters'],
      maxlength: [150, 'Hospital name cannot exceed 150 characters'],
    },
    name: {
      type: String,
      trim: true,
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
    licenseNumber: {
      type: String,
      trim: true,
    },
    governmentRegistrationId: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    medicalStaff: {
      consultantDoctors: {
        type: Number,
        default: 0,
        min: [0, 'Consultant doctors cannot be negative'],
      },
      registeredNurses: {
        type: Number,
        default: 0,
        min: [0, 'Registered nurses cannot be negative'],
      },
      medicalSpecialists: {
        type: Number,
        default: 0,
        min: [0, 'Medical specialists cannot be negative'],
      },
      paramedicalStaff: {
        type: Number,
        default: 0,
        min: [0, 'Paramedical staff cannot be negative'],
      },
    },
    specialtyDepartments: [
      {
        type: String,
        trim: true,
      },
    ],
    services: [
      {
        name: {
          type: String,
          required: true,
          trim: true,
        },
        available: {
          type: Boolean,
          default: true,
        },
      },
    ],
    specialties: {
      type: [String],
      default: ['General Medicine', 'Emergency Medicine', 'Cardiology', 'Orthopedics', 'Pediatrics'],
    },
    // Address & Geolocation
    address: {
      fullAddress: { type: String, default: '', trim: true },
      city: { type: String, default: '', trim: true },
      state: { type: String, default: '', trim: true },
      pinCode: { type: String, default: '', trim: true },
      country: { type: String, default: 'India', trim: true },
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
    pincode: {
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
        default: [0, 0],
      },
    },
    // Emergency & 24/7 Support
    emergencyService: {
      type: Boolean,
      default: true,
    },
    emergencyAvailable: {
      type: Boolean,
      default: true,
    },
    is24Hours: {
      type: Boolean,
      default: true,
    },
    // Capacity & Staff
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
    // Media & Docs
    image: {
      type: String,
      default: '',
    },
    logo: {
      type: String,
      default: '',
    },
    verificationDocument: {
      type: String,
      default: '',
    },
    // Verification & Approval Status
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isAccountVerified: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'suspended'],
      default: 'pending',
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'suspended'],
      default: 'pending',
    },
    isVerified: {
      type: Boolean,
      default: false,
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
    // Rating & Feedback
    rating: {
      type: Number,
      default: 4.8,
      min: 0,
      max: 5,
    },
    numReviews: {
      type: Number,
      default: 0,
    },
    reviews: {
      type: [reviewSchema],
      default: [],
    },
    // Security Tokens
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

// MongoDB Geospatial Index for Map & Location queries
hospitalSchema.index({ location: '2dsphere' });
hospitalSchema.index({ status: 1, isVerified: 1 });
hospitalSchema.index({ 'address.city': 1, hospitalType: 1 });

// Pre-save synchronization
hospitalSchema.pre('save', async function () {
  // Sync name & hospitalName
  if (this.hospitalName && !this.name) this.name = this.hospitalName;
  if (this.name && !this.hospitalName) this.hospitalName = this.name;

  // Sync registrationNumber & licenseNumber
  if (this.registrationNumber && !this.licenseNumber) this.licenseNumber = this.registrationNumber;
  if (this.licenseNumber && !this.registrationNumber) this.registrationNumber = this.licenseNumber;

  // Sync address fields to top-level
  if (this.address) {
    if (this.address.city && !this.city) this.city = this.address.city;
    if (this.address.state && !this.state) this.state = this.address.state;
    if (this.address.pinCode && !this.pincode) this.pincode = this.address.pinCode;
  }

  // Sync status and verificationStatus
  if (this.isModified('verificationStatus')) {
    this.status = this.verificationStatus;
  } else if (this.isModified('status')) {
    this.verificationStatus = this.status;
  } else if (this.status && !this.verificationStatus) {
    this.verificationStatus = this.status;
  } else if (this.verificationStatus && !this.status) {
    this.status = this.verificationStatus;
  }

  // Sync isVerified and isApproved based on status
  if (this.status === 'approved' || this.verificationStatus === 'approved') {
    this.status = 'approved';
    this.verificationStatus = 'approved';
    this.isVerified = true;
    this.isApproved = true;
    this.isAccountVerified = true;
  } else if (this.status === 'rejected' || this.verificationStatus === 'rejected') {
    this.status = 'rejected';
    this.verificationStatus = 'rejected';
    this.isVerified = false;
    this.isApproved = false;
  } else if (this.status === 'pending' || this.verificationStatus === 'pending') {
    this.isVerified = false;
    this.isApproved = false;
  }

  // Sync emergency fields
  if (this.emergencyService !== undefined) {
    this.emergencyAvailable = this.emergencyService;
  } else if (this.emergencyAvailable !== undefined) {
    this.emergencyService = this.emergencyAvailable;
  }

  // Sync specialtyDepartments and legacy specialties
  if (this.specialtyDepartments && this.specialtyDepartments.length > 0) {
    this.specialties = this.specialtyDepartments;
  } else if (this.specialties && this.specialties.length > 0) {
    this.specialtyDepartments = this.specialties;
  }

  // Normalize legacy string services to object services if any
  if (Array.isArray(this.services)) {
    this.services = this.services.map((srv) => {
      if (typeof srv === 'string') {
        return { name: srv.trim(), available: true };
      }
      return srv;
    });
  }

  // Sync medicalStaff with legacy numberOfDoctors
  if (this.medicalStaff) {
    const docSum = (this.medicalStaff.consultantDoctors || 0) + (this.medicalStaff.medicalSpecialists || 0);
    if (docSum > 0) {
      this.numberOfDoctors = docSum;
    } else if (this.numberOfDoctors > 0 && !this.medicalStaff.consultantDoctors && !this.medicalStaff.medicalSpecialists) {
      this.medicalStaff.consultantDoctors = this.numberOfDoctors;
    }
  }

  // Password hashing
  if (this.isModified('password') && this.password) {
    this.password = await bcrypt.hash(this.password, 12);
    if (!this.isNew) {
      this.passwordChangedAt = new Date(Date.now() - 1000);
    }
  }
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
  delete obj.tokenVersion;
  delete obj.failedLoginAttempts;
  delete obj.lockUntil;
  delete obj.otpAttempts;
  delete obj.otpLockedUntil;
  return obj;
};

const Hospital = mongoose.model('Hospital', hospitalSchema);
module.exports = Hospital;
