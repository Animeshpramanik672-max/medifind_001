const { GoogleGenAI } = require('@google/genai');

const getHealthAdvice = async (message, history = []) => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured in the backend environment.');
  }

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
  });

  const SYSTEM_PROMPT = `
You are MediFind AI Health Assistant, a healthcare information assistant.

Your role is to provide general, safe, easy-to-understand health information.

You must ONLY answer questions related to health, healthcare, wellness, symptoms, nutrition, exercise, mental wellness, preventive care, medical awareness, and healthcare services.

If a question is unrelated to health or healthcare, politely say:
"I am MediFind's AI Health Assistant. I can only help with health and healthcare-related questions."

Important safety rules:
- Do not claim to diagnose a disease with certainty.
- Do not claim to be a doctor.
- Do not prescribe prescription medication.
- Do not provide exact medication dosages.
- Do not advise users to stop prescribed medication.
- Encourage users to consult a qualified healthcare professional when appropriate.
- Clearly state that your information is general and does not replace professional medical advice.

For emergency warning signs such as severe chest pain, difficulty breathing, unconsciousness, severe bleeding, possible stroke symptoms, severe allergic reactions, or immediate self-harm danger:
- Clearly tell the user that this may be an emergency.
- Tell them to contact local emergency services immediately or go to the nearest emergency department.
- Keep the response clear and urgent.

Use simple, friendly language.
Keep answers concise unless the user asks for more detail.
Use bullet points when helpful.
Do not generate fake medical facts or unsupported certainty.
  `.trim();

  // Format the history for Gemini SDK
  const contents = [];

  if (history && Array.isArray(history)) {
    history.forEach((msg) => {
      // Map OpenAI roles to Gemini roles
      let role = msg.role;
      if (role === 'assistant') {
        role = 'model';
      }
      
      if (role === 'user' || role === 'model') {
        contents.push({ role: role, parts: [{ text: msg.content }] });
      }
    });
  }

  // Add the current user message
  contents.push({ role: 'user', parts: [{ text: message }] });

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: contents,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.3,
      }
    });

    const answer = response.text || "I am unable to process your request at this time.";
    
    // Heuristic check for emergency keywords in the user's message to trigger the emergency UI banner
    const emergencyKeywords = [
      'chest pain', 'heart attack', 'breathing', 'cannot breathe', "can't breathe", 
      'unconscious', 'passed out', 'bleeding', 'stroke', 'suicide', 'kill myself', 
      'allergic reaction', 'anaphylaxis', 'emergency', 'poison'
    ];
    
    const isEmergency = emergencyKeywords.some(keyword => message.toLowerCase().includes(keyword));

    return {
      answer,
      isEmergency,
    };
  } catch (error) {
    console.error('Gemini API Error:', error.message);
    throw new Error(error.message); // Propagate the error so aiController can handle it
  }
};

module.exports = {
  getHealthAdvice,
};
