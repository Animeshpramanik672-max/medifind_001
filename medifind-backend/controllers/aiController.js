const { getHealthAdvice } = require('../services/aiService');

/**
 * @desc    Chat with AI Health Assistant
 * @route   POST /api/ai/chat
 * @access  Private (User/Patient/Doctor)
 */
const chatWithAI = async (req, res) => {
  try {
    const { message, history, userLocation } = req.body;

    if (!message || typeof message !== 'string' || message.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Message is required and must be a non-empty string.',
      });
    }

    if (message.length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Message exceeds the 1000 character limit.',
      });
    }

    // Process the message through the Doctor & Hospital Recommendation AI Service
    const {
      answer,
      isEmergency,
      recommendedSpecialty,
      recommendedDoctors,
      recommendedHospitals,
    } = await getHealthAdvice(message, history, userLocation);

    return res.status(200).json({
      success: true,
      answer,
      isEmergency,
      recommendedSpecialty,
      recommendedDoctors: recommendedDoctors || [],
      recommendedHospitals: recommendedHospitals || [],
    });
  } catch (error) {
    console.error('AI Controller Error:', error.message);
    
    // Check if error is related to missing API key configuration
    if (error.message.includes('GEMINI_API_KEY is not configured')) {
      return res.status(503).json({
        success: false,
        message: 'Sorry, the AI Health Assistant is temporarily unavailable. Please try again later.',
      });
    }

    if (error.message.includes('429') || error.message.toLowerCase().includes('quota')) {
      return res.status(429).json({
        success: false,
        message: 'The Gemini API key provided has exceeded its quota. Please check your Google AI Studio account.',
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Sorry, the AI Health Assistant is temporarily unavailable. Please try again later.',
    });
  }
};

module.exports = {
  chatWithAI,
};
