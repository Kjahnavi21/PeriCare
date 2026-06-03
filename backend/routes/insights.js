const express = require('express');
const router = express.Router();
const DailyLog = require('../models/DailyLog');
const CycleData = require('../models/CycleData');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) : null;

// Helper function to format symptom names (brainFog -> brain fog)
const formatSymptomName = (name) => {
  return name
    .replace(/([A-Z])/g, ' $1') // adds space before capital letters
    .toLowerCase()
    .trim();
};

// Reflection lenses for variation
const reflectionLenses = [
  'self-trust',
  'body awareness',
  'energy boundaries',
  'rest vs effort',
  'emotional patterns',
  'consistency over perfection',
  'listening to your body',
  'honoring your needs'
];

// Helper function to build movement patterns - ENHANCED with specific pattern detection
function buildMovementPatterns({ logs, phaseMovementData, energyCorrelation, moodCorrelation, sleepCorrelation, avgMovement, trend, earlierAvg, recentAvg }) {
  const consistency = logs.length >= 20 ? 'high' : logs.length >= 10 ? 'moderate' : 'low';
  
  // Extract specific patterns from correlations
  let energyPattern = null;
  if (energyCorrelation !== 'No clear pattern') {
    const match = energyCorrelation.match(/(\d+)%.*?(\d+)%/);
    if (match) {
      const high = parseInt(match[1]);
      const low = parseInt(match[2]);
      const diff = Math.abs(high - low);
      if (diff >= 15) {
        energyPattern = `Movement is ${diff}% higher on high-energy days (${high}% vs ${low}%)`;
      }
    } else {
      energyPattern = energyCorrelation;
    }
  }
  
  let sleepPattern = null;
  if (sleepCorrelation !== 'No clear pattern') {
    const match = sleepCorrelation.match(/(\d+)%.*?(\d+)%/);
    if (match) {
      const good = parseInt(match[1]);
      const poor = parseInt(match[2]);
      const diff = Math.abs(good - poor);
      if (diff >= 15) {
        sleepPattern = `Movement is ${diff}% higher after 7+ hours of sleep (${good}% vs ${poor}%)`;
      }
    } else {
      sleepPattern = sleepCorrelation;
    }
  }
  
  let moodPattern = null;
  if (moodCorrelation !== 'No clear pattern') {
    const match = moodCorrelation.match(/"([^"]+)".*?(\d+)%.*?"([^"]+)".*?(\d+)%/);
    if (match) {
      const bestMood = match[1];
      const bestAvg = parseInt(match[2]);
      const worstMood = match[3];
      const worstAvg = parseInt(match[4]);
      const diff = Math.abs(bestAvg - worstAvg);
      if (diff >= 15) {
        moodPattern = `${bestMood} mood days show ${diff}% more movement than ${worstMood} days (${bestAvg}% vs ${worstAvg}%)`;
      }
    } else {
      moodPattern = moodCorrelation;
    }
  }
  
  // Phase-specific patterns with percentages
  let phasePattern = null;
  let mostSupportivePhase = null;
  let challengePhase = null;
  if (Object.keys(phaseMovementData).length >= 2) {
    const sorted = Object.entries(phaseMovementData).sort((a, b) => b[1].avg - a[1].avg);
    mostSupportivePhase = sorted[0]?.[0] || null;
    challengePhase = sorted[sorted.length - 1]?.[0] || null;
    
    if (mostSupportivePhase && challengePhase) {
      const high = sorted[0][1].avg;
      const low = sorted[sorted.length - 1][1].avg;
      const diff = high - low;
      if (diff >= 10) {
        phasePattern = `Movement is ${diff}% higher during ${mostSupportivePhase} phase (${high}%) compared to ${challengePhase} phase (${low}%)`;
      }
    }
  }
  
  // Trend analysis
  let trendPattern = null;
  if (trend === 'improving' && earlierAvg && recentAvg) {
    const improvement = recentAvg - earlierAvg;
    if (improvement >= 5) {
      trendPattern = `Movement has improved by ${improvement}% over recent weeks (${earlierAvg}% → ${recentAvg}%)`;
    }
  } else if (trend === 'declining' && earlierAvg && recentAvg) {
    const decline = earlierAvg - recentAvg;
    if (decline >= 5) {
      trendPattern = `Movement decreased by ${decline}% recently (${earlierAvg}% → ${recentAvg}%)`;
    }
  }
  
  return {
    consistency,
    energyMovementLink: energyPattern,
    sleepImpact: sleepPattern,
    moodConnection: moodPattern,
    phaseSensitivity: Object.keys(phaseMovementData).length >= 2 
      ? 'movement changes noticeably by cycle phase'
      : 'movement stays fairly steady across phases',
    phasePattern: phasePattern,
    mostSupportivePhase: mostSupportivePhase,
    challengePhase: challengePhase,
    trend: trend,
    trendPattern: trendPattern,
    average: avgMovement
  };
}

// Helper function to build nutrition patterns
function buildNutritionPatterns({ logs, phaseNutritionData, nutritionEnergyPattern, nutritionMoodPattern, nutritionSleepPattern, avgNutrition, trend }) {
  const consistency = logs.length >= 20 ? 'high' : logs.length >= 10 ? 'moderate' : 'low';
  
  return {
    consistency,
    energyLink: nutritionEnergyPattern !== 'No clear pattern' ? nutritionEnergyPattern : null,
    moodConnection: nutritionMoodPattern !== 'No clear pattern' ? nutritionMoodPattern : null,
    sleepImpact: nutritionSleepPattern !== 'No clear pattern' ? nutritionSleepPattern : null,
    phaseSensitivity: Object.keys(phaseNutritionData).length >= 2
      ? 'nutrition changes noticeably by cycle phase'
      : 'nutrition stays fairly steady across phases',
    mostSupportivePhase: Object.keys(phaseNutritionData).length > 0
      ? Object.entries(phaseNutritionData).sort((a, b) => b[1].avg - a[1].avg)[0]?.[0] || null
      : null,
    challengePhase: Object.keys(phaseNutritionData).length > 0
      ? Object.entries(phaseNutritionData).sort((a, b) => a[1].avg - b[1].avg)[0]?.[0] || null
      : null,
    trend: trend,
    average: avgNutrition
  };
}

// Helper function to build cycle patterns
function buildCyclePatterns({ allPhaseData, cycleLengthPattern, currentPhase, avgEnergy }) {
  return {
    phaseVariation: Object.keys(allPhaseData).length >= 2
      ? 'clear differences between cycle phases'
      : 'limited phase-specific data',
    mostEnergeticPhase: Object.keys(allPhaseData).length > 0
      ? Object.entries(allPhaseData).sort((a, b) => parseFloat(b[1].energy) - parseFloat(a[1].energy))[0]?.[0] || null
      : null,
    mostRestfulPhase: Object.keys(allPhaseData).length > 0
      ? Object.entries(allPhaseData).sort((a, b) => parseFloat(a[1].energy) - parseFloat(b[1].energy))[0]?.[0] || null
      : null,
    cycleStability: cycleLengthPattern ? 'tracking multiple cycles' : 'early in tracking',
    currentPhaseEnergy: avgEnergy,
    currentPhase: currentPhase
  };
}

// Helper function to build symptom patterns
function buildSymptomPatterns({ topSymptoms, symptomPhaseData, symptomMoodPattern, symptomSleepPattern, sleepSymptomPattern, phase }) {
  return {
    topSymptom: topSymptoms.length > 0 ? topSymptoms[0].name : null,
    symptomCount: topSymptoms.length,
    phaseConnection: topSymptoms.length > 0 && symptomPhaseData[topSymptoms[0].name]
      ? `symptoms appear more in certain phases`
      : 'no clear phase pattern yet',
    moodLink: symptomMoodPattern !== 'No clear pattern' ? symptomMoodPattern : null,
    sleepLink: symptomSleepPattern !== 'No clear pattern' ? symptomSleepPattern : null,
    poorSleepConnection: sleepSymptomPattern !== 'No specific sleep-symptom correlation found yet.' ? sleepSymptomPattern : null,
    currentPhase: phase
  };
}

// Mock AI responses for testing when API key is not set
function getMockInsight(type, data) {
  const { average, trend, phase, cycleDay, topSymptoms } = data;
  
  const mockInsights = {
    movement: `Your movement patterns show an average of ${average}% with a ${trend} trend. ${trend === 'improving' ? 'Great progress!' : trend === 'declining' ? 'This is normal - listen to your body and honor rest when needed.' : 'You\'re maintaining consistency, which is wonderful.'} Movement supports your overall wellness, so keep doing what feels good for your body.`,
    nutrition: `Your nutrition tracking shows ${average}% with a ${trend} trend. ${trend === 'improving' ? 'You\'re making great choices!' : trend === 'declining' ? 'Remember that nutrition is about nourishment, not perfection.' : 'You\'re maintaining good habits.'} Focus on foods that make you feel energized and supported.`,
    cycle: `You're in your ${phase} phase (Day ${cycleDay} of your cycle). ${phase === 'Period' ? 'During your menstrual phase, rest and gentle self-care are especially important.' : phase === 'Follicular' ? 'Your energy is building - this is a great time for new projects and activities.' : phase === 'Ovulation' ? 'You\'re at peak energy! This is typically your strongest and most confident phase.' : 'Energy may gradually decrease - focus on completing tasks and preparing for rest.'} This phase is a natural part of your cycle.`,
    symptoms: `${topSymptoms && topSymptoms.length > 0 ? `You've been tracking ${topSymptoms.join(', ')}.` : 'You haven\'t logged symptoms yet, but that\'s okay.'} ${topSymptoms && topSymptoms.length > 0 ? 'These experiences are common and valid. Tracking helps you notice patterns over time.' : 'When you\'re ready, tracking symptoms can help you understand your body better.'} Remember, what you're experiencing is real and important.`
  };
  
  return mockInsights[type] || 'Insight data is being processed.';
}

// Helper function to load user data
async function loadUserData(userId) {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const logs = await DailyLog.find({
    userId,
    date: { $gte: thirtyDaysAgo }
  }).sort({ date: -1 });

  const currentCycle = await CycleData.findOne({ userId })
    .sort({ periodStartDate: -1 })
    .limit(1);

  return { logs, currentCycle };
}

// GET /api/insights/movement - Get AI insights about movement patterns
router.get('/movement', async (req, res) => {
  try {
    const userId = req.user._id;
    const { logs, currentCycle } = await loadUserData(userId);

    // Get cycle phase if available (needed for both cases)
    let phase = 'unknown';
    if (currentCycle) {
      const daysSincePeriod = Math.floor(
        (new Date() - currentCycle.periodStartDate) / (1000 * 60 * 60 * 24)
      );
      if (daysSincePeriod >= 0 && daysSincePeriod <= 7) phase = 'period';
      else if (daysSincePeriod > 7 && daysSincePeriod <= 14) phase = 'follicular';
      else if (daysSincePeriod > 14 && daysSincePeriod <= 17) phase = 'ovulation';
      else if (daysSincePeriod > 17) phase = 'luteal';
    }

    // Use default values if no logs
    const avgMovement = logs.length > 0
      ? Math.round(logs.reduce((sum, log) => sum + log.movement, 0) / logs.length)
      : 65; // Default average for demo
    const recentAvg = logs.length > 0 && logs.slice(0, 7).length > 0
      ? Math.round(logs.slice(0, 7).reduce((sum, log) => sum + log.movement, 0) / logs.slice(0, 7).length)
      : avgMovement;
    const earlierAvg = logs.length > 0 && logs.slice(7, 14).length > 0
      ? Math.round(logs.slice(7, 14).reduce((sum, log) => sum + log.movement, 0) / logs.slice(7, 14).length)
      : avgMovement;
    
    const trend = recentAvg > earlierAvg ? 'improving' : recentAvg < earlierAvg ? 'declining' : 'stable';
    
    if (logs.length === 0) {
      // Return mock insight even with no data
      const insight = !genAI || !process.env.GEMINI_API_KEY
        ? getMockInsight('movement', { average: avgMovement, trend, phase, cycleDay: 0, topSymptoms: [] })
        : 'Start logging your movement to get personalized insights!';
      
      return res.json({
        success: true,
        data: {
          insight,
          average: avgMovement,
          trend
        }
      });
    }

    // Calculate phase-specific movement patterns
    const phaseMovementData = {};
    if (currentCycle) {
      ['period', 'follicular', 'ovulation', 'luteal'].forEach(p => {
        const phaseLogs = logs.filter(log => {
          const logDate = new Date(log.date);
          const logDaysSince = Math.floor(
            (logDate - currentCycle.periodStartDate) / (1000 * 60 * 60 * 24)
          );
          let logPhase = 'period';
          if (logDaysSince > 7 && logDaysSince <= 14) logPhase = 'follicular';
          else if (logDaysSince > 14 && logDaysSince <= 17) logPhase = 'ovulation';
          else if (logDaysSince > 17) logPhase = 'luteal';
          return logPhase === p;
        });
        if (phaseLogs.length > 0) {
          phaseMovementData[p] = {
            avg: Math.round(phaseLogs.reduce((sum, log) => sum + log.movement, 0) / phaseLogs.length),
            count: phaseLogs.length
          };
        }
      });
    }

    // Calculate correlations with energy, mood, and sleep
    const movementEnergyPairs = logs.filter(log => log.energy !== undefined && log.movement !== undefined);
    let energyCorrelation = 'No clear pattern';
    if (movementEnergyPairs.length > 5) {
      const highEnergyDays = movementEnergyPairs.filter(log => log.energy >= 4);
      const lowEnergyDays = movementEnergyPairs.filter(log => log.energy <= 2);
      if (highEnergyDays.length > 0 && lowEnergyDays.length > 0) {
        const highEnergyMovement = Math.round(highEnergyDays.reduce((sum, log) => sum + log.movement, 0) / highEnergyDays.length);
        const lowEnergyMovement = Math.round(lowEnergyDays.reduce((sum, log) => sum + log.movement, 0) / lowEnergyDays.length);
        if (highEnergyMovement > lowEnergyMovement + 10) {
          energyCorrelation = `Higher energy days (${highEnergyMovement}%) tend to have more movement than lower energy days (${lowEnergyMovement}%)`;
        } else if (lowEnergyMovement > highEnergyMovement + 10) {
          energyCorrelation = `Lower energy days (${lowEnergyMovement}%) actually show more movement than higher energy days (${highEnergyMovement}%)`;
        }
      }
    }

    // Movement-Mood correlation
    const movementMoodPairs = logs.filter(log => log.mood && log.movement !== undefined);
    let moodCorrelation = 'No clear pattern';
    if (movementMoodPairs.length > 5) {
      const moodGroups = {};
      movementMoodPairs.forEach(log => {
        if (!moodGroups[log.mood]) moodGroups[log.mood] = [];
        moodGroups[log.mood].push(log.movement);
      });
      const moodAverages = Object.entries(moodGroups)
        .map(([mood, movements]) => ({
          mood,
          avg: Math.round(movements.reduce((sum, m) => sum + m, 0) / movements.length),
          count: movements.length
        }))
        .filter(m => m.count >= 2)
        .sort((a, b) => b.avg - a.avg);
      
      if (moodAverages.length >= 2) {
        const bestMood = moodAverages[0];
        const worstMood = moodAverages[moodAverages.length - 1];
        if (bestMood.avg > worstMood.avg + 10) {
          moodCorrelation = `Days with "${bestMood.mood}" mood average ${bestMood.avg}% movement, while "${worstMood.mood}" days average ${worstMood.avg}%`;
        }
      }
    }

    // Movement-Sleep correlation
    const movementSleepPairs = logs.filter(log => log.sleepHours !== undefined && log.movement !== undefined);
    let sleepCorrelation = 'No clear pattern';
    if (movementSleepPairs.length > 5) {
      const goodSleepDays = movementSleepPairs.filter(log => log.sleepHours >= 7);
      const poorSleepDays = movementSleepPairs.filter(log => log.sleepHours < 6);
      if (goodSleepDays.length > 0 && poorSleepDays.length > 0) {
        const goodSleepMovement = Math.round(goodSleepDays.reduce((sum, log) => sum + log.movement, 0) / goodSleepDays.length);
        const poorSleepMovement = Math.round(poorSleepDays.reduce((sum, log) => sum + log.movement, 0) / poorSleepDays.length);
        if (Math.abs(goodSleepMovement - poorSleepMovement) > 10) {
          sleepCorrelation = `Days with 7+ hours sleep average ${goodSleepMovement}% movement, while days with <6 hours average ${poorSleepMovement}%`;
        }
      }
    }

    let insight;
    
    if (!genAI || !process.env.GEMINI_API_KEY) {
      console.log('⚠️ GEMINI_API_KEY not set, using mock movement insight');
      insight = getMockInsight('movement', { average: avgMovement, trend, phase, cycleDay: 0, topSymptoms: [] });
    } else {
      try {
        // Build pattern summary (deterministic analysis)
        const patterns = buildMovementPatterns({
          logs,
          phaseMovementData,
          energyCorrelation,
          moodCorrelation,
          sleepCorrelation,
          avgMovement,
          trend,
          earlierAvg,
          recentAvg
        });
        
        // Random reflection lens for variation
        const reflectionLens = reflectionLenses[Math.floor(Math.random() * reflectionLenses.length)];

        const prompt = `You are Lily — a warm, emotionally intelligent companion inside a wellness app.

You are reflecting on the user's movement patterns.
This is NOT a report or summary.
This is a personal reflection, like something you'd say to a friend.

Here are the patterns you've noticed (already analyzed for you):

PATTERNS (already analyzed - reflect on these):
- Logging consistency: ${patterns.consistency}
${patterns.energyMovementLink ? `- Energy connection: ${patterns.energyMovementLink}` : '- Energy connection: no strong link yet'}
${patterns.sleepImpact ? `- Sleep connection: ${patterns.sleepImpact}` : '- Sleep connection: still emerging'}
${patterns.moodConnection ? `- Mood connection: ${patterns.moodConnection}` : '- Mood connection: not clear yet'}
${patterns.phasePattern ? `- Phase pattern: ${patterns.phasePattern}` : `- Cycle sensitivity: ${patterns.phaseSensitivity}`}
${patterns.trendPattern ? `- Recent trend: ${patterns.trendPattern}` : `- Overall trend: ${patterns.trend}`}
${patterns.mostSupportivePhase ? `- Best movement phase: ${patterns.mostSupportivePhase}` : ''}
${patterns.challengePhase ? `- Lower movement phase: ${patterns.challengePhase}` : ''}

Reflection lens for this month: ${reflectionLens}
Let this subtly influence the tone.

RULES:
- Write 5–6 short, natural sentences
- REFERENCE THE SPECIFIC PATTERNS ABOVE - mention them naturally (e.g., "I notice that when you sleep better, you move more" or "Your movement is higher during ovulation phase")
- Do NOT just list data - connect the patterns meaningfully
- Do NOT sound instructional or clinical
- Focus on what the patterns reveal about their body and habits
- Make this reflection feel different from last month
- It's okay to leave things open-ended or curious

Write Lily's reflection now.`;

        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const result = await model.generateContent({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 1.0,
            maxOutputTokens: 400,
          }
        });

        insight = result.response.text().trim();
      } catch (error) {
        console.error('Gemini API error, using mock data:', error.message);
        insight = getMockInsight('movement', { average: avgMovement, trend, phase, cycleDay: 0, topSymptoms: [] });
      }
    }

    res.json({
      success: true,
      data: {
        insight,
        average: avgMovement,
        trend
      }
    });
  } catch (error) {
    console.error('Movement insights error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/insights/nutrition - Get AI insights about nutrition patterns
router.get('/nutrition', async (req, res) => {
  try {
    const userId = req.user._id;
    const { logs, currentCycle } = await loadUserData(userId);

    // Get cycle phase if available (needed for both cases)
    let phase = 'unknown';
    if (currentCycle) {
      const daysSincePeriod = Math.floor(
        (new Date() - currentCycle.periodStartDate) / (1000 * 60 * 60 * 24)
      );
      if (daysSincePeriod >= 0 && daysSincePeriod <= 7) phase = 'period';
      else if (daysSincePeriod > 7 && daysSincePeriod <= 14) phase = 'follicular';
      else if (daysSincePeriod > 14 && daysSincePeriod <= 17) phase = 'ovulation';
      else if (daysSincePeriod > 17) phase = 'luteal';
    }

    // Use default values if no logs
    const avgNutrition = logs.length > 0
      ? Math.round(logs.reduce((sum, log) => sum + log.nutrition, 0) / logs.length)
      : 72; // Default average for demo
    const recentAvg = logs.length > 0 && logs.slice(0, 7).length > 0
      ? Math.round(logs.slice(0, 7).reduce((sum, log) => sum + log.nutrition, 0) / logs.slice(0, 7).length)
      : avgNutrition;
    const earlierAvg = logs.length > 0 && logs.slice(7, 14).length > 0
      ? Math.round(logs.slice(7, 14).reduce((sum, log) => sum + log.nutrition, 0) / logs.slice(7, 14).length)
      : avgNutrition;
    
    const trend = recentAvg > earlierAvg ? 'improving' : recentAvg < earlierAvg ? 'declining' : 'stable';
    
    if (logs.length === 0) {
      // Return mock insight even with no data
      const insight = !genAI || !process.env.GEMINI_API_KEY
        ? getMockInsight('nutrition', { average: avgNutrition, trend, phase, cycleDay: 0, topSymptoms: [] })
        : 'Start logging your nutrition to get personalized insights!';
      
      return res.json({
        success: true,
        data: {
          insight,
          average: avgNutrition,
          trend
        }
      });
    }
    if (currentCycle) {
      const daysSincePeriod = Math.floor(
        (new Date() - currentCycle.periodStartDate) / (1000 * 60 * 60 * 24)
      );
      if (daysSincePeriod >= 0 && daysSincePeriod <= 7) phase = 'period';
      else if (daysSincePeriod > 7 && daysSincePeriod <= 14) phase = 'follicular';
      else if (daysSincePeriod > 14 && daysSincePeriod <= 17) phase = 'ovulation';
      else if (daysSincePeriod > 17) phase = 'luteal';
    }

    // Calculate phase-specific nutrition patterns
    const phaseNutritionData = {};
    if (currentCycle) {
      ['period', 'follicular', 'ovulation', 'luteal'].forEach(p => {
        const phaseLogs = logs.filter(log => {
          const logDate = new Date(log.date);
          const logDaysSince = Math.floor(
            (logDate - currentCycle.periodStartDate) / (1000 * 60 * 60 * 24)
          );
          let logPhase = 'period';
          if (logDaysSince > 7 && logDaysSince <= 14) logPhase = 'follicular';
          else if (logDaysSince > 14 && logDaysSince <= 17) logPhase = 'ovulation';
          else if (logDaysSince > 17) logPhase = 'luteal';
          return logPhase === p;
        });
        if (phaseLogs.length > 0) {
          phaseNutritionData[p] = {
            avg: Math.round(phaseLogs.reduce((sum, log) => sum + log.nutrition, 0) / phaseLogs.length),
            count: phaseLogs.length
          };
        }
      });
    }

    // Calculate correlations with energy, mood, and sleep
    const nutritionEnergyPairs = logs.filter(log => log.energy !== undefined && log.nutrition !== undefined);
    let nutritionEnergyPattern = 'No clear pattern';
    if (nutritionEnergyPairs.length > 5) {
      const highNutritionDays = nutritionEnergyPairs.filter(log => log.nutrition >= 80);
      const lowNutritionDays = nutritionEnergyPairs.filter(log => log.nutrition <= 50);
      if (highNutritionDays.length > 0 && lowNutritionDays.length > 0) {
        const highNutritionEnergy = (highNutritionDays.reduce((sum, log) => sum + log.energy, 0) / highNutritionDays.length).toFixed(1);
        const lowNutritionEnergy = (lowNutritionDays.reduce((sum, log) => sum + log.energy, 0) / lowNutritionDays.length).toFixed(1);
        if (parseFloat(highNutritionEnergy) > parseFloat(lowNutritionEnergy) + 0.5) {
          nutritionEnergyPattern = `Days with better nutrition (${highNutritionEnergy}/5 energy) show higher energy than days with lower nutrition (${lowNutritionEnergy}/5 energy)`;
        }
      }
    }

    // Nutrition-Mood correlation
    const nutritionMoodPairs = logs.filter(log => log.mood && log.nutrition !== undefined);
    let nutritionMoodPattern = 'No clear pattern';
    if (nutritionMoodPairs.length > 5) {
      const highNutritionDays = nutritionMoodPairs.filter(log => log.nutrition >= 80);
      const lowNutritionDays = nutritionMoodPairs.filter(log => log.nutrition <= 50);
      if (highNutritionDays.length > 0 && lowNutritionDays.length > 0) {
        const highNutritionMoods = highNutritionDays.map(log => log.mood);
        const lowNutritionMoods = lowNutritionDays.map(log => log.mood);
        const highNutritionMoodCounts = {};
        const lowNutritionMoodCounts = {};
        highNutritionMoods.forEach(m => highNutritionMoodCounts[m] = (highNutritionMoodCounts[m] || 0) + 1);
        lowNutritionMoods.forEach(m => lowNutritionMoodCounts[m] = (lowNutritionMoodCounts[m] || 0) + 1);
        const topHighMood = Object.entries(highNutritionMoodCounts).sort((a, b) => b[1] - a[1])[0];
        const topLowMood = Object.entries(lowNutritionMoodCounts).sort((a, b) => b[1] - a[1])[0];
        if (topHighMood && topLowMood && topHighMood[0] !== topLowMood[0]) {
          nutritionMoodPattern = `Days with better nutrition (≥80%) most commonly have "${topHighMood[0]}" mood, while lower nutrition days (≤50%) tend toward "${topLowMood[0]}" mood`;
        }
      }
    }

    // Nutrition-Sleep correlation
    const nutritionSleepPairs = logs.filter(log => log.sleepHours !== undefined && log.nutrition !== undefined);
    let nutritionSleepPattern = 'No clear pattern';
    if (nutritionSleepPairs.length > 5) {
      const highNutritionDays = nutritionSleepPairs.filter(log => log.nutrition >= 80);
      const lowNutritionDays = nutritionSleepPairs.filter(log => log.nutrition <= 50);
      if (highNutritionDays.length > 0 && lowNutritionDays.length > 0) {
        const highNutritionSleep = (highNutritionDays.reduce((sum, log) => sum + log.sleepHours, 0) / highNutritionDays.length).toFixed(1);
        const lowNutritionSleep = (lowNutritionDays.reduce((sum, log) => sum + log.sleepHours, 0) / lowNutritionDays.length).toFixed(1);
        if (Math.abs(parseFloat(highNutritionSleep) - parseFloat(lowNutritionSleep)) > 0.5) {
          nutritionSleepPattern = `Days with better nutrition (≥80%) average ${highNutritionSleep} hours sleep, while lower nutrition days (≤50%) average ${lowNutritionSleep} hours`;
        }
      }
    }

    let insight;
    
    if (!genAI || !process.env.GEMINI_API_KEY) {
      console.log('⚠️ GEMINI_API_KEY not set, using mock nutrition insight');
      insight = getMockInsight('nutrition', { average: avgNutrition, trend, phase, cycleDay: 0, topSymptoms: [] });
    } else {
      try {
        const phaseDataText = Object.keys(phaseNutritionData).length > 0
          ? Object.entries(phaseNutritionData).map(([p, data]) => `- ${p}: ${data.avg}% (${data.count} days)`).join('\n')
          : 'Not enough phase-specific data';

        // Build pattern summary
        const patterns = buildNutritionPatterns({
          logs,
          phaseNutritionData,
          nutritionEnergyPattern,
          nutritionMoodPattern,
          nutritionSleepPattern,
          avgNutrition,
          trend
        });
        
        const reflectionLens = reflectionLenses[Math.floor(Math.random() * reflectionLenses.length)];

        const prompt = `You are Lily — a warm, emotionally intelligent companion inside a wellness app.

You are reflecting on the user's nutrition patterns.
This is NOT a report or summary.
This is a personal reflection, like something you'd say to a friend.

Here are the patterns you've noticed (already analyzed for you):

PATTERNS (already analyzed - reflect on these):
- Logging consistency: ${patterns.consistency}
${patterns.energyLink ? `- Energy connection: ${patterns.energyLink}` : '- Energy connection: no strong link yet'}
${patterns.moodConnection ? `- Mood connection: ${patterns.moodConnection}` : '- Mood connection: not clear yet'}
${patterns.sleepImpact ? `- Sleep connection: ${patterns.sleepImpact}` : '- Sleep connection: still emerging'}
${patterns.phasePattern ? `- Phase pattern: ${patterns.phasePattern}` : `- Cycle sensitivity: ${patterns.phaseSensitivity}`}
${patterns.trendPattern ? `- Recent trend: ${patterns.trendPattern}` : `- Overall trend: ${patterns.trend}`}
${patterns.mostSupportivePhase ? `- Best nutrition phase: ${patterns.mostSupportivePhase}` : ''}
${patterns.challengePhase ? `- Lower nutrition phase: ${patterns.challengePhase}` : ''}

Reflection lens for this month: ${reflectionLens}
Let this subtly influence the tone.

RULES:
- Write 5–6 short, natural sentences
- REFERENCE THE SPECIFIC PATTERNS ABOVE - mention them naturally (e.g., "I notice that when you sleep better, you move more" or "Your movement is higher during ovulation phase")
- Do NOT just list data - connect the patterns meaningfully
- Do NOT sound instructional or clinical
- Focus on what the patterns reveal about their body and habits
- Make this reflection feel different from last month
- It's okay to leave things open-ended or curious

Write Lily's reflection now.`;

        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const result = await model.generateContent({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 1.0,
            maxOutputTokens: 400,
          }
        });

        insight = result.response.text().trim();
      } catch (error) {
        console.error('Gemini API error, using mock data:', error.message);
        insight = getMockInsight('nutrition', { average: avgNutrition, trend, phase, cycleDay: 0, topSymptoms: [] });
      }
    }

    res.json({
      success: true,
      data: {
        insight,
        average: avgNutrition,
        trend
      }
    });
  } catch (error) {
    console.error('Nutrition insights error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/insights/cycle - Get AI insights about cycle patterns
router.get('/cycle', async (req, res) => {
  try {
    const userId = req.user._id;
    const { logs, currentCycle } = await loadUserData(userId);

    // Use default values if no cycle data
    let phase = 'luteal';
    let daysSincePeriod = 22;
    let avgEnergy = '3.2';
    let phaseLogs = [];
    
    if (currentCycle) {
      daysSincePeriod = Math.floor(
        (new Date() - currentCycle.periodStartDate) / (1000 * 60 * 60 * 24)
      );

      if (daysSincePeriod > 7 && daysSincePeriod <= 14) phase = 'follicular';
      else if (daysSincePeriod > 14 && daysSincePeriod <= 17) phase = 'ovulation';
      else if (daysSincePeriod > 17) phase = 'luteal';
      else phase = 'period';

      // Calculate phase-specific averages
      phaseLogs = logs.filter(log => {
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

      avgEnergy = phaseLogs.length > 0
        ? (phaseLogs.reduce((sum, log) => sum + log.energy, 0) / phaseLogs.length).toFixed(1)
        : '3.2';
    } else {
      // Return mock insight even with no cycle data
      const insight = !genAI || !process.env.GEMINI_API_KEY
        ? getMockInsight('cycle', { average: 0, trend: 'stable', phase: 'Luteal', cycleDay: daysSincePeriod + 1, topSymptoms: [] })
        : 'Log your period start to get personalized cycle insights!';
      
      return res.json({
        success: true,
        data: {
          insight,
          phase,
          cycleDay: daysSincePeriod + 1
        }
      });
    }

    // Phase and averages already calculated above

    const phaseNames = {
      period: 'Menstrual',
      follicular: 'Follicular',
      ovulation: 'Ovulation',
      luteal: 'Luteal'
    };

    // Calculate phase-specific averages for all phases
    const allPhaseData = {};
    ['period', 'follicular', 'ovulation', 'luteal'].forEach(p => {
      const phaseLogs = logs.filter(log => {
        const logDate = new Date(log.date);
        const logDaysSince = Math.floor(
          (logDate - currentCycle.periodStartDate) / (1000 * 60 * 60 * 24)
        );
        let logPhase = 'period';
        if (logDaysSince > 7 && logDaysSince <= 14) logPhase = 'follicular';
        else if (logDaysSince > 14 && logDaysSince <= 17) logPhase = 'ovulation';
        else if (logDaysSince > 17) logPhase = 'luteal';
        return logPhase === p;
      });
      if (phaseLogs.length > 0) {
        const sleepLogs = phaseLogs.filter(log => log.sleepHours !== undefined);
        const moodLogs = phaseLogs.filter(log => log.mood);
        const moodCounts = {};
        moodLogs.forEach(log => {
          moodCounts[log.mood] = (moodCounts[log.mood] || 0) + 1;
        });
        const topMood = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0];
        
        allPhaseData[p] = {
          energy: (phaseLogs.reduce((sum, log) => sum + log.energy, 0) / phaseLogs.length).toFixed(1),
          movement: Math.round(phaseLogs.reduce((sum, log) => sum + log.movement, 0) / phaseLogs.length),
          nutrition: Math.round(phaseLogs.reduce((sum, log) => sum + log.nutrition, 0) / phaseLogs.length),
          sleep: sleepLogs.length > 0 
            ? (sleepLogs.reduce((sum, log) => sum + log.sleepHours, 0) / sleepLogs.length).toFixed(1)
            : 'N/A',
          topMood: topMood ? `${topMood[0]} (${topMood[1]} days)` : 'N/A',
          count: phaseLogs.length
        };
      }
    });

    // Get cycle history for pattern recognition
    const cycleHistory = await CycleData.find({ userId })
      .sort({ periodStartDate: -1 })
      .limit(6);
    
    let cycleLengthPattern = '';
    if (cycleHistory.length > 1) {
      const cycleLengths = [];
      for (let i = 0; i < cycleHistory.length - 1; i++) {
        const length = Math.floor(
          (cycleHistory[i].periodStartDate - cycleHistory[i + 1].periodStartDate) / (1000 * 60 * 60 * 24)
        );
        cycleLengths.push(length);
      }
      if (cycleLengths.length > 0) {
        const avgLength = Math.round(cycleLengths.reduce((sum, len) => sum + len, 0) / cycleLengths.length);
        const minLength = Math.min(...cycleLengths);
        const maxLength = Math.max(...cycleLengths);
        cycleLengthPattern = `Average cycle length: ${avgLength} days (range: ${minLength}-${maxLength} days, ${cycleLengths.length} cycles tracked)`;
      }
    }

    let insight;
    
    if (!genAI || !process.env.GEMINI_API_KEY) {
      console.log('⚠️ GEMINI_API_KEY not set, using mock cycle insight');
      insight = getMockInsight('cycle', { average: 0, trend: 'stable', phase: phaseNames[phase], cycleDay: daysSincePeriod + 1, topSymptoms: [] });
    } else {
      try {
        const phaseDataText = Object.keys(allPhaseData).length > 0
          ? Object.entries(allPhaseData).map(([p, data]) => 
              `- ${phaseNames[p]}: Energy ${data.energy}/5, Movement ${data.movement}%, Nutrition ${data.nutrition}%, Sleep ${data.sleep}hrs, Top mood: ${data.topMood} (${data.count} days)`
            ).join('\n')
          : 'Not enough phase-specific data';

        // Build pattern summary
        const patterns = buildCyclePatterns({
          allPhaseData,
          cycleLengthPattern,
          currentPhase: phase,
          avgEnergy,
          phaseLogs,
          daysSincePeriod
        });
        
        const reflectionLens = reflectionLenses[Math.floor(Math.random() * reflectionLenses.length)];

        const prompt = `You are Lily — a warm, emotionally intelligent companion inside a wellness app.

You are reflecting on the user's cycle patterns.
This is NOT a report or summary.
This is a personal reflection, like something you'd say to a friend.

Here are the patterns you've noticed (already analyzed for you):

PATTERNS (already analyzed - reflect on these):
- Phase variation: ${patterns.phaseVariation}
${patterns.energyPattern ? `- Energy pattern: ${patterns.energyPattern}` : ''}
${patterns.movementPattern ? `- Movement pattern: ${patterns.movementPattern}` : ''}
${patterns.sleepPattern ? `- Sleep pattern: ${patterns.sleepPattern}` : ''}
${patterns.mostEnergeticPhase ? `- Most energetic phase: ${phaseNames[patterns.mostEnergeticPhase]}` : ''}
${patterns.mostRestfulPhase ? `- Most restful phase: ${phaseNames[patterns.mostRestfulPhase]}` : ''}
- Cycle tracking: ${patterns.cycleStability}
- Current phase: ${phaseNames[phase]} (Day ${patterns.currentPhaseDay})
- Current phase energy: ${avgEnergy}/5

Reflection lens for this month: ${reflectionLens}
Let this subtly influence the tone.

RULES:
- Write 5–6 short, natural sentences
- REFERENCE THE SPECIFIC PATTERNS ABOVE - mention them naturally (e.g., "I notice that when you sleep better, you move more" or "Your movement is higher during ovulation phase")
- Do NOT just list data - connect the patterns meaningfully
- Do NOT sound instructional or clinical
- Focus on what the patterns reveal about their body and habits
- Make this reflection feel different from last month
- It's okay to leave things open-ended or curious

Write Lily's reflection now.`;

        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const result = await model.generateContent({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 1.0,
            maxOutputTokens: 400,
          }
        });

        insight = result.response.text().trim();
      } catch (error) {
        console.error('Gemini API error, using mock data:', error.message);
        insight = getMockInsight('cycle', { average: 0, trend: 'stable', phase: phaseNames[phase], cycleDay: daysSincePeriod + 1, topSymptoms: [] });
      }
    }

    res.json({
      success: true,
      data: {
        insight,
        phase,
        cycleDay: daysSincePeriod + 1
      }
    });
  } catch (error) {
    console.error('Cycle insights error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/insights/symptoms - Get AI insights about symptoms
router.get('/symptoms', async (req, res) => {
  try {
    const userId = req.user._id;
    const { logs, currentCycle } = await loadUserData(userId);

    // Always return data, even if no logs
    if (logs.length === 0) {
      const insight = !genAI || !process.env.GEMINI_API_KEY
        ? getMockInsight('symptoms', { average: 0, trend: 'stable', phase: 'unknown', cycleDay: 0, topSymptoms: [] })
        : 'Start logging symptoms to get personalized insights!';
      
      return res.json({
        success: true,
        data: {
          insight,
          topSymptoms: []
        }
      });
    }

    // Analyze symptoms - FIX FORMATTING from the start
    const symptomCounts = {};
    logs.forEach(log => {
      if (log.symptoms && Array.isArray(log.symptoms)) {
        log.symptoms.forEach(s => {
          const cleanName = formatSymptomName(s.name); // Converts brainFog -> brain fog
          symptomCounts[cleanName] = (symptomCounts[cleanName] || 0) + 1;
        });
      }
    });

    const topSymptoms = Object.entries(symptomCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }));

    // Get cycle phase if available
    let phase = 'unknown';
    if (currentCycle) {
      const daysSincePeriod = Math.floor(
        (new Date() - currentCycle.periodStartDate) / (1000 * 60 * 60 * 24)
      );
      if (daysSincePeriod >= 0 && daysSincePeriod <= 7) phase = 'period';
      else if (daysSincePeriod > 7 && daysSincePeriod <= 14) phase = 'follicular';
      else if (daysSincePeriod > 14 && daysSincePeriod <= 17) phase = 'ovulation';
      else if (daysSincePeriod > 17) phase = 'luteal';
    }

    const symptomsText = topSymptoms.length > 0
      ? topSymptoms.map(s => `${s.name} (${s.count} times)`).join(', ')
      : 'No symptoms logged';

    // Analyze symptom patterns by phase (using original symptom names for matching)
    const symptomPhaseData = {};
    const originalSymptomMap = {}; // Map formatted names back to original for matching
    
    // Build map of formatted -> original names
    logs.forEach(log => {
      if (log.symptoms && Array.isArray(log.symptoms)) {
        log.symptoms.forEach(s => {
          const formatted = formatSymptomName(s.name);
          if (!originalSymptomMap[formatted]) {
            originalSymptomMap[formatted] = s.name;
          }
        });
      }
    });
    
    if (currentCycle && topSymptoms.length > 0) {
      topSymptoms.forEach(symptom => {
        const originalName = originalSymptomMap[symptom.name] || symptom.name;
        symptomPhaseData[symptom.name] = {};
        ['period', 'follicular', 'ovulation', 'luteal'].forEach(p => {
          const phaseLogs = logs.filter(log => {
            const logDate = new Date(log.date);
            const logDaysSince = Math.floor(
              (logDate - currentCycle.periodStartDate) / (1000 * 60 * 60 * 24)
            );
            let logPhase = 'period';
            if (logDaysSince > 7 && logDaysSince <= 14) logPhase = 'follicular';
            else if (logDaysSince > 14 && logDaysSince <= 17) logPhase = 'ovulation';
            else if (logDaysSince > 17) logPhase = 'luteal';
            
            if (log.symptoms && Array.isArray(log.symptoms)) {
              return logPhase === p && log.symptoms.some(s => s.name === originalName);
            }
            return false;
          });
          if (phaseLogs.length > 0) {
            symptomPhaseData[symptom.name][p] = phaseLogs.length;
          }
        });
      });
    }

    // Calculate symptom correlations with mood and sleep
    let symptomMoodPattern = 'No clear pattern';
    let symptomSleepPattern = 'No clear pattern';
    
    // Correlation: Sleep vs Symptoms (poor sleep <6hrs)
    const poorSleepLogs = logs.filter(l => l.sleepHours !== undefined && l.sleepHours < 6 && l.symptoms && Array.isArray(l.symptoms) && l.symptoms.length > 0);
    let sleepSymptomPattern = 'No specific sleep-symptom correlation found yet.';
    if (poorSleepLogs.length > 0) {
      const poorSleepSymptoms = poorSleepLogs.flatMap(l => 
        l.symptoms.map(s => formatSymptomName(s.name))
      );
      const symptomCounts = {};
      poorSleepSymptoms.forEach(s => symptomCounts[s] = (symptomCounts[s] || 0) + 1);
      const topPoorSleepSymptoms = Object.entries(symptomCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([name, count]) => name);
      
      if (topPoorSleepSymptoms.length > 0) {
        sleepSymptomPattern = `On days with less than 6 hours of sleep, you reported: ${topPoorSleepSymptoms.join(', ')}.`;
      }
    }
    
    if (topSymptoms.length > 0 && logs.length > 5) {
      // For each top symptom, find days when it occurred and analyze mood/sleep
      topSymptoms.forEach(symptom => {
        const originalName = originalSymptomMap[symptom.name] || symptom.name;
        const symptomDays = logs.filter(log => 
          log.symptoms && Array.isArray(log.symptoms) && 
          log.symptoms.some(s => s.name === originalName)
        );
        const nonSymptomDays = logs.filter(log => 
          !log.symptoms || !Array.isArray(log.symptoms) || 
          !log.symptoms.some(s => s.name === originalName)
        );
        
        if (symptomDays.length > 2 && nonSymptomDays.length > 2) {
          // Mood analysis
          const symptomMoods = symptomDays.filter(log => log.mood).map(log => log.mood);
          const nonSymptomMoods = nonSymptomDays.filter(log => log.mood).map(log => log.mood);
          if (symptomMoods.length > 0 && nonSymptomMoods.length > 0) {
            const symptomMoodCounts = {};
            const nonSymptomMoodCounts = {};
            symptomMoods.forEach(m => symptomMoodCounts[m] = (symptomMoodCounts[m] || 0) + 1);
            nonSymptomMoods.forEach(m => nonSymptomMoodCounts[m] = (nonSymptomMoodCounts[m] || 0) + 1);
            const topSymptomMood = Object.entries(symptomMoodCounts).sort((a, b) => b[1] - a[1])[0];
            const topNonSymptomMood = Object.entries(nonSymptomMoodCounts).sort((a, b) => b[1] - a[1])[0];
            if (topSymptomMood && topNonSymptomMood && topSymptomMood[0] !== topNonSymptomMood[0]) {
              symptomMoodPattern = `Days with ${symptom.name} tend to have "${topSymptomMood[0]}" mood, while days without it tend toward "${topNonSymptomMood[0]}" mood`;
            }
          }
          
          // Sleep analysis
          const symptomSleep = symptomDays.filter(log => log.sleepHours !== undefined);
          const nonSymptomSleep = nonSymptomDays.filter(log => log.sleepHours !== undefined);
          if (symptomSleep.length > 0 && nonSymptomSleep.length > 0) {
            const avgSymptomSleep = (symptomSleep.reduce((sum, log) => sum + log.sleepHours, 0) / symptomSleep.length).toFixed(1);
            const avgNonSymptomSleep = (nonSymptomSleep.reduce((sum, log) => sum + log.sleepHours, 0) / nonSymptomSleep.length).toFixed(1);
            if (Math.abs(parseFloat(avgSymptomSleep) - parseFloat(avgNonSymptomSleep)) > 0.5) {
              symptomSleepPattern = `Days with ${symptom.name} average ${avgSymptomSleep} hours sleep, while days without it average ${avgNonSymptomSleep} hours`;
            }
          }
        }
      });
    }

    // Calculate symptom frequency pattern
    const symptomFrequencyText = topSymptoms.length > 0
      ? topSymptoms.map(s => {
          const phasePattern = symptomPhaseData[s.name] 
            ? Object.entries(symptomPhaseData[s.name])
                .filter(([_, count]) => count > 0)
                .map(([p, count]) => `${p} (${count}x)`)
                .join(', ')
            : 'all phases';
          return `${s.name}: ${s.count} times total, appears in ${phasePattern || 'various phases'}`;
        }).join('\n')
      : 'No symptoms logged';

    let insight;
    
    if (!genAI || !process.env.GEMINI_API_KEY) {
      console.log('⚠️ GEMINI_API_KEY not set, using mock symptoms insight');
      insight = getMockInsight('symptoms', { average: 0, trend: 'stable', phase, cycleDay: 0, topSymptoms: topSymptoms.map(s => s.name) });
    } else {
      try {
        // Build pattern summary
        const patterns = buildSymptomPatterns({
          topSymptoms,
          symptomPhaseData,
          symptomMoodPattern,
          symptomSleepPattern,
          sleepSymptomPattern,
          phase,
          symptomFrequencyText
        });
        
        const reflectionLens = reflectionLenses[Math.floor(Math.random() * reflectionLenses.length)];

        const prompt = `You are Lily — a warm, emotionally intelligent companion inside a wellness app.

You are reflecting on the user's symptom patterns.
This is NOT a report or summary.
This is a personal reflection, like something you'd say to a friend.

Here are the patterns you've noticed (already analyzed for you):

PATTERNS (already analyzed - reflect on these):
${patterns.topSymptom ? `- Top symptom: ${patterns.topSymptom}` : '- Top symptom: none tracked yet'}
- Symptom frequency: ${patterns.symptomCount} different symptoms tracked
${patterns.phasePattern ? `- Phase pattern: ${patterns.phasePattern}` : '- Phase connection: no clear phase pattern yet'}
${patterns.moodLink ? `- Mood connection: ${patterns.moodLink}` : '- Mood link: not clear yet'}
${patterns.sleepLink ? `- Sleep connection: ${patterns.sleepLink}` : '- Sleep link: still emerging'}
${patterns.poorSleepConnection ? `- Poor sleep connection: ${patterns.poorSleepConnection}` : '- Poor sleep connection: not clear yet'}
- Current phase: ${phase}

Reflection lens for this month: ${reflectionLens}
Let this subtly influence the tone.

RULES:
- Write 5–6 short, natural sentences
- Do NOT list data or percentages
- Do NOT sound instructional or clinical
- Focus on trends, gentle insights, and emotional validation
- Validate their experiences - symptoms are real and important
- Make this reflection feel different from last month
- It's okay to leave things open-ended or curious

Write Lily's reflection now.`;

        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const result = await model.generateContent({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 1.0,
            maxOutputTokens: 400,
          }
        });

        insight = result.response.text().trim();
      } catch (error) {
        console.error('Gemini API error, using mock data:', error.message);
        insight = getMockInsight('symptoms', { average: 0, trend: 'stable', phase, cycleDay: 0, topSymptoms: topSymptoms.map(s => s.name) });
      }
    }

      res.json({
        success: true,
        data: {
          insight,
          topSymptoms: topSymptoms.map(s => s.name) // Already formatted
        }
      });
  } catch (error) {
    console.error('Symptoms insights error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
