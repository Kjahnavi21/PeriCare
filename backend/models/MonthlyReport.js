const mongoose = require('mongoose');

const monthlyReportSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  month: {
    type: Date,
    required: true
  },
  reportText: {
    type: String,
    required: true
  },
  patterns: {
    type: Object,
    default: {}
  },
  generatedAt: {
    type: Date,
    default: Date.now
  }
});

monthlyReportSchema.index({ userId: 1, month: -1 });

module.exports = mongoose.model('MonthlyReport', monthlyReportSchema);