const express = require('express');
const router = express.Router();
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) : null;

// Mock affirmations for testing when API key is not set
const mockAffirmations = [
  "You are exactly where you need to be on your journey.",
  "Your body is wise and knows how to care for itself.",
  "Every day you show up for yourself is a victory.",
  "You are strong, resilient, and beautifully human.",
  "Your experience is valid and your feelings matter.",
  "Growth happens in small, consistent steps.",
  "You deserve compassion, especially from yourself.",
  "This phase of life is a transformation, not a decline.",
];

// GET /api/affirmations - Get a random AI-powered affirmation
router.get('/', async (req, res) => {
  try {
    let affirmation;
    
    // Use mock data if API key is not set, otherwise call Gemini
    if (!genAI || !process.env.GEMINI_API_KEY) {
      console.log('⚠️ GEMINI_API_KEY not set, using mock affirmation');
      affirmation = mockAffirmations[Math.floor(Math.random() * mockAffirmations.length)];
    } else {
      try {
        const prompt = `You are Lily, a warm and supportive AI companion for perimenopausal women. Generate a short, empowering affirmation (1-2 sentences, maximum 100 words) that is:
- Warm and supportive
- Specific to the perimenopause journey
- Empowering and validating
- Gentle and encouraging
- Focused on self-compassion and growth

Make it feel personal and meaningful. Return ONLY the affirmation text, no quotes or extra formatting.`;

        const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
        const result = await model.generateContent({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.8,
            maxOutputTokens: 150,
          }
        });

        const response = await result.response;
        affirmation = response.text().trim();
        
        // Remove quotes if present
        affirmation = affirmation.replace(/^["']|["']$/g, '');
      } catch (error) {
        console.error('Gemini API error, using mock affirmation:', error.message);
        affirmation = mockAffirmations[Math.floor(Math.random() * mockAffirmations.length)];
      }
    }

    res.json({
      success: true,
      affirmation: affirmation,
      timestamp: new Date()
    });
  } catch (error) {
    console.error('Get affirmation error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      affirmation: mockAffirmations[Math.floor(Math.random() * mockAffirmations.length)]
    });
  }
});

module.exports = router;
