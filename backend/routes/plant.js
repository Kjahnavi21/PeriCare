const express = require('express');
const router = express.Router();
const User = require('../models/User');
const DailyLog = require('../models/DailyLog');

// GET /api/plant/status - Get current plant status
router.get('/status', async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        error: 'User not found' 
      });
    }

    // Calculate days in current plant month
    const today = new Date();
    const plantMonthStart = new Date(user.currentPlantMonth);
    const daysInMonth = Math.floor(
      (today - plantMonthStart) / (1000 * 60 * 60 * 24)
    );

    // Determine plant stage based on score
    let plantStage = 'seed';
    if (user.plantGrowthScore >= 80) {
      plantStage = 'blooming';
    } else if (user.plantGrowthScore >= 60) {
      plantStage = 'flowering';
    } else if (user.plantGrowthScore >= 40) {
      plantStage = 'growing';
    } else if (user.plantGrowthScore >= 20) {
      plantStage = 'sprout';
    }

    res.json({
      success: true,
      data: {
        plantGrowthScore: user.plantGrowthScore,
        plantStage,
        currentPlantMonth: user.currentPlantMonth,
        daysInCurrentMonth: daysInMonth,
        userId: user._id,
        plantHistory: user.plantHistory || []
      }
    });
  } catch (error) {
    console.error('Get plant status error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// GET /api/plant/monthly-stats - Get stats for current month
router.get('/monthly-stats', async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        error: 'User not found' 
      });
    }

    // Get first and last day of current month
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    
    // Get all logs for this month
    const monthlyLogs = await DailyLog.find({
      userId,
      date: {
        $gte: firstDayOfMonth,
        $lte: lastDayOfMonth
      }
    });

    // Calculate stats
    const daysInMonth = lastDayOfMonth.getDate();
    const daysLogged = monthlyLogs.length;
    const consistencyScore = Math.round((daysLogged / daysInMonth) * 100);

    // Calculate averages
    let totalEnergy = 0, totalMovement = 0, totalNutrition = 0;
    
    monthlyLogs.forEach(log => {
      totalEnergy += (log.energy / 5) * 100; // Convert 1-5 to 0-100
      totalMovement += log.movement;
      totalNutrition += log.nutrition;
    });

    const avgEnergy = daysLogged > 0 ? Math.round(totalEnergy / daysLogged) : 0;
    const avgMovement = daysLogged > 0 ? Math.round(totalMovement / daysLogged) : 0;
    const avgNutrition = daysLogged > 0 ? Math.round(totalNutrition / daysLogged) : 0;
    const avgEffort = Math.round((avgEnergy + avgMovement + avgNutrition) / 3);

    res.json({
      success: true,
      data: {
        month: today.toLocaleString('default', { month: 'long', year: 'numeric' }),
        daysInMonth,
        daysLogged,
        consistencyScore,
        averages: {
          energy: avgEnergy,
          movement: avgMovement,
          nutrition: avgNutrition,
          overall: avgEffort
        },
        plantGrowthScore: user.plantGrowthScore,
        plantStage: user.plantGrowthScore >= 80 ? 'blooming' :
                    user.plantGrowthScore >= 60 ? 'flowering' :
                    user.plantGrowthScore >= 40 ? 'growing' :
                    user.plantGrowthScore >= 20 ? 'sprout' : 'seed'
      }
    });
  } catch (error) {
    console.error('Get monthly stats error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// POST /api/plant/calculate - Calculate and update plant score (monthly-based)
router.post('/calculate', async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        error: 'User not found' 
      });
    }

    // Check if we need to reset for new month
    const today = new Date();
    const plantMonthStart = new Date(user.currentPlantMonth);
    const currentMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const plantMonth = new Date(plantMonthStart.getFullYear(), plantMonthStart.getMonth(), 1);
    
    // If we're in a new month, save previous month to history and reset
    if (currentMonth.getTime() !== plantMonth.getTime()) {
      // Save previous month to history
      if (user.plantGrowthScore > 0) {
        const prevMonthStart = new Date(plantMonthStart.getFullYear(), plantMonthStart.getMonth(), 1);
        const prevMonthEnd = new Date(plantMonthStart.getFullYear(), plantMonthStart.getMonth() + 1, 0);
        
        const prevMonthLogs = await DailyLog.find({
          userId,
          date: { $gte: prevMonthStart, $lte: prevMonthEnd }
        });
        
        let prevStage = 'seed';
        if (user.plantGrowthScore >= 80) prevStage = 'blooming';
        else if (user.plantGrowthScore >= 60) prevStage = 'flowering';
        else if (user.plantGrowthScore >= 40) prevStage = 'growing';
        else if (user.plantGrowthScore >= 20) prevStage = 'sprout';
        
        if (!user.plantHistory) user.plantHistory = [];
        user.plantHistory.push({
          month: prevMonthStart,
          score: user.plantGrowthScore,
          stage: prevStage,
          daysLogged: prevMonthLogs.length
        });
      }
      
      // Reset for new month
      user.currentPlantMonth = today;
      user.plantGrowthScore = 0;
      await user.save();
    }

    // Get first and last day of current month
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    
    // Get all logs for current month
    const monthlyLogs = await DailyLog.find({
      userId,
      date: {
        $gte: firstDayOfMonth,
        $lte: lastDayOfMonth
      }
    });

    if (monthlyLogs.length === 0) {
      return res.json({
        success: true,
        message: 'No logs for this month yet',
        data: {
          plantGrowthScore: user.plantGrowthScore,
          logsAnalyzed: 0
        }
      });
    }

    // FIXED: Truly incremental approach - score ALWAYS increases when logging
    const daysInMonth = lastDayOfMonth.getDate();
    const daysLogged = monthlyLogs.length;
    
    // Consistency score always increases with more logs (never decreases)
    const consistencyScore = Math.min(100, (daysLogged / daysInMonth) * 100);

    // Calculate effort: Each log adds a fixed amount based on quality
    // Minimum contribution per log is 1 point, maximum is 100 points
    let totalEffortContribution = 0;
    
    monthlyLogs.forEach(log => {
      // Energy: 1-5 scale, convert to 0-100
      const energyScore = (log.energy / 5) * 100;
      // Movement and nutrition are already 0-100
      const movementScore = log.movement;
      const nutritionScore = log.nutrition;
      
      // Each log contributes 1-100 points based on average quality
      const logEffort = (energyScore + movementScore + nutritionScore) / 3;
      
      // Ensure minimum 1 point per log (so even worst log adds something)
      totalEffortContribution += Math.max(1, logEffort);
    });

    // Effort score = total contribution / max possible (if all days logged perfectly)
    // This ensures it always increases as more logs are added
    const maxPossibleEffort = daysInMonth * 100; // Perfect month = all 100s
    const effortScore = maxPossibleEffort > 0 
      ? Math.min(100, (totalEffortContribution / maxPossibleEffort) * 100)
      : 0;

    // Growth score = 60% consistency + 40% effort
    const calculatedScore = (consistencyScore * 0.6) + (effortScore * 0.4);
    
    // CRITICAL FIX: Always ensure score increases
    // Add minimum 0.5 points per log to guarantee growth
    const guaranteedGrowth = daysLogged * 0.5;
    const newScore = Math.min(100, calculatedScore + guaranteedGrowth);
    
    // ABSOLUTE GUARANTEE: Score can NEVER decrease, only increase
    // If calculated score is somehow lower, keep the old score and add minimum increment
    if (newScore <= user.plantGrowthScore) {
      // This should never happen, but if it does, add minimum increment
      user.plantGrowthScore = Math.min(100, user.plantGrowthScore + 0.5);
    } else {
      user.plantGrowthScore = newScore;
    }
    
    await user.save();

    // Determine new plant stage
    let plantStage = 'seed';
    if (user.plantGrowthScore >= 80) {
      plantStage = 'blooming';
    } else if (user.plantGrowthScore >= 60) {
      plantStage = 'flowering';
    } else if (user.plantGrowthScore >= 40) {
      plantStage = 'growing';
    } else if (user.plantGrowthScore >= 20) {
      plantStage = 'sprout';
    }

    res.json({
      success: true,
      message: 'Plant score updated',
      data: {
        newScore: user.plantGrowthScore,
        plantStage,
        logsAnalyzed: daysLogged,
        daysInMonth,
        consistencyScore: Math.round(consistencyScore),
        effortScore: Math.round(effortScore)
      }
    });
  } catch (error) {
    console.error('Calculate plant score error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// POST /api/plant/reset-month - Reset plant for new month
router.post('/reset-month', async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        error: 'User not found' 
      });
    }

    // Reset plant month to today
    user.currentPlantMonth = new Date();
    user.plantGrowthScore = 0;
    
    await user.save();

    res.json({
      success: true,
      message: 'Plant month reset',
      data: {
        currentPlantMonth: user.currentPlantMonth,
        plantGrowthScore: user.plantGrowthScore
      }
    });
  } catch (error) {
    console.error('Reset plant month error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// GET /api/plant/history - Get all plant history
router.get('/history', async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        error: 'User not found' 
      });
    }

    res.json({
      success: true,
      data: {
        currentMonth: {
          month: user.currentPlantMonth,
          score: user.plantGrowthScore,
          stage: user.plantGrowthScore >= 80 ? 'blooming' :
                 user.plantGrowthScore >= 60 ? 'flowering' :
                 user.plantGrowthScore >= 40 ? 'growing' :
                 user.plantGrowthScore >= 20 ? 'sprout' : 'seed'
        },
        history: user.plantHistory || []
      }
    });
  } catch (error) {
    console.error('Get plant history error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

module.exports = router;