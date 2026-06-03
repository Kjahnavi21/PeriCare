const mongoose = require('mongoose');

const dailyLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  // Original fields
  energy: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  mood: {
    type: String,
    required: true,
    enum: ['great', 'good', 'okay', 'low', 'struggling', 'happy', 'calm', 'frustrated', 'tired']
  },
  movement: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  nutrition: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  // New fields for Peri-Go-Round
  sleepHours: {
    type: Number,
    min: 0,
    max: 12
  },
  sleepQuality: {
    type: Number,
    min: 1,
    max: 5
  },
  symptoms: [{
    name: {
      type: String,
      enum: ['hotFlashes', 'nightSweats', 'brainFog', 'moodSwings', 'jointPain', 'headaches', 'fatigue', 'anxiety', 'irritability']
    },
    severity: {
      type: Number,
      min: 1,
      max: 3 // Small, Medium, Large
    }
  }],
  dayKeywords: [{
    type: String
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for efficient querying
dailyLogSchema.index({ userId: 1, date: -1 });

module.exports = mongoose.model('DailyLog', dailyLogSchema);