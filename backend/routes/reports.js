const express = require('express');
const router = express.Router();
const { GoogleGenerativeAI } = require('@google/generative-ai');
const User = require('../models/User');
const DailyLog = require('../models/DailyLog');
const CycleData = require('../models/CycleData');
const MonthlyReport = require('../models/MonthlyReport');

const genAI = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) : null;

// Mock AI report for testing when API key is not set
function getMockReport(data) {
  const { 
    month, daysLogged, daysInMonth, consistencyRate, 
    avgEnergy, avgMovement, avgNutrition, avgSleep, avgSleepQuality,
    moodSummary, topSymptoms, sleepPattern, energyTrend, movementTrend, nutritionTrend,
    firstHalfEnergy, secondHalfEnergy, firstHalfMovement, secondHalfMovement,
    firstHalfNutrition, secondHalfNutrition, cycleCorrelation, phaseAverages,
    previousMonthComparison
  } = data;
  
  const energyChange = parseFloat(secondHalfEnergy) - parseFloat(firstHalfEnergy);
  const movementChange = secondHalfMovement - firstHalfMovement;
  const nutritionChange = secondHalfNutrition - firstHalfNutrition;
  
  let report = `This ${month}, you logged ${daysLogged} out of ${daysInMonth} days (${consistencyRate}% consistency). `;
  
  // Energy analysis
  report += `Your average energy was ${avgEnergy}/5. `;
  if (energyTrend === 'improving') {
    report += `I see your energy improved from ${firstHalfEnergy}/5 in the first half to ${secondHalfEnergy}/5 in the second half - that's wonderful progress! `;
  } else if (energyTrend === 'declining') {
    report += `Your energy shifted from ${firstHalfEnergy}/5 to ${secondHalfEnergy}/5, which is completely normal and may be related to your cycle phases. `;
  } else {
    report += `Your energy remained stable at around ${avgEnergy}/5 throughout the month. `;
  }
  
  // Movement analysis
  report += `Your movement averaged ${avgMovement}%, `;
  if (movementTrend === 'improving') {
    report += `and I noticed it increased from ${firstHalfMovement}% to ${secondHalfMovement}% - great momentum! `;
  } else if (movementTrend === 'declining') {
    report += `with a slight decrease from ${firstHalfMovement}% to ${secondHalfMovement}%. Remember, rest days are just as important. `;
  } else {
    report += `showing consistent activity throughout the month. `;
  }
  
  // Nutrition analysis
  report += `Your nutrition tracking shows ${avgNutrition}% average. `;
  if (nutritionTrend === 'improving') {
    report += `I see it improved from ${firstHalfNutrition}% to ${secondHalfNutrition}% - you're making great choices! `;
  } else if (nutritionTrend === 'declining') {
    report += `It decreased slightly from ${firstHalfNutrition}% to ${secondHalfNutrition}%, but remember nutrition is about progress, not perfection. `;
  } else {
    report += `You maintained good nutrition habits consistently. `;
  }
  
  // Sleep analysis
  if (avgSleep !== 'N/A') {
    report += `Your sleep averaged ${avgSleep} hours with quality ${avgSleepQuality}/5. ${sleepPattern}. `;
  }
  
  // Mood analysis
  if (moodSummary) {
    report += `Your mood patterns: ${moodSummary}. `;
  }
  
  // Symptoms
  if (topSymptoms && topSymptoms !== 'None logged') {
    report += `You tracked symptoms including ${topSymptoms.split(',').slice(0, 2).join(' and ')}. `;
  }
  
  // Cycle correlation
  if (cycleCorrelation && !cycleCorrelation.includes('No cycle data')) {
    report += `${cycleCorrelation} `;
  }
  
  // Previous month comparison
  if (previousMonthComparison) {
    report += `Compared to last month, you've made progress in tracking and understanding your patterns. `;
  }
  
  report += `You're doing important work by tracking your wellness. Every day you log helps you understand your body better. Keep honoring what your body needs, whether that's rest or activity.`;
  
  return report;
}

// POST /api/reports/generate - Generate monthly report
router.post('/generate', async (req, res) => {
  try {
    const userId = req.user._id;
    const { month, year } = req.body;

    // Default to current month if not specified
    const reportDate = month && year 
      ? new Date(year, month - 1, 1)
      : new Date(new Date().getFullYear(), new Date().getMonth(), 1);

    const firstDay = new Date(reportDate.getFullYear(), reportDate.getMonth(), 1);
    const lastDay = new Date(reportDate.getFullYear(), reportDate.getMonth() + 1, 0);

    // Gather data for the month
    const logs = await DailyLog.find({
      userId,
      date: { $gte: firstDay, $lte: lastDay }
    }).sort({ date: 1 });

    const cycleData = await CycleData.find({
      userId,
      periodStartDate: { $gte: firstDay, $lte: lastDay }
    });

    if (logs.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No logs found for this month. Please log some days first.'
      });
    }

    // Calculate statistics
    const daysInMonth = lastDay.getDate();
    const daysLogged = logs.length;
    const consistencyRate = Math.round((daysLogged / daysInMonth) * 100);

    // Calculate averages
    let totalEnergy = 0, totalMovement = 0, totalNutrition = 0, totalSleep = 0, totalSleepQuality = 0;
    const moodCounts = { great: 0, good: 0, okay: 0, low: 0, struggling: 0 };
    const symptomCounts = {};
    const sleepDays = [];
    const sleepQualityDays = [];

    logs.forEach(log => {
      totalEnergy += log.energy;
      totalMovement += log.movement;
      totalNutrition += log.nutrition;
      if (log.sleepHours !== undefined) {
        totalSleep += log.sleepHours;
        sleepDays.push(log.sleepHours);
      }
      if (log.sleepQuality !== undefined) {
        totalSleepQuality += log.sleepQuality;
        sleepQualityDays.push(log.sleepQuality);
      }
      moodCounts[log.mood]++;
      
      // Count symptoms
      if (log.symptoms && Array.isArray(log.symptoms)) {
        log.symptoms.forEach(s => {
          symptomCounts[s.name] = (symptomCounts[s.name] || 0) + 1;
        });
      }
    });

    const avgEnergy = (totalEnergy / daysLogged).toFixed(1);
    const avgMovement = Math.round(totalMovement / daysLogged);
    const avgNutrition = Math.round(totalNutrition / daysLogged);
    const avgSleep = sleepDays.length > 0 ? (totalSleep / sleepDays.length).toFixed(1) : 'N/A';
    const avgSleepQuality = sleepQualityDays.length > 0 ? (totalSleepQuality / sleepQualityDays.length).toFixed(1) : 'N/A';

    // Mood summary
    const moodSummary = Object.entries(moodCounts)
      .filter(([_, count]) => count > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([mood, count]) => `${mood}: ${count} days`)
      .join(', ');
    
    // Top symptoms
    const topSymptoms = Object.entries(symptomCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => {
        // Format symptom name
        const formatted = name.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim();
        return `${formatted} (${count}x)`;
      })
      .join(', ') || 'None logged';
    
    // Sleep patterns
    const goodSleepDays = sleepDays.filter(h => h >= 7).length;
    const poorSleepDays = sleepDays.filter(h => h < 6).length;
    const sleepPattern = sleepDays.length > 0 
      ? `${goodSleepDays} days with 7+ hours, ${poorSleepDays} days with <6 hours`
      : 'No sleep data';

    // Correlate with cycle phases
    let cycleCorrelation = 'No cycle data logged this month.';
    if (cycleData.length > 0) {
      const latestCycle = cycleData[0];
      const daysSincePeriod = Math.floor(
        (new Date() - latestCycle.periodStartDate) / (1000 * 60 * 60 * 24)
      );
      
      let currentPhase = 'period';
      if (daysSincePeriod > 7 && daysSincePeriod <= 14) currentPhase = 'follicular';
      else if (daysSincePeriod > 14 && daysSincePeriod <= 17) currentPhase = 'ovulation';
      else if (daysSincePeriod > 17) currentPhase = 'luteal';
      
      cycleCorrelation = `Currently in ${currentPhase} phase (day ${daysSincePeriod + 1} of cycle).`;
    }

    // Calculate detailed patterns first (needed for prompt)
    const energyByPhase = {};
    const movementByPhase = {};
    const nutritionByPhase = {};
    
    if (cycleData.length > 0) {
      const latestCycle = cycleData[0];
      logs.forEach(log => {
        const logDate = new Date(log.date);
        const daysSincePeriod = Math.floor(
          (logDate - latestCycle.periodStartDate) / (1000 * 60 * 60 * 24)
        );
        
        let phase = 'unknown';
        if (daysSincePeriod >= 0 && daysSincePeriod <= 7) phase = 'period';
        else if (daysSincePeriod > 7 && daysSincePeriod <= 14) phase = 'follicular';
        else if (daysSincePeriod > 14 && daysSincePeriod <= 17) phase = 'ovulation';
        else if (daysSincePeriod > 17) phase = 'luteal';
        
        if (!energyByPhase[phase]) energyByPhase[phase] = [];
        if (!movementByPhase[phase]) movementByPhase[phase] = [];
        if (!nutritionByPhase[phase]) nutritionByPhase[phase] = [];
        
        energyByPhase[phase].push(log.energy);
        movementByPhase[phase].push(log.movement);
        nutritionByPhase[phase].push(log.nutrition);
      });
    }

    // Calculate phase averages
    const phaseAverages = {};
    Object.keys(energyByPhase).forEach(phase => {
      if (energyByPhase[phase].length > 0) {
        phaseAverages[phase] = {
          energy: (energyByPhase[phase].reduce((a, b) => a + b, 0) / energyByPhase[phase].length).toFixed(1),
          movement: Math.round(movementByPhase[phase].reduce((a, b) => a + b, 0) / movementByPhase[phase].length),
          nutrition: Math.round(nutritionByPhase[phase].reduce((a, b) => a + b, 0) / nutritionByPhase[phase].length),
          days: energyByPhase[phase].length
        };
      }
    });

    // Calculate trends (comparing first half vs second half of month)
    const midPoint = Math.floor(logs.length / 2);
    const firstHalf = logs.slice(0, midPoint);
    const secondHalf = logs.slice(midPoint);
    
    const firstHalfEnergy = firstHalf.length > 0 
      ? (firstHalf.reduce((sum, log) => sum + log.energy, 0) / firstHalf.length).toFixed(1)
      : '0';
    const secondHalfEnergy = secondHalf.length > 0
      ? (secondHalf.reduce((sum, log) => sum + log.energy, 0) / secondHalf.length).toFixed(1)
      : '0';
    
    const firstHalfMovement = firstHalf.length > 0
      ? Math.round(firstHalf.reduce((sum, log) => sum + log.movement, 0) / firstHalf.length)
      : 0;
    const secondHalfMovement = secondHalf.length > 0
      ? Math.round(secondHalf.reduce((sum, log) => sum + log.movement, 0) / secondHalf.length)
      : 0;
    
    const firstHalfNutrition = firstHalf.length > 0
      ? Math.round(firstHalf.reduce((sum, log) => sum + log.nutrition, 0) / firstHalf.length)
      : 0;
    const secondHalfNutrition = secondHalf.length > 0
      ? Math.round(secondHalf.reduce((sum, log) => sum + log.nutrition, 0) / secondHalf.length)
      : 0;
    
    const energyTrend = parseFloat(secondHalfEnergy) > parseFloat(firstHalfEnergy) ? 'improving' : 
                       parseFloat(secondHalfEnergy) < parseFloat(firstHalfEnergy) ? 'declining' : 'stable';
    const movementTrend = secondHalfMovement > firstHalfMovement ? 'improving' :
                         secondHalfMovement < firstHalfMovement ? 'declining' : 'stable';
    const nutritionTrend = secondHalfNutrition > firstHalfNutrition ? 'improving' :
                          secondHalfNutrition < firstHalfNutrition ? 'declining' : 'stable';
    
    // Get previous month's report for comparison
    const previousMonth = new Date(reportDate);
    previousMonth.setMonth(previousMonth.getMonth() - 1);
    const previousReport = await MonthlyReport.findOne({
      userId,
      month: {
        $gte: new Date(previousMonth.getFullYear(), previousMonth.getMonth(), 1),
        $lt: new Date(previousMonth.getFullYear(), previousMonth.getMonth() + 1, 1)
      }
    }).sort({ generatedAt: -1 });
    
    let previousMonthComparison = '';
    if (previousReport && previousReport.patterns) {
      const prev = previousReport.patterns;
      const energyChange = parseFloat(avgEnergy) - parseFloat(prev.avgEnergy || 0);
      const movementChange = avgMovement - (prev.avgMovement || 0);
      const nutritionChange = avgNutrition - (prev.avgNutrition || 0);
      
      previousMonthComparison = `COMPARED TO LAST MONTH:
- Energy: ${energyChange > 0 ? '+' : ''}${energyChange.toFixed(1)} (was ${prev.avgEnergy || 'N/A'}/5)
- Movement: ${movementChange > 0 ? '+' : ''}${movementChange}% (was ${prev.avgMovement || 'N/A'}%)
- Nutrition: ${nutritionChange > 0 ? '+' : ''}${nutritionChange}% (was ${prev.avgNutrition || 'N/A'}%)
- Consistency: ${consistencyRate - (prev.consistencyRate || 0)}% (was ${prev.consistencyRate || 0}%)`;
    }

    // Build AI prompt - detailed and comprehensive (after all calculations)
    const phaseAveragesText = Object.keys(phaseAverages).length > 0
      ? Object.entries(phaseAverages).map(([phase, data]) => 
          `${phase}: Energy ${data.energy}/5, Movement ${data.movement}%, Nutrition ${data.nutrition}% (${data.days} days)`
        ).join('\n')
      : 'No phase data available';

    // Mood-energy correlation
    let moodEnergyPattern = '';
    const moodEnergyPairs = logs.filter(log => log.mood && log.energy !== undefined);
    if (moodEnergyPairs.length > 5) {
      const moodGroups = {};
      moodEnergyPairs.forEach(log => {
        if (!moodGroups[log.mood]) moodGroups[log.mood] = [];
        moodGroups[log.mood].push(log.energy);
      });
      const moodAverages = Object.entries(moodGroups)
        .map(([mood, energies]) => ({
          mood,
          avg: (energies.reduce((sum, e) => sum + e, 0) / energies.length).toFixed(1),
          count: energies.length
        }))
        .filter(m => m.count >= 2)
        .sort((a, b) => b.avg - a.avg);
      
      if (moodAverages.length >= 2) {
        moodEnergyPattern = moodAverages.map(m => `${m.mood} mood: ${m.avg}/5 energy (${m.count} days)`).join(', ');
      }
    }

    // Sleep-energy correlation
    let sleepEnergyPattern = '';
    const sleepEnergyPairs = logs.filter(log => log.sleepHours !== undefined && log.energy !== undefined);
    if (sleepEnergyPairs.length > 5) {
      const goodSleep = sleepEnergyPairs.filter(log => log.sleepHours >= 7);
      const poorSleep = sleepEnergyPairs.filter(log => log.sleepHours < 6);
      if (goodSleep.length > 0 && poorSleep.length > 0) {
        const goodSleepEnergy = (goodSleep.reduce((sum, log) => sum + log.energy, 0) / goodSleep.length).toFixed(1);
        const poorSleepEnergy = (poorSleep.reduce((sum, log) => sum + log.energy, 0) / poorSleep.length).toFixed(1);
        sleepEnergyPattern = `7+ hours sleep: ${goodSleepEnergy}/5 energy (${goodSleep.length} days) vs <6 hours: ${poorSleepEnergy}/5 energy (${poorSleep.length} days)`;
      }
    }

    // Build pattern summary for monthly reflection
    const monthlyPatterns = {
      consistency: consistencyRate >= 80 ? 'high' : consistencyRate >= 60 ? 'moderate' : 'low',
      energyTrend: energyTrend,
      movementTrend: movementTrend,
      nutritionTrend: nutritionTrend,
      energyChange: `${firstHalfEnergy} → ${secondHalfEnergy}`,
      movementChange: `${firstHalfMovement}% → ${secondHalfMovement}%`,
      nutritionChange: `${firstHalfNutrition}% → ${secondHalfNutrition}%`,
      moodEnergyLink: moodEnergyPattern || null,
      sleepEnergyLink: sleepEnergyPattern || null,
      topSymptom: topSymptoms !== 'None logged' ? topSymptoms.split(',')[0] : null,
      sleepPattern: sleepPattern,
      phasePatterns: phaseAveragesText !== 'No phase data' ? 'clear differences by cycle phase' : 'limited phase data'
    };
    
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
    const reflectionLens = reflectionLenses[Math.floor(Math.random() * reflectionLenses.length)];
    
    const prompt = `You are Lily — a warm, emotionally intelligent companion inside a wellness app.

You are reflecting on the user's *past month* (${reportDate.toLocaleString('default', { month: 'long', year: 'numeric' })}).
This is NOT a report or summary.
This is a personal reflection, like something you'd say to a friend.

Here are the patterns you've noticed (already analyzed for you):

PATTERNS:
- Logging consistency: ${monthlyPatterns.consistency} (${daysLogged}/${daysInMonth} days)
- Energy trend: ${monthlyPatterns.energyTrend} (${monthlyPatterns.energyChange})
- Movement trend: ${monthlyPatterns.movementTrend} (${monthlyPatterns.movementChange})
- Nutrition trend: ${monthlyPatterns.nutritionTrend} (${monthlyPatterns.nutritionChange})
- Mood-energy link: ${monthlyPatterns.moodEnergyLink || 'not clear yet'}
- Sleep-energy link: ${monthlyPatterns.sleepEnergyLink || 'still emerging'}
- Top symptom: ${monthlyPatterns.topSymptom || 'none tracked'}
- Sleep pattern: ${monthlyPatterns.sleepPattern}
- Cycle phase patterns: ${monthlyPatterns.phasePatterns}
${previousMonthComparison ? `- Compared to last month: ${previousMonthComparison.split('\n').slice(1).join('; ')}` : '- First month of tracking'}

Reflection lens for this month: ${reflectionLens}
Let this subtly influence the tone.

RULES:
- Write 5–6 short, natural sentences
- Do NOT list data or percentages
- Do NOT sound instructional or clinical
- Focus on trends, gentle insights, and emotional validation
- Make this reflection feel different from last month
- It's okay to leave things open-ended or curious

Write Lily's reflection now.

MONTH: ${reportDate.toLocaleString('default', { month: 'long', year: 'numeric' })}

TRACKING CONSISTENCY:
- Days logged: ${daysLogged}/${daysInMonth} (${consistencyRate}% consistency)
${consistencyRate >= 80 ? 'Excellent tracking consistency!' : consistencyRate >= 60 ? 'Good tracking consistency.' : 'Consider logging more days for better insights.'}

OVERALL AVERAGES:
- Energy: ${avgEnergy}/5
- Movement: ${avgMovement}%
- Nutrition: ${avgNutrition}%
- Sleep: ${avgSleep} hours (quality: ${avgSleepQuality}/5)

MOOD PATTERNS:
${moodSummary}
${moodEnergyPattern ? `Mood-Energy correlation: ${moodEnergyPattern}` : ''}

SLEEP PATTERNS:
${sleepPattern}
${sleepEnergyPattern ? `Sleep-Energy correlation: ${sleepEnergyPattern}` : ''}

SYMPTOMS TRACKED:
${topSymptoms}

MONTHLY TRENDS (First Half → Second Half):
- Energy: ${firstHalfEnergy} → ${secondHalfEnergy} (${energyTrend})
- Movement: ${firstHalfMovement}% → ${secondHalfMovement}% (${movementTrend})
- Nutrition: ${firstHalfNutrition}% → ${secondHalfNutrition}% (${nutritionTrend})

CYCLE PHASE PATTERNS:
${phaseAveragesText}
${cycleCorrelation}

${previousMonthComparison ? previousMonthComparison : 'This is your first month of tracking - great start!'}

INSTRUCTIONS FOR THIS MONTH'S REFLECTION:
1. Make this reflection SPECIFIC to ${reportDate.toLocaleString('default', { month: 'long' })} - what patterns emerged this month?
2. Reference actual numbers and specific trends (e.g., "Your energy improved from ${firstHalfEnergy}/5 to ${secondHalfEnergy}/5")
3. Highlight unique aspects: ${topSymptoms !== 'None logged' ? `symptoms like ${topSymptoms.split(',')[0]}` : 'tracking consistency'} or ${energyTrend === 'improving' ? 'improving energy trend' : energyTrend === 'declining' ? 'energy changes' : 'stable patterns'}
4. ${previousMonthComparison ? 'Compare to last month - what changed? What improved? What needs attention?' : 'Celebrate this being your first month of tracking!'}
5. Connect patterns: ${moodEnergyPattern ? 'How did mood relate to energy?' : ''} ${sleepEnergyPattern ? 'How did sleep affect energy?' : ''} How did cycle phases influence your experience?
6. Be warm, empathetic, and data-driven
7. Use phrases like "I see that..." or "Your data shows..." or "This month, you noticed..."
8. Celebrate progress, validate challenges, and provide encouragement
9. Make it feel personal and specific to THIS month - avoid generic statements
10. Length: 250-350 words - detailed but not overwhelming

Tone: Warm, detailed, specific to this month, data-driven, supportive, empowering. Make each month's reflection feel unique and meaningful.`;

    let reportText;
    
    // Use mock data if API key is not set, otherwise call Gemini
    if (!genAI || !process.env.GEMINI_API_KEY) {
      console.log('⚠️ GEMINI_API_KEY not set, using mock report');
      reportText = getMockReport({
        month: reportDate.toLocaleString('default', { month: 'long', year: 'numeric' }),
        daysLogged,
        daysInMonth,
        consistencyRate,
        avgEnergy,
        avgMovement,
        avgNutrition,
        avgSleep,
        avgSleepQuality,
        moodSummary,
        topSymptoms,
        sleepPattern,
        energyTrend,
        movementTrend,
        nutritionTrend,
        firstHalfEnergy,
        secondHalfEnergy,
        firstHalfMovement,
        secondHalfMovement,
        firstHalfNutrition,
        secondHalfNutrition,
        cycleCorrelation,
        phaseAverages,
        previousMonthComparison
      });
    } else {
      try {
        // Call Gemini API
        const model = genAI.getGenerativeModel({ 
          model: 'gemini-1.5-flash',
        });

        // Combine system instruction with prompt
        const fullPrompt = `${systemInstruction}\n\n${prompt}`;

        const result = await model.generateContent({
          contents: [{ role: 'user', parts: [{ text: fullPrompt }] }],
          generationConfig: {
            temperature: 0.8, // Slightly higher for more variation between months
            maxOutputTokens: 600, // Increased for more detailed reports
          }
        });

        const response = await result.response;
        reportText = response.text();
      } catch (error) {
        console.error('Gemini API error, using mock report:', error.message);
        reportText = getMockReport({
          month: reportDate.toLocaleString('default', { month: 'long', year: 'numeric' }),
          daysLogged,
          daysInMonth,
          consistencyRate,
          avgEnergy,
          avgMovement,
          avgNutrition,
          moodSummary,
          energyTrend,
          cycleCorrelation
        });
      }
    }

    // Store report with detailed patterns
    const report = new MonthlyReport({
      userId,
      month: firstDay,
      reportText,
      patterns: {
        daysLogged,
        consistencyRate,
        avgEnergy,
        avgMovement,
        avgNutrition,
        avgSleep,
        avgSleepQuality,
        moodSummary,
        topSymptoms,
        sleepPattern,
        cycleCorrelation,
        phaseAverages,
        energyTrend,
        movementTrend,
        nutritionTrend,
        firstHalfEnergy,
        secondHalfEnergy,
        firstHalfMovement,
        secondHalfMovement,
        firstHalfNutrition,
        secondHalfNutrition
      }
    });

    await report.save();

    res.json({
      success: true,
      message: 'Monthly report generated',
      data: report
    });

  } catch (error) {
    console.error('Generate report error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/reports/latest - Get most recent report
router.get('/latest', async (req, res) => {
  try {
    const userId = req.user._id;

    const report = await MonthlyReport.findOne({ userId })
      .sort({ month: -1 })
      .limit(1);

    if (!report) {
      return res.json({
        success: true,
        message: 'No reports found',
        data: null
      });
    }

    res.json({
      success: true,
      data: report
    });
  } catch (error) {
    console.error('Get latest report error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/reports/:reportId - Get specific report
router.get('/:reportId', async (req, res) => {
  try {
    const userId = req.user._id;
    const { reportId } = req.params;

    const report = await MonthlyReport.findOne({
      _id: reportId,
      userId
    });

    if (!report) {
      return res.status(404).json({
        success: false,
        error: 'Report not found'
      });
    }

    res.json({
      success: true,
      data: report
    });
  } catch (error) {
    console.error('Get report error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/reports - Get all reports
router.get('/', async (req, res) => {
  try {
    const userId = req.user._id;

    const reports = await MonthlyReport.find({ userId })
      .sort({ month: -1 });

    res.json({
      success: true,
      count: reports.length,
      data: reports
    });
  } catch (error) {
    console.error('Get reports error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;