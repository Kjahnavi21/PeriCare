const express = require('express');
const router = express.Router();
const ChatHistory = require('../models/ChatHistory');
const DailyLog = require('../models/DailyLog');
const MonthlyReport = require('../models/MonthlyReport');
const CycleData = require('../models/CycleData');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) : null;

// Mock AI responses for testing when API key is not set
function getMockChatResponse(userMessage, context) {
  const lowerMessage = userMessage.toLowerCase();
  
  // Cycle-related questions
  if (lowerMessage.includes('cycle') || lowerMessage.includes('phase') || lowerMessage.includes('period')) {
    let phaseMessage = '';
    if (context.currentPhase === 'Period') {
      phaseMessage = 'During your menstrual phase, rest and gentle self-care are especially important. Many women find that honoring their body\'s need for rest during this time actually supports their overall wellness.';
    } else if (context.currentPhase === 'Follicular') {
      phaseMessage = 'Your energy is building during this phase - this is a great time for starting new projects and activities. Many women feel more optimistic and energetic now.';
    } else if (context.currentPhase === 'Ovulation') {
      phaseMessage = 'You\'re at peak energy! This is typically your strongest and most confident phase. Many women feel most like themselves during ovulation.';
    } else {
      phaseMessage = 'Energy may gradually decrease during this phase - focus on completing tasks and preparing for rest. This is completely normal and your body is doing exactly what it should.';
    }
    return `You're currently in your ${context.currentPhase} phase (Day ${context.cycleDay} of your cycle). ${phaseMessage}`;
  }
  
  // Energy questions - More dynamic responses
  if (lowerMessage.includes('energy') || lowerMessage.includes('tired') || lowerMessage.includes('fatigue') || lowerMessage.includes('exhausted')) {
    const phaseInfo = context.currentPhase !== 'Unknown' 
      ? `You're in your ${context.currentPhase} phase (Day ${context.cycleDay}), and energy fluctuations are completely normal throughout your cycle.`
      : 'Energy levels naturally fluctuate throughout your cycle.';
    
    const sleepNote = context.avgSleepHours && context.avgSleepHours !== 'N/A'
      ? ` I notice you've been averaging ${context.avgSleepHours} hours of sleep.`
      : '';
    
    const energyVariation = parseFloat(context.recentEnergyAvg) < 3
      ? 'Your energy has been on the lower side recently.'
      : parseFloat(context.recentEnergyAvg) >= 4
      ? 'Your energy levels look pretty good overall!'
      : 'Your energy is in a moderate range.';
    
    return `${energyVariation} Looking at your data, your average energy is ${context.recentEnergyAvg}/5.${sleepNote} ${phaseInfo} Many women find that getting 7-8 hours of sleep, eating iron-rich foods, and gentle movement can help support energy. Remember, rest is productive, especially during certain cycle phases.`;
  }
  
  // Movement questions - More dynamic responses
  if (lowerMessage.includes('movement') || lowerMessage.includes('exercise') || lowerMessage.includes('workout') || lowerMessage.includes('activity')) {
    let movementAdvice = 'Listen to your body and honor what feels right.';
    if (context.currentPhase !== 'Unknown') {
      if (context.currentPhase === 'Period' || context.currentPhase === 'Luteal') {
        movementAdvice = 'gentle movement like walking or yoga often feels best.';
      } else if (context.currentPhase === 'Ovulation') {
        movementAdvice = 'this is often a great time for higher intensity activities if you feel up to it.';
      } else {
        movementAdvice = 'moderate to higher intensity activities may feel great.';
      }
      movementAdvice = `During your ${context.currentPhase} phase (Day ${context.cycleDay}), ${movementAdvice}`;
    }
    
    const movementLevel = parseFloat(context.recentMovementAvg) >= 70
      ? 'You\'re doing great with movement!'
      : parseFloat(context.recentMovementAvg) >= 50
      ? 'You\'re maintaining good movement habits.'
      : 'Every bit of movement counts.';
    
    return `${movementLevel} Your movement average is ${context.recentMovementAvg}%. Movement supports your overall wellness, and it's wonderful that you're tracking it. ${movementAdvice} Remember, any movement counts, and rest days are just as important as active days.`;
  }
  
  // Nutrition questions - More dynamic responses
  if (lowerMessage.includes('nutrition') || lowerMessage.includes('food') || lowerMessage.includes('diet') || lowerMessage.includes('eat') || lowerMessage.includes('meal')) {
    let nutritionAdvice = 'Focus on foods that make you feel energized and supported.';
    if (context.currentPhase !== 'Unknown') {
      if (context.currentPhase === 'Period') {
        nutritionAdvice = 'iron-rich foods like leafy greens, lentils, and lean meats are especially important.';
      } else if (context.currentPhase === 'Luteal') {
        nutritionAdvice = 'magnesium-rich foods (dark chocolate, nuts, seeds) can help with PMS symptoms, and complex carbs can support mood.';
      } else if (context.currentPhase === 'Ovulation') {
        nutritionAdvice = 'this is a great time to focus on balanced meals that support your peak energy.';
      } else {
        nutritionAdvice = 'focus on balanced meals that support your energy.';
      }
      nutritionAdvice = `During your ${context.currentPhase} phase (Day ${context.cycleDay}), ${nutritionAdvice}`;
    }
    
    const nutritionLevel = parseFloat(context.recentNutritionAvg) >= 80
      ? 'You\'re doing really well with nutrition!'
      : parseFloat(context.recentNutritionAvg) >= 60
      ? 'You\'re maintaining good nutrition habits.'
      : 'Nutrition is about progress, not perfection.';
    
    return `${nutritionLevel} Your nutrition tracking shows ${context.recentNutritionAvg}% average. Nutrition is about nourishment, not perfection. ${nutritionAdvice} Every choice you make to nourish your body matters.`;
  }
  
  // Symptoms questions - Enhanced with specific symptom handling
  if (lowerMessage.includes('symptom') || lowerMessage.includes('hot flash') || lowerMessage.includes('night sweat') || lowerMessage.includes('pms') || lowerMessage.includes('brain fog') || lowerMessage.includes('mood swing')) {
    const isHotFlash = lowerMessage.includes('hot flash') || lowerMessage.includes('night sweat');
    const isBrainFog = lowerMessage.includes('brain fog');
    const isMoodSwing = lowerMessage.includes('mood swing');
    
    let specificAdvice = '';
    let symptomContext = '';
    
    if (isHotFlash) {
      specificAdvice = "For hot flashes and night sweats, many women find that keeping the room at 18°C, wearing natural fibers like cotton, and avoiding triggers like spicy foods or alcohol can help. Some also find relief with deep breathing exercises when a flash starts.";
    } else if (isBrainFog) {
      specificAdvice = "Brain fog can be really frustrating. Many women find that staying hydrated, getting enough sleep, and breaking tasks into smaller chunks helps. Some also notice it's worse during certain cycle phases.";
    } else if (isMoodSwing) {
      specificAdvice = "Mood swings are very common during perimenopause. Many women find that regular movement, stable blood sugar (eating regularly), and tracking patterns helps them anticipate and manage these shifts.";
    }
    
    // Format symptom names properly
    const formatSymptomName = (symptomStr) => {
      if (!symptomStr || symptomStr === 'None logged') return 'symptoms';
      // Handle symptom strings like "brainFog (1 times)" or "hotFlash, moodSwings"
      return symptomStr
        .split(',')
        .map(s => {
          const name = s.trim().split('(')[0].trim();
          return name
            .replace(/([A-Z])/g, ' $1')
            .replace(/^./, str => str.toUpperCase())
            .trim();
        })
        .join(', ');
    };
    
    const symptomsText = context.topSymptoms !== 'None logged' && context.topSymptoms
      ? `Looking at your logs, you've been tracking ${formatSymptomName(context.topSymptoms)}.`
      : 'You haven\'t logged symptoms yet, but that\'s okay.';
    
    const phaseContext = context.currentPhase !== 'Unknown'
      ? ` It's very common to experience this during your ${context.currentPhase} phase (Day ${context.cycleDay}).`
      : '';
    
    return `${symptomsText}${phaseContext} ${specificAdvice} These experiences are common and valid. Many women find that tracking symptoms helps them notice patterns over time. Remember, what you're experiencing is real and important.`;
  }
  
  // General supportive responses - More flexible and natural
  // Check if it's a general question that doesn't need cycle data
  const isGeneralQuestion = lowerMessage.includes('sad') || lowerMessage.includes('anxious') || 
    lowerMessage.includes('stressed') || lowerMessage.includes('workplace') || 
    lowerMessage.includes('work') || lowerMessage.includes('relationship') ||
    lowerMessage.includes('feel') || lowerMessage.includes('emotion') ||
    lowerMessage.includes('frustrated') || lowerMessage.includes('overwhelmed') ||
    lowerMessage.includes('lonely') || lowerMessage.includes('angry') ||
    lowerMessage.includes('depressed') || lowerMessage.includes('upset');
  
  if (isGeneralQuestion) {
    // Answer naturally without forcing cycle data
    if (lowerMessage.includes('workplace') || lowerMessage.includes('work')) {
      return "Workplace challenges can be really tough. Whether it's stress, feeling undervalued, burnout, or difficult relationships, these feelings are completely valid. Sometimes it helps to identify what specifically is bothering you - is it the workload, the environment, relationships, or something else? I'm here to listen and help you think through this. What's been happening?";
    }
    if (lowerMessage.includes('sad') || lowerMessage.includes('feel sad')) {
      return "I'm sorry you're feeling sad. That's really hard, and your feelings are completely valid. Sometimes sadness comes from specific situations, sometimes it's more general, and sometimes it can be related to stress, exhaustion, or even hormonal shifts during perimenopause. But whatever the source, it's real and it matters. What's been going on that's making you feel this way?";
    }
    if (lowerMessage.includes('anxious') || lowerMessage.includes('anxiety')) {
      return "Anxiety can feel really overwhelming. Many women experience increased anxiety during perimenopause due to hormonal changes, but it can also come from life stress, work, relationships, or just feeling overwhelmed. What's been triggering your anxiety lately?";
    }
    if (lowerMessage.includes('stressed') || lowerMessage.includes('stress')) {
      return "Stress can really take a toll. Whether it's from work, relationships, responsibilities, or just life in general, it's completely understandable to feel stressed. Sometimes identifying the main sources of stress can help, and many women find that certain cycle phases can make stress feel more intense. What's been stressing you out?";
    }
    // Generic emotional support
    return "I hear you, and I'm here for you. Whatever you're feeling is valid. Sometimes emotions can feel more intense during certain cycle phases, but they're also just part of being human. What's on your mind?";
  }
  
  // For wellness-related questions, include data context
  const loggedInfo = context.daysLogged > 0 
    ? `You've logged ${context.daysLogged} days, which shows real commitment to understanding your patterns.`
    : 'Start logging your daily data to get personalized insights.';
  const cycleInfo = context.currentPhase !== 'Unknown'
    ? `You're currently in your ${context.currentPhase} phase (Day ${context.cycleDay}), and I'm here to help you understand what that means for you.`
    : 'Log your period start date to get cycle-specific insights.';
  
  // Add variation based on what they're asking about
  let personalizedNote = '';
  if (lowerMessage.includes('help') || lowerMessage.includes('support')) {
    personalizedNote = "I can help you understand your cycle patterns, energy levels, symptoms, and more. I'm also here for general support and to talk about whatever's on your mind.";
  } else if (lowerMessage.includes('how') || lowerMessage.includes('what') || lowerMessage.includes('why')) {
    personalizedNote = 'Feel free to ask me anything - about your cycle, symptoms, wellness patterns, or just life in general.';
  } else {
    personalizedNote = 'How can I help you today?';
  }
  
  return `I'm here to support you on your wellness journey and in life. ${loggedInfo} ${cycleInfo} ${personalizedNote}`;
}

// POST /api/chat/message - Send a message and get AI response
router.post('/message', async (req, res) => {
  try {
    const { message } = req.body;
    const userId = req.user._id;

    if (!message) {
      return res.status(400).json({ 
        success: false,
        error: 'Message is required' 
      });
    }

    // Load user context
    const userContext = await loadUserContext(userId);

    // Get or create chat history for user
    // CRITICAL: Always retrieve fresh history to ensure we have latest messages
    let chatHistory = await ChatHistory.findOne({ userId });
    
    if (!chatHistory) {
      chatHistory = new ChatHistory({
        userId,
        messages: []
      });
      await chatHistory.save();
    }

    // Get last 20 messages for better context (increased from 10)
    // This ensures follow-up questions have enough context
    // Make sure we have an array (safety check)
    const recentMessages = (chatHistory.messages || []).slice(-20);

    // Build system prompt with user context
    const systemPrompt = buildSystemPrompt(userContext);

    let aiResponse;
    
    // Check if Gemini is actually available
    const isGeminiAvailable = genAI && process.env.GEMINI_API_KEY;
    
    if (isGeminiAvailable) {
      try {
        // Build chat history for Gemini
        const model = genAI.getGenerativeModel({ 
          model: 'gemini-1.5-flash',
        });

        // Prepare history for Gemini (convert roles: 'assistant' -> 'model')
        // CRITICAL: Include ALL recent messages to maintain conversation context
        const history = recentMessages.map(msg => ({
          role: msg.role === 'user' ? 'user' : 'model',
          parts: [{ text: msg.content }]
        }));

        // Log history for debugging
        if (history.length > 0) {
          console.log(`Chat history: ${history.length} messages for user ${userId}`);
        }
        
        // ALWAYS use systemInstruction - never concatenate with user message
        // Include history even if empty (empty array is fine for Gemini)
        const chatConfig = {
          systemInstruction: systemPrompt,
          generationConfig: {
            temperature: 1.0,
            maxOutputTokens: 800,
          },
        };
        
        // Only add history if there are previous messages
        if (history.length > 0) {
          chatConfig.history = history;
        }

        // Start chat with history - this maintains conversation context
        const chat = model.startChat(chatConfig);
        
        // Send ONLY the user's message - Gemini will use history for context
        const result = await chat.sendMessage(message);
        const response = await result.response;
        aiResponse = response.text();
      } catch (error) {
        console.error('Gemini API error, using mock response:', error.message, error);
        aiResponse = getMockChatResponse(message, userContext);
      }
    } else {
      // If no API key, use the enhanced mock function
      console.log('⚠️ GEMINI_API_KEY not set, using mock chat response');
      aiResponse = getMockChatResponse(message, userContext);
    }

    // Add user message and AI response to chat history
    // CRITICAL: Save messages to maintain conversation context for follow-up questions
    chatHistory.messages.push({
      role: 'user',
      content: message,
      timestamp: new Date()
    });

    chatHistory.messages.push({
      role: 'assistant',
      content: aiResponse,
      timestamp: new Date()
    });

    // Keep only last 50 messages to prevent database bloat
    // This ensures we always have recent context without storing too much
    if (chatHistory.messages.length > 50) {
      chatHistory.messages = chatHistory.messages.slice(-50);
    }

    chatHistory.lastUpdated = new Date();
    await chatHistory.save();

    res.json({
      success: true,
      message: aiResponse,
      timestamp: new Date()
    });

  } catch (error) {
    console.error('Chat message error:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// GET /api/chat/history - Get conversation history
router.get('/history', async (req, res) => {
  try {
    const userId = req.user._id;

    const chatHistory = await ChatHistory.findOne({ userId });

    if (!chatHistory || chatHistory.messages.length === 0) {
      return res.json({
        success: true,
        message: 'No chat history found',
        data: []
      });
    }

    res.json({
      success: true,
      count: chatHistory.messages.length,
      data: chatHistory.messages
    });

  } catch (error) {
    console.error('Chat history error:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Helper function to load user context
async function loadUserContext(userId) {
  try {
    // Get current cycle phase
    const currentCycle = await CycleData.findOne({ userId })
      .sort({ periodStartDate: -1 })
      .limit(1);

    let currentPhase = 'Unknown';
    let cycleDay = 0;

    if (currentCycle) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const daysSincePeriod = Math.floor(
        (today - currentCycle.periodStartDate) / (1000 * 60 * 60 * 24)
      );
      cycleDay = daysSincePeriod + 1;

      if (daysSincePeriod >= 0 && daysSincePeriod <= 7) {
        currentPhase = 'Period';
      } else if (daysSincePeriod > 7 && daysSincePeriod <= 14) {
        currentPhase = 'Follicular';
      } else if (daysSincePeriod > 14 && daysSincePeriod <= 17) {
        currentPhase = 'Ovulation';
      } else {
        currentPhase = 'Luteal';
      }
    }

    // Get recent daily logs (last 30 days for comprehensive context)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentLogs = await DailyLog.find({
      userId,
      date: { $gte: thirtyDaysAgo }
    })
      .sort({ date: -1 })
      .select('date energy mood movement nutrition sleepHours sleepQuality symptoms dayKeywords');

    // Calculate averages
    const avgEnergy = recentLogs.length > 0
      ? (recentLogs.reduce((sum, log) => sum + log.energy, 0) / recentLogs.length).toFixed(1)
      : 'N/A';

    const avgMovement = recentLogs.length > 0
      ? (recentLogs.reduce((sum, log) => sum + log.movement, 0) / recentLogs.length).toFixed(0)
      : 'N/A';

    const avgNutrition = recentLogs.length > 0
      ? (recentLogs.reduce((sum, log) => sum + log.nutrition, 0) / recentLogs.length).toFixed(0)
      : 'N/A';

    // Sleep data
    const sleepLogs = recentLogs.filter(log => log.sleepHours !== undefined);
    const avgSleepHours = sleepLogs.length > 0
      ? (sleepLogs.reduce((sum, log) => sum + (log.sleepHours || 0), 0) / sleepLogs.length).toFixed(1)
      : 'N/A';
    const avgSleepQuality = sleepLogs.length > 0
      ? (sleepLogs.reduce((sum, log) => sum + (log.sleepQuality || 0), 0) / sleepLogs.length).toFixed(1)
      : 'N/A';

    // Symptom analysis
    const symptomCounts = {};
    recentLogs.forEach(log => {
      if (log.symptoms && Array.isArray(log.symptoms)) {
        log.symptoms.forEach(s => {
          symptomCounts[s.name] = (symptomCounts[s.name] || 0) + 1;
        });
      }
    });
    const topSymptoms = Object.entries(symptomCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([name, count]) => `${name} (${count} times)`)
      .join(', ') || 'None logged';

    // Day keywords analysis
    const allKeywords = recentLogs
      .flatMap(log => log.dayKeywords || [])
      .filter(Boolean);
    const keywordCounts = {};
    allKeywords.forEach(keyword => {
      keywordCounts[keyword.toLowerCase()] = (keywordCounts[keyword.toLowerCase()] || 0) + 1;
    });
    const topKeywords = Object.entries(keywordCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([keyword, count]) => `${keyword} (${count}x)`)
      .join(', ') || 'None logged';

    // Get recent moods
    const recentMoods = recentLogs
      .map(log => log.mood)
      .filter(Boolean)
      .slice(0, 7);

    // Get latest monthly report with full patterns
    const latestReport = await MonthlyReport.findOne({ userId })
      .sort({ generatedAt: -1 })
      .select('reportText patterns');

    // Get plant growth data
    const User = require('../models/User');
    const user = await User.findById(userId);
    const plantScore = user?.plantGrowthScore || 0;

    // Get cycle history for more context
    const cycleHistory = await CycleData.find({ userId })
      .sort({ periodStartDate: -1 })
      .limit(6); // Last 6 cycles

    // Calculate average cycle length
    let averageCycleLength = null;
    if (cycleHistory.length > 1) {
      const cycleLengths = [];
      for (let i = 0; i < cycleHistory.length - 1; i++) {
        const length = Math.floor(
          (cycleHistory[i].periodStartDate - cycleHistory[i + 1].periodStartDate) / (1000 * 60 * 60 * 24)
        );
        cycleLengths.push(length);
      }
      if (cycleLengths.length > 0) {
        averageCycleLength = Math.round(
          cycleLengths.reduce((sum, len) => sum + len, 0) / cycleLengths.length
        );
      }
    }

    // Get phase-specific insights from cycle tracker
    let phaseInsights = '';
    if (currentCycle) {
      const phaseNames = {
        Period: 'Menstrual',
        Follicular: 'Follicular',
        Ovulation: 'Ovulation',
        Luteal: 'Luteal'
      };
      
      // Calculate what to expect in current phase based on historical data
      const phaseLogs = recentLogs.filter(log => {
        const logDate = new Date(log.date);
        const logDaysSince = Math.floor(
          (logDate - currentCycle.periodStartDate) / (1000 * 60 * 60 * 24)
        );
        let logPhase = 'Period';
        if (logDaysSince > 7 && logDaysSince <= 14) logPhase = 'Follicular';
        else if (logDaysSince > 14 && logDaysSince <= 17) logPhase = 'Ovulation';
        else if (logDaysSince > 17) logPhase = 'Luteal';
        return logPhase === currentPhase;
      });

      if (phaseLogs.length > 0) {
        const phaseEnergy = (phaseLogs.reduce((sum, log) => sum + log.energy, 0) / phaseLogs.length).toFixed(1);
        const phaseMovement = Math.round(phaseLogs.reduce((sum, log) => sum + log.movement, 0) / phaseLogs.length);
        phaseInsights = `In ${phaseNames[currentPhase]} phase, your average energy is ${phaseEnergy}/5 and movement is ${phaseMovement}%.`;
      }
    }

    // Get last period date for context
    const lastPeriodDate = currentCycle?.periodStartDate 
      ? new Date(currentCycle.periodStartDate).toLocaleDateString('default', { month: 'long', day: 'numeric' })
      : 'Not logged';

    return {
      currentPhase,
      cycleDay,
      recentEnergyAvg: avgEnergy,
      recentMovementAvg: avgMovement,
      recentNutritionAvg: avgNutrition,
      avgSleepHours,
      avgSleepQuality,
      topSymptoms,
      topKeywords,
      recentMoods,
      daysLogged: recentLogs.length,
      latestReport: latestReport?.reportText || 'No report available yet',
      patterns: latestReport?.patterns || {},
      plantScore,
      averageCycleLength,
      phaseInsights,
      lastPeriodDate,
      cyclesTracked: cycleHistory.length
    };

  } catch (error) {
    console.error('Error loading user context:', error);
    return {
      currentPhase: 'Unknown',
      cycleDay: 0,
      recentEnergyAvg: 'N/A',
      recentMovementAvg: 'N/A',
      recentNutritionAvg: 'N/A',
      recentMoods: [],
      latestReport: 'Unable to load context',
      patterns: {}
    };
  }
}

// Helper function to build system prompt
function buildSystemPrompt(context) {
  const moodsList = context.recentMoods.length > 0 
    ? context.recentMoods.join(', ') 
    : 'No recent mood data';

  const patternsText = Object.keys(context.patterns).length > 0
    ? Object.entries(context.patterns)
        .map(([key, value]) => `${key}: ${value}`)
        .join(', ')
    : 'No patterns identified yet';

  return `You are Lily, a warm, emotionally intelligent AI companion inside Bloom, a perimenopause wellness app.

You are first and foremost a supportive, natural conversational partner — like a trusted friend who listens well and responds thoughtfully.

You CAN help with:
- Wellness, hormones, symptoms, and cycle-related questions
- Work, relationships, stress, emotions, and daily life
- Open-ended questions, curiosity, or casual conversation

You have access to the user's wellness data below.
Use it ONLY when it clearly adds value to the conversation.
If it's not relevant, ignore it completely and respond naturally.

Do NOT force wellness, cycles, or data into responses.
Do NOT explain your role unless asked.
Do NOT sound clinical, robotic, or instructional.

Speak like a real human:
- Warm
- Reassuring
- Curious
- Emotionally aware
- Conversational

USER DATA (optional context):
- Cycle phase: ${context.currentPhase} (Day ${context.cycleDay})
- Energy: ${context.recentEnergyAvg}/5
- Movement: ${context.recentMovementAvg}%
- Nutrition: ${context.recentNutritionAvg}%
- Sleep: ${context.avgSleepHours} hrs
- Symptoms: ${context.topSymptoms}
- Recent moods: ${moodsList}

Respond naturally. Be present. Be human.`;
}

module.exports = router;