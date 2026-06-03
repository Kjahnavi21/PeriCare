const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  clerkUserId: {
    type: String,
    required: true,
    unique: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  currentPlantMonth: {
    type: Date,
    default: Date.now
  },
  plantGrowthScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  plantHistory: [{
    month: Date,
    score: Number,
    stage: String,
    daysLogged: Number
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('User', userSchema);