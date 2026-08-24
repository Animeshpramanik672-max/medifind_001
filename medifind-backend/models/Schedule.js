const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema(
  {
    time: {
      type: String, // e.g. "10:00 AM"
      required: true,
    },
    isBooked: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const scheduleSchema = new mongoose.Schema(
  {
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
    },
    date: {
      type: String, // stored as "YYYY-MM-DD"
      required: [true, 'Schedule date is required'],
    },
    timeSlots: {
      type: [slotSchema],
      required: true,
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: 'At least one time slot is required.',
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// A doctor can only have one schedule per date
scheduleSchema.index({ doctor: 1, date: 1 }, { unique: true });

const Schedule = mongoose.model('Schedule', scheduleSchema);
module.exports = Schedule;
