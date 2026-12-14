import api from './api';

/**
 * Sends a message to the AI Health Assistant.
 * 
 * @param {string} message - The user's message.
 * @param {Array} history - The chat history.
 * @returns {Promise<Object>} - Contains { answer, isEmergency }
 */
export const sendAiChatMessage = async (message, history = [], userLocation = null) => {
  try {
    const response = await api.post('/api/ai/chat', {
      message,
      history,
      userLocation,
    });
    return response.data;
  } catch (error) {
    console.error('AI Chat Error:', error);
    
    // Check if it's a specific rate limit or known error with a message
    if (error.response && error.response.data && error.response.data.message) {
      throw new Error(error.response.data.message);
    }
    
    throw new Error('Sorry, the AI Health Assistant is temporarily unavailable. Please try again later.');
  }
};
