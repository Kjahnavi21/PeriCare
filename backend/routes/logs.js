const express = require('express');
const router = express.Router();
const DailyLog = require('../models/DailyLog');
const User = require('../models/User');
const { clerkAuthMiddleware } = require('../middleware/auth');

// POST /api/logs/daily - Create daily log (supports both old and new format)
router.post('/daily', async (req, res) => {
  try {
    const { 
      energy, 
      mood, 
      movement, 
      nutrition, 
      sleepHours, 
      sleepQuality, 
      symptoms, 
      dayKeywords, 
      date 
    } = req.body;
    const userId = req.user._id;

    // Validate required fields (original fields still required for backward compatibility)
    if (!energy || !mood || movement === undefined || nutrition === undefined) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required fields' 
      });
    }

    // Check if log already exists for this date
    const logDate = date ? new Date(date) : new Date();
    logDate.setHours(0, 0, 0, 0); // Normalize to start of day

    const existingLog = await DailyLog.findOne({
      userId,
      date: logDate
    });

    if (existingLog) {
      // Update existing log
      existingLog.energy = energy;
      existingLog.mood = mood;
      existingLog.movement = movement;
      existingLog.nutrition = nutrition;
      if (sleepHours !== undefined) existingLog.sleepHours = sleepHours;
      if (sleepQuality !== undefined) existingLog.sleepQuality = sleepQuality;
      if (symptoms) existingLog.symptoms = symptoms;
      if (dayKeywords) existingLog.dayKeywords = dayKeywords;
      await existingLog.save();
      
      return res.json({ 
        success: true, 
        message: 'Daily log updated',
        data: existingLog 
      });
    }

    // Create new log
    const dailyLog = new DailyLog({
      userId,
      date: logDate,
      energy,
      mood,
      movement,
      nutrition,
      sleepHours,
      sleepQuality,
      symptoms: symptoms || [],
      dayKeywords: dayKeywords || []
    });

    await dailyLog.save();

    res.status(201).json({ 
      success: true, 
      message: 'Daily log created',
      data: dailyLog 
    });
  } catch (error) {
    console.error('Create daily log error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// GET /api/logs/daily - Get logs with optional date range
router.get('/daily', async (req, res) => {
  try {
    const userId = req.user._id;
    const { startDate, endDate } = req.query;

    let query = { userId };

    // Add date range filter if provided
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const logs = await DailyLog.find(query).sort({ date: -1 });

    res.json({ 
      success: true, 
      count: logs.length,
      data: logs 
    });
  } catch (error) {
    console.error('Get daily logs error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// GET /api/logs/daily/latest - Get most recent log
router.get('/daily/latest', async (req, res) => {
  try {
    const userId = req.user._id;

    const latestLog = await DailyLog.findOne({ userId })
      .sort({ date: -1 })
      .limit(1);

    if (!latestLog) {
      return res.json({ 
        success: true, 
        message: 'No logs found',
        data: null 
      });
    }

    res.json({ 
      success: true, 
      data: latestLog 
    });
  } catch (error) {
    console.error('Get latest log error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

module.exports = router;