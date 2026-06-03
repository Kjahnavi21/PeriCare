const mongoose = require('mongoose');

const cycleDataSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  periodStartDate: {
    type: Date,
    required: true
  },
  phase: {
    type: String,
    required: true,
    enum: ['follicular', 'ovulation', 'luteal', 'period']
  },
  phaseStartDate: {
    type: Date,
    required: true
  },
  notes: {
    type: String,
    default: ''
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

cycleDataSchema.index({ userId: 1, periodStartDate: -1 });

module.exports = mongoose.model('CycleData', cycleDataSchema);