const express = require('express');
const router = express.Router();
const CycleData = require('../models/CycleData');
const User = require('../models/User');
const DailyLog = require('../models/DailyLog');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) : null;

// Mock AI responses for testing when API key is not set
function getMockCycleInsights(phase, daysSincePeriod, avgEnergy, avgMovement, avgNutrition) {
  const phaseNames = {
    period: 'Menstrual',
    follicular: 'Follicular',
    ovulation: 'Ovulation',
    luteal: 'Luteal'
  };

  const mockInsights = {
    period: {
      hormones: 'Estrogen and progesterone are at their lowest during your menstrual phase. Your body is focusing on renewal and shedding the uterine lining. This is a natural reset for your cycle.',
      energy: `Your energy is typically lower during this phase, which is completely normal. With your average energy at ${avgEnergy}/5, rest is productive. Many women find that gentle activities feel better than pushing through fatigue.`,
      nutrition: `Iron-rich foods are especially important now (spinach, lentils, lean red meat) to replenish what you're losing. Your nutrition tracking shows ${avgNutrition}% - consider adding more iron and magnesium-rich foods during this phase.`,
      movement: `Gentle movement like walking, stretching, or restorative yoga supports your body without draining energy. Your movement average is ${avgMovement}% - listen to your body and honor what feels right.`
    },
    follicular: {
      hormones: 'Estrogen is rising, preparing your body for ovulation. This hormonal shift often brings increased energy and a sense of renewal. You may notice feeling more optimistic and energetic.',
      energy: `Your energy is building during this phase! With an average of ${avgEnergy}/5, this is a great time for starting new projects or tackling tasks that require focus. Many women find this their most productive phase.`,
      nutrition: `Protein and healthy fats support hormone production during this phase. Include eggs, nuts, avocados, and whole grains. Your ${avgNutrition}% nutrition tracking shows you're on the right track - keep nourishing your body well.`,
      movement: `Moderate to high-intensity workouts often feel easier now. Your ${avgMovement}% movement average suggests you're staying active - take advantage of this natural energy boost!`
    },
    ovulation: {
      hormones: 'Estrogen peaks and LH surges during ovulation. You\'re at your most fertile and energetic. This hormonal peak often brings peak confidence and social energy.',
      energy: `Peak energy! This is typically your strongest phase. With ${avgEnergy}/5 average energy, you may feel confident, social, and ready to take on challenges. Many women feel most like themselves during ovulation.`,
      nutrition: `Complex carbs and antioxidants support peak performance. Think whole grains, berries, and colorful vegetables. Your ${avgNutrition}% nutrition shows good habits - fuel your body well during this high-energy phase.`,
      movement: `This is your strongest phase! High-intensity workouts often feel great now. Your ${avgMovement}% movement tracking suggests you're active - this is the perfect time to challenge yourself if that feels right.`
    },
    luteal: {
      hormones: 'Progesterone rises while estrogen drops. This hormonal shift can affect mood and energy. It\'s normal to feel more introspective and to need more rest as the phase progresses.',
      energy: `Energy gradually decreases during luteal phase, which is completely normal. Your ${avgEnergy}/5 average reflects this natural pattern. Focus on completing tasks rather than starting new ones. Rest is productive.`,
      nutrition: `Magnesium-rich foods (dark chocolate, almonds, leafy greens) can help with PMS symptoms. Your ${avgNutrition}% nutrition tracking is good - consider adding more magnesium and B vitamins during this phase.`,
      movement: `Moderate movement helps during luteal phase. Your ${avgMovement}% average shows you're staying active. Consider yoga, pilates, or gentle walks as energy wanes - movement still supports you, just at a different pace.`
    }
  };

  return mockInsights[phase] || mockInsights.period;
}

// POST /api/cycle/update - Log period start and update phase
router.post('/update', async (req, res) => {
  try {
    const { periodStartDate, notes } = req.body;
    const userId = req.user._id;

    if (!periodStartDate) {
      return res.status(400).json({ 
        success: false, 
        error: 'Period start date is required' 
      });
    }

    const startDate = new Date(periodStartDate);
    startDate.setHours(0, 0, 0, 0);

    // Create new cycle entry
    const cycleData = new CycleData({
      userId,
      periodStartDate: startDate,
      phase: 'period', // Always starts with period phase
      phaseStartDate: startDate,
      notes: notes || ''
    });

    await cycleData.save();

    res.status(201).json({ 
      success: true, 
      message: 'Cycle data logged',
      data: cycleData 
    });
  } catch (error) {
    console.error('Update cycle error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// GET /api/cycle/current - Get current cycle phase
router.get('/current', async (req, res) => {
  try {
    const userId = req.user._id;

    // Get the most recent cycle entry
    const currentCycle = await CycleData.findOne({ userId })
      .sort({ periodStartDate: -1 })
      .limit(1);

    if (!currentCycle) {
      return res.json({ 
        success: true, 
        message: 'No cycle data found',
        data: null 
      });
    }

    // Calculate current phase based on days since period started
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const daysSincePeriod = Math.floor(
      (today - currentCycle.periodStartDate) / (1000 * 60 * 60 * 24)
    );

    let currentPhase = 'period';
    let phaseDay = daysSincePeriod;

    // Phase 3 spec: Days 0-7, 8-14, 15-17, 18+
    if (daysSincePeriod >= 0 && daysSincePeriod <= 7) {
      currentPhase = 'period';
      phaseDay = daysSincePeriod + 1;
    } else if (daysSincePeriod > 7 && daysSincePeriod <= 14) {
      currentPhase = 'follicular';
      phaseDay = daysSincePeriod - 7;
    } else if (daysSincePeriod > 14 && daysSincePeriod <= 17) {
      currentPhase = 'ovulation';
      phaseDay = daysSincePeriod - 14;
    } else {
      // Day 18+
      currentPhase = 'luteal';
      phaseDay = daysSincePeriod - 17;
    }

    res.json({ 
      success: true, 
      data: {
        ...currentCycle.toObject(),
        calculatedPhase: currentPhase,
        daysSincePeriod,
        phaseDay,
        cycleDay: daysSincePeriod + 1
      }
    });
  } catch (error) {
    console.error('Get current cycle error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// GET /api/cycle/history - Get all cycle history
router.get('/history', async (req, res) => {
  try {
    const userId = req.user._id;
    const { limit } = req.query;

    let query = CycleData.find({ userId })
      .sort({ periodStartDate: -1 });

    // Optionally limit results
    if (limit) {
      query = query.limit(parseInt(limit));
    }

    const cycles = await query;

    // Calculate cycle lengths
    const cyclesWithLength = cycles.map((cycle, index) => {
      const cycleObj = cycle.toObject();
      
      // Calculate length if there's a next cycle
      if (index < cycles.length - 1) {
        const nextCycle = cycles[index + 1];
        const lengthInDays = Math.floor(
          (cycle.periodStartDate - nextCycle.periodStartDate) / (1000 * 60 * 60 * 24)
        );
        cycleObj.cycleLength = Math.abs(lengthInDays);
      } else {
        // For the most recent cycle, calculate days since start
        const today = new Date();
        const daysSinceStart = Math.floor(
          (today - cycle.periodStartDate) / (1000 * 60 * 60 * 24)
        );
        cycleObj.daysSinceStart = daysSinceStart;
      }
      
      return cycleObj;
    });

    // Calculate average cycle length
    const completedCycles = cyclesWithLength.filter(c => c.cycleLength);
    const averageLength = completedCycles.length > 0
      ? Math.round(
          completedCycles.reduce((sum, c) => sum + c.cycleLength, 0) / 
          completedCycles.length
        )
      : null;

    res.json({ 
      success: true, 
      count: cycles.length,
      averageCycleLength: averageLength,
      data: cyclesWithLength
    });
  } catch (error) {
    console.error('Get cycle history error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// GET /api/cycle/phase-info - Get information about cycle phases (for frontend UI)
router.get('/phase-info', async (req, res) => {
  try {
    const phaseInfo = {
      period: {
        name: 'Period',
        description: 'Your body is shedding the uterine lining. Energy may be lower, so rest and gentle movement are key.',
        color: '#E63946',
        days: '1-7'
      },
      follicular: {
        name: 'Follicular',
        description: 'Energy and mood tend to rise as estrogen increases. Great time for new projects and social activities.',
        color: '#F77F00',
        days: '8-14'
      },
      ovulation: {
        name: 'Ovulation',
        description: 'Peak energy and confidence. Your body is at its most fertile and you may feel most social and energetic.',
        color: '#06D6A0',
        days: '15-17'
      },
      luteal: {
        name: 'Luteal',
        description: 'Energy gradually decreases. Focus on completing tasks and preparing for rest. PMS symptoms may appear.',
        color: '#118AB2',
        days: '18-28'
      }
    };

    res.json({
      success: true,
      data: phaseInfo
    });
  } catch (error) {
    console.error('Get phase info error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// GET /api/cycle/daily-notification - Get personalized notification for a specific day
router.get('/daily-notification', async (req, res) => {
  try {
    const userId = req.user._id;
    const { date } = req.query; // Optional: YYYY-MM-DD format, defaults to today
    
    const targetDate = date ? new Date(date) : new Date();
    targetDate.setHours(0, 0, 0, 0);

    // Get current cycle
    const currentCycle = await CycleData.findOne({ userId })
      .sort({ periodStartDate: -1 })
      .limit(1);

    if (!currentCycle) {
      return res.json({
        success: true,
        data: {
          message: 'Log your period start to get personalized daily insights',
          phase: 'unknown',
          day: 0
        }
      });
    }

    // Calculate days since period
    const daysSincePeriod = Math.floor(
      (targetDate - currentCycle.periodStartDate) / (1000 * 60 * 60 * 24)
    );

    let phase = 'period';
    if (daysSincePeriod > 7 && daysSincePeriod <= 14) phase = 'follicular';
    else if (daysSincePeriod > 14 && daysSincePeriod <= 17) phase = 'ovulation';
    else if (daysSincePeriod > 17) phase = 'luteal';

    // Get user's recent data for personalized insights
    const sevenDaysAgo = new Date(targetDate);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const recentLogs = await DailyLog.find({
      userId,
      date: { $gte: sevenDaysAgo, $lte: targetDate }
    }).sort({ date: -1 });

    const avgEnergy = recentLogs.length > 0
      ? (recentLogs.reduce((sum, log) => sum + log.energy, 0) / recentLogs.length).toFixed(1)
      : 'N/A';
    const avgMovement = recentLogs.length > 0
      ? Math.round(recentLogs.reduce((sum, log) => sum + log.movement, 0) / recentLogs.length)
      : 'N/A';
    const avgNutrition = recentLogs.length > 0
      ? Math.round(recentLogs.reduce((sum, log) => sum + log.nutrition, 0) / recentLogs.length)
      : 'N/A';

    // Generate AI insights for this cycle phase
    const phaseNames = {
      period: 'Menstrual',
      follicular: 'Follicular',
      ovulation: 'Ovulation',
      luteal: 'Luteal'
    };

    let notification;
    
    // Use mock data if API key is not set, otherwise call Gemini
    if (!genAI || !process.env.GEMINI_API_KEY) {
      console.log('⚠️ GEMINI_API_KEY not set, using mock cycle insights');
      notification = getMockCycleInsights(phase, daysSincePeriod, avgEnergy, avgMovement, avgNutrition);
    } else {
      try {
        const prompt = `You are Lily, a warm and knowledgeable AI companion for "Bloom" - a perimenopause wellness app. Generate personalized daily insights for a woman in her ${phaseNames[phase]} phase (Day ${daysSincePeriod + 1} of cycle).

USER'S RECENT DATA (last 7 days):
- Average energy: ${avgEnergy}/5
- Average movement: ${avgMovement}%
- Average nutrition: ${avgNutrition}%

INSTRUCTIONS:
- Be warm, empathetic, and data-driven
- Reference their actual data when relevant
- Use phrases like "I see that..." or "Your data shows..."
- Be specific and actionable

Generate 4 brief, warm insights (2-3 sentences each) about:
1. HORMONES: What's happening hormonally in this phase and what to expect
2. ENERGY: What to expect energy-wise and how to support it (reference their ${avgEnergy}/5 average)
3. NUTRITION: Specific nutrition tips for this phase
4. MOVEMENT: Movement recommendations for this phase (reference their ${avgMovement}% average)

Format as JSON with keys: hormones, energy, nutrition, movement. Be warm, supportive, and specific.`;

        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const result = await model.generateContent({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 500,
          }
        });

        const response = await result.response;
        const aiText = response.text();
        
        // Try to parse JSON from response, fallback to structured text
        try {
          const jsonMatch = aiText.match(/```json\s*([\s\S]*?)\s*```/) || aiText.match(/\{[\s\S]*\}/);
          const jsonStr = jsonMatch ? jsonMatch[1] || jsonMatch[0] : aiText;
          notification = JSON.parse(jsonStr);
        } catch (e) {
          // Fallback: parse structured text response
          const lines = aiText.split('\n').filter(l => l.trim());
          notification = {
            hormones: lines.find(l => l.toLowerCase().includes('hormone')) || 'Your hormones are shifting in this phase.',
            energy: lines.find(l => l.toLowerCase().includes('energy')) || 'Your energy levels are typical for this phase.',
            nutrition: lines.find(l => l.toLowerCase().includes('nutrition') || l.toLowerCase().includes('food')) || 'Focus on nourishing foods that support this phase.',
            movement: lines.find(l => l.toLowerCase().includes('movement') || l.toLowerCase().includes('exercise')) || 'Gentle to moderate movement supports your body now.'
          };
        }
      } catch (error) {
        console.error('Gemini API error, using mock data:', error.message);
        notification = getMockCycleInsights(phase, daysSincePeriod, avgEnergy, avgMovement, avgNutrition);
      }
    }

    res.json({
      success: true,
      data: {
        date: targetDate,
        phase,
        cycleDay: daysSincePeriod + 1,
        ...notification
      }
    });
  } catch (error) {
    console.error('Get daily notification error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/cycle/reflection - Get personalized reflection for current phase
router.get('/reflection', async (req, res) => {
  try {
    const userId = req.user._id;

    // Get current cycle
    const currentCycle = await CycleData.findOne({ userId })
      .sort({ periodStartDate: -1 })
      .limit(1);

    if (!currentCycle) {
      return res.json({
        success: true,
        data: {
          reflection: 'Log your period start to get personalized reflections about your cycle phase.',
          phase: 'unknown',
          cycleDay: 0
        }
      });
    }

    // Calculate current phase
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const daysSincePeriod = Math.floor(
      (today - currentCycle.periodStartDate) / (1000 * 60 * 60 * 24)
    );

    let phase = 'period';
    if (daysSincePeriod > 7 && daysSincePeriod <= 14) phase = 'follicular';
    else if (daysSincePeriod > 14 && daysSincePeriod <= 17) phase = 'ovulation';
    else if (daysSincePeriod > 17) phase = 'luteal';

    // Get user's recent data for personalized reflection
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentLogs = await DailyLog.find({
      userId,
      date: { $gte: thirtyDaysAgo }
    }).sort({ date: -1 });

    // Calculate phase-specific averages
    const phaseLogs = recentLogs.filter(log => {
      const logDate = new Date(log.date);
      const logDaysSince = Math.floor(
        (logDate - currentCycle.periodStartDate) / (1000 * 60 * 60 * 24)
      );
      let logPhase = 'period';
      if (logDaysSince > 7 && logDaysSince <= 14) logPhase = 'follicular';
      else if (logDaysSince > 14 && logDaysSince <= 17) logPhase = 'ovulation';
      else if (logDaysSince > 17) logPhase = 'luteal';
      return logPhase === phase;
    });

    const avgEnergy = phaseLogs.length > 0
      ? (phaseLogs.reduce((sum, log) => sum + log.energy, 0) / phaseLogs.length).toFixed(1)
      : 'N/A';
    const avgMovement = phaseLogs.length > 0
      ? Math.round(phaseLogs.reduce((sum, log) => sum + log.movement, 0) / phaseLogs.length)
      : 'N/A';
    const avgNutrition = phaseLogs.length > 0
      ? Math.round(phaseLogs.reduce((sum, log) => sum + log.nutrition, 0) / phaseLogs.length)
      : 'N/A';

    const phaseNames = {
      period: 'Menstrual',
      follicular: 'Follicular',
      ovulation: 'Ovulation',
      luteal: 'Luteal'
    };

    let reflection;
    
    if (!genAI || !process.env.GEMINI_API_KEY) {
      // Mock reflection
      const mockReflections = {
        period: `You're in your Menstrual phase (Day ${daysSincePeriod + 1}). This is a time for rest and renewal. Your body is doing important work, and it's completely normal to feel lower energy. With your average energy at ${avgEnergy}/5 in this phase, honor your need for rest. Many women find that gentle self-care during this time actually supports their overall wellness throughout the month.`,
        follicular: `You're in your Follicular phase (Day ${daysSincePeriod + 1}). Your energy is building as estrogen rises! This is often a great time for new projects and activities. Your average energy of ${avgEnergy}/5 in this phase shows you're experiencing the natural energy boost that comes with rising hormones. Many women feel more optimistic and productive during this phase.`,
        ovulation: `You're in your Ovulation phase (Day ${daysSincePeriod + 1}). This is typically your peak energy phase! You may feel most confident, social, and energetic now. Your average energy of ${avgEnergy}/5 reflects this natural peak. Many women feel most like themselves during ovulation - take advantage of this high-energy window.`,
        luteal: `You're in your Luteal phase (Day ${daysSincePeriod + 1}). Energy may gradually decrease as progesterone rises, which is completely normal. Your average energy of ${avgEnergy}/5 in this phase reflects this natural pattern. Focus on completing tasks and preparing for rest. Many women find that honoring this energy shift supports their overall wellness.`
      };
      reflection = mockReflections[phase] || mockReflections.period;
    } else {
      try {
        const prompt = `You are Lily, a warm and knowledgeable AI companion for "Bloom" - a perimenopause wellness app. Generate a personalized reflection (3-4 sentences) for a woman in her ${phaseNames[phase]} phase (Day ${daysSincePeriod + 1} of cycle).

USER'S DATA IN THIS PHASE:
- Average energy: ${avgEnergy}/5
- Average movement: ${avgMovement}%
- Average nutrition: ${avgNutrition}%
- Days logged in this phase: ${phaseLogs.length}

INSTRUCTIONS:
- Be warm, empathetic, and data-driven
- Reference their actual data: "I see that your energy is ${avgEnergy}/5 in this phase..."
- Use phrases like "Your data shows..." or "I notice that..."
- Help them understand what's normal for this phase and validate their experience
- Connect patterns to cycle science when relevant

Generate a reflection that helps them understand their patterns in this phase and feel validated.`;

        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const result = await model.generateContent({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 250,
          }
        });

        reflection = result.response.text().trim();
      } catch (error) {
        console.error('Gemini API error, using mock reflection:', error.message);
        const mockReflections = {
          period: `You're in your Menstrual phase. This is a time for rest and renewal. Your body is doing important work.`,
          follicular: `You're in your Follicular phase. Your energy is building as estrogen rises!`,
          ovulation: `You're in your Ovulation phase. This is typically your peak energy phase!`,
          luteal: `You're in your Luteal phase. Energy may gradually decrease, which is completely normal.`
        };
        reflection = mockReflections[phase] || mockReflections.period;
      }
    }

    res.json({
      success: true,
      data: {
        reflection,
        phase,
        cycleDay: daysSincePeriod + 1
      }
    });
  } catch (error) {
    console.error('Get reflection error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;