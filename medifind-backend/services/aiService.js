const { GoogleGenAI } = require('@google/genai');
const Doctor = require('../models/Doctor');
const Hospital = require('../models/Hospital');

const SCOPE_REFUSAL =
  "I am MediFind's Doctor & Hospital Recommendation Assistant. I can only answer questions about finding doctors, recommending the right medical specialist for your health concerns, and discovering hospitals.";

const EMERGENCY_KEYWORDS = [
  'chest pain', 'heart attack', 'breathing', 'cannot breathe', "can't breathe",
  'unconscious', 'passed out', 'severe bleeding', 'bleeding', 'stroke', 'suicide',
  'kill myself', 'allergic reaction', 'anaphylaxis', 'emergency', 'poison', 'ambulance', 'sos',
];

// Map patient health concerns / symptoms to relevant medical specialties
const SYMPTOM_SPECIALTY_RULES = [
  {
    specialty: 'Cardiologist',
    aliases: ['cardiology', 'cardiologist', 'heart'],
    keywords: ['chest pain', 'heart', 'palpitation', 'palpitations', 'bp', 'blood pressure', 'hypertension', 'cardiac', 'ecg', 'cholesterol', 'angina'],
  },
  {
    specialty: 'Dermatologist',
    aliases: ['dermatology', 'dermatologist', 'skin'],
    keywords: ['skin', 'rash', 'acne', 'pimple', 'pimples', 'eczema', 'itch', 'itching', 'allergy', 'hair fall', 'hair loss', 'dandruff', 'fungal', 'psoriasis'],
  },
  {
    specialty: 'Pediatrician',
    aliases: ['pediatrics', 'pediatrician', 'child'],
    keywords: ['child', 'kid', 'kids', 'baby', 'infant', 'newborn', 'toddler', 'pediatric', 'vaccination', 'son', 'daughter'],
  },
  {
    specialty: 'Orthopedic',
    aliases: ['orthopedic', 'orthopedics', 'ortho'],
    keywords: ['bone', 'fracture', 'joint', 'knee', 'back pain', 'spine', 'arthritis', 'sprain', 'shoulder', 'neck pain', 'muscle pain', 'orthopedic'],
  },
  {
    specialty: 'Neurologist',
    aliases: ['neurology', 'neurologist', 'neuro'],
    keywords: ['migraine', 'seizure', 'stroke', 'vertigo', 'numbness', 'nerve', 'tremor', 'paralysis', 'neuro', 'memory loss', 'epilepsy'],
  },
  {
    specialty: 'Dentist',
    aliases: ['dentist', 'dental', 'dentistry'],
    keywords: ['tooth', 'teeth', 'toothache', 'dental', 'gum', 'gums', 'cavity', 'jaw', 'root canal', 'braces'],
  },
  {
    specialty: 'Ophthalmologist',
    aliases: ['ophthalmologist', 'ophthalmology', 'eye'],
    keywords: ['eye', 'eyes', 'vision', 'blurry', 'cataract', 'glaucoma', 'spectacles', 'red eye'],
  },
  {
    specialty: 'Gynecologist',
    aliases: ['gynecologist', 'gynecology', 'maternity', 'obstetrics'],
    keywords: ['pregnancy', 'pregnant', 'maternity', 'period', 'periods', 'pcos', 'pcod', 'gynec', 'gynecology', 'obstetrics', 'pelvic'],
  },
  {
    specialty: 'ENT Specialist',
    aliases: ['ent', 'otolaryngologist', 'ear nose throat'],
    keywords: ['ear', 'earache', 'sinus', 'throat', 'tonsil', 'tonsils', 'hearing', 'nosebleed', 'snoring', 'ent'],
  },
  {
    specialty: 'Gastroenterologist',
    aliases: ['gastroenterologist', 'gastroenterology', 'gastro'],
    keywords: ['stomach', 'gastric', 'acidity', 'ulcer', 'liver', 'jaundice', 'diarrhea', 'constipation', 'abdominal', 'vomiting', 'digestion'],
  },
  {
    specialty: 'Pulmonologist',
    aliases: ['pulmonologist', 'pulmonology', 'chest'],
    keywords: ['asthma', 'breathing', 'shortness of breath', 'cough', 'lung', 'lungs', 'pneumonia', 'bronchitis', 'wheezing'],
  },
  {
    specialty: 'Psychiatrist',
    aliases: ['psychiatrist', 'psychiatry', 'mental health'],
    keywords: ['anxiety', 'depression', 'stress', 'insomnia', 'sleep', 'panic', 'mental health', 'trauma', 'ocd'],
  },
  {
    specialty: 'General Physician',
    aliases: ['general physician', 'general medicine', 'mbbs', 'internal medicine'],
    keywords: ['fever', 'cold', 'flu', 'headache', 'weakness', 'fatigue', 'infection', 'diabetes', 'thyroid', 'checkup', 'body ache', 'dizziness', 'health issue', 'sick', 'ill', 'pain'],
  },
];

const GREETING_REGEX = /^(hi|hello|hey|namaste|good morning|good afternoon|good evening|help|what can you do|who are you)\b[!.? ]*$/i;

const DOMAIN_ACTION_KEYWORDS = [
  'doctor', 'doctors', 'dr', 'specialist', 'specialists', 'physician', 'surgeon', 'consult', 'consultation', 'appointment', 'book',
  'hospital', 'hospitals', 'clinic', 'clinics', 'emergency', 'ambulance', 'icu', 'bed', 'beds', 'ward', 'medical center', 'medifind',
  'recommend', 'suggest', 'find', 'search', 'near', 'nearby', 'closest', 'best', 'available', 'health', 'symptom', 'symptoms', 'treatment', 'care', 'checkup',
];

const OFF_TOPIC_KEYWORDS = [
  'recipe', 'cook', 'movie', 'song', 'music', 'cricket', 'football', 'code', 'javascript', 'python', 'java',
  'homework', 'essay', 'poem', 'joke', 'weather', 'stock', 'crypto', 'bitcoin', 'politics', 'election', 'translate',
];

const haversineKm = (lat1, lng1, lat2, lng2) => {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
};

/**
 * Determine matched specialties & whether query belongs strictly to MediFind Doctor/Hospital recommendations
 */
const analyzeQuery = (message, history = []) => {
  const lower = message.toLowerCase();

  if (GREETING_REGEX.test(message.trim())) {
    return { inScope: true, isGreeting: true, matchedRules: [], wantsDoctor: true, wantsHospital: true };
  }

  const matchedRules = SYMPTOM_SPECIALTY_RULES.filter((rule) =>
    [...rule.aliases, ...rule.keywords].some((kw) => lower.includes(kw))
  );

  const wantsDoctor =
    matchedRules.length > 0 ||
    ['doctor', 'doctors', 'dr ', 'specialist', 'physician', 'surgeon', 'appointment', 'book', 'consult'].some((k) =>
      lower.includes(k)
    );

  const wantsHospital = [
    'hospital', 'hospitals', 'clinic', 'emergency', 'ambulance', 'icu', 'bed', 'beds', 'ward', 'nearby', 'near me',
  ].some((k) => lower.includes(k));

  const hasDomainKeyword = DOMAIN_ACTION_KEYWORDS.some((k) => lower.includes(k));
  const hasOffTopicKeyword = OFF_TOPIC_KEYWORDS.some((k) => new RegExp(`\\b${k}\\b`, 'i').test(lower));

  // Allow brief follow-ups (e.g. "in Kolkata", "show me more") only when prior turn discussed doctors/hospitals
  const hadPriorContext =
    Array.isArray(history) &&
    history.some((m) =>
      DOMAIN_ACTION_KEYWORDS.some((k) => String(m?.content || '').toLowerCase().includes(k))
    );
  const isShortFollowUp = hadPriorContext && message.trim().split(/\s+/).length <= 5 && !hasOffTopicKeyword;

  const inScope = !hasOffTopicKeyword && (matchedRules.length > 0 || hasDomainKeyword || isShortFollowUp);

  return {
    inScope,
    isGreeting: false,
    matchedRules,
    wantsDoctor: wantsDoctor || matchedRules.length > 0 || (!wantsHospital && inScope),
    wantsHospital,
  };
};

/**
 * Retrieve and rank matching verified Doctors and approved Hospitals from MongoDB
 */
const findMatchingDirectoryRecords = async (message, analysis, userLocation = null) => {
  const lower = message.toLowerCase();
  const tokens = lower
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  const targetAliases = analysis.matchedRules.flatMap((r) => r.aliases);
  const hasCoords =
    userLocation &&
    typeof userLocation.lat === 'number' &&
    typeof userLocation.lng === 'number' &&
    !Number.isNaN(userLocation.lat) &&
    !Number.isNaN(userLocation.lng);

  let recommendedDoctors = [];
  let recommendedHospitals = [];

  if (analysis.wantsDoctor || analysis.matchedRules.length > 0) {
    const rawDoctors = await Doctor.find({
      isActive: { $ne: false },
      $or: [{ verificationStatus: 'approved' }, { isApproved: true }],
    })
      .select('name specialization experienceYears consultationFee clinicAddress city state hospitalName averageRating totalRatings location')
      .lean();

    recommendedDoctors = rawDoctors
      .map((doc) => {
        const hay = `${doc.name || ''} ${doc.specialization || ''} ${doc.hospitalName || ''} ${doc.city || ''} ${doc.clinicAddress || ''}`.toLowerCase();
        let score = 0;

        if (targetAliases.length > 0) {
          if (targetAliases.some((a) => (doc.specialization || '').toLowerCase().includes(a) || hay.includes(a))) {
            score += 20;
          }
        }
        tokens.forEach((tok) => {
          if (hay.includes(tok)) score += 4;
        });

        let distanceKm = null;
        const coords = doc.location?.coordinates;
        if (hasCoords && Array.isArray(coords) && coords.length === 2 && (coords[0] !== 0 || coords[1] !== 0)) {
          distanceKm = haversineKm(userLocation.lat, userLocation.lng, coords[1], coords[0]);
          if (distanceKm <= 25) score += 6;
        }

        score += Number(doc.averageRating || 0);
        return {
          _id: String(doc._id),
          name: doc.name,
          specialization: doc.specialization || 'General Physician',
          experienceYears: doc.experienceYears || 0,
          consultationFee: doc.consultationFee || 0,
          hospitalName: doc.hospitalName || doc.clinicAddress || '',
          city: doc.city || '',
          averageRating: Number(doc.averageRating || 0),
          distanceKm,
          _score: score,
        };
      })
      .sort((a, b) => b._score - a._score)
      .slice(0, 4)
      .map(({ _score, ...rest }) => rest);
  }

  if (analysis.wantsHospital || lower.includes('emergency') || lower.includes('ambulance') || recommendedDoctors.length === 0) {
    const rawHospitals = await Hospital.find({
      isActive: { $ne: false },
      verificationStatus: 'approved',
      isApproved: true,
    })
      .select('hospitalName hospitalType phone address city state emergencyService is24Hours numberOfBeds availableBeds specialtyDepartments specialties rating location')
      .lean();

    recommendedHospitals = rawHospitals
      .map((hosp) => {
        const specs = [
          ...(hosp.specialtyDepartments || []),
          ...(hosp.specialties || []),
        ].map((s) => (typeof s === 'string' ? s : s?.name || '')).join(' ');
        const city = hosp.address?.city || hosp.city || '';
        const fullAddr = hosp.address?.fullAddress || city;
        const hay = `${hosp.hospitalName || ''} ${hosp.hospitalType || ''} ${city} ${fullAddr} ${specs}`.toLowerCase();

        let score = 0;
        if (lower.includes('emergency') && hosp.emergencyService) score += 15;
        if (targetAliases.some((a) => hay.includes(a))) score += 12;
        tokens.forEach((tok) => {
          if (hay.includes(tok)) score += 4;
        });

        let distanceKm = null;
        const coords = hosp.location?.coordinates;
        if (hasCoords && Array.isArray(coords) && coords.length === 2 && (coords[0] !== 0 || coords[1] !== 0)) {
          distanceKm = haversineKm(userLocation.lat, userLocation.lng, coords[1], coords[0]);
          if (distanceKm <= 25) score += 8;
        }

        if (hosp.availableBeds > 0) score += 3;
        return {
          _id: String(hosp._id),
          hospitalName: hosp.hospitalName,
          hospitalType: hosp.hospitalType || 'General Hospital',
          phone: hosp.phone || '',
          address: fullAddr,
          city,
          emergencyService: Boolean(hosp.emergencyService),
          availableBeds: hosp.availableBeds ?? hosp.numberOfBeds ?? 0,
          rating: Number(hosp.rating || 4.8),
          distanceKm,
          _score: score,
        };
      })
      .sort((a, b) => b._score - a._score)
      .slice(0, 4)
      .map(({ _score, ...rest }) => rest);
  }

  return { recommendedDoctors, recommendedHospitals };
};

/**
 * Deterministic fallback text response using real database matches if Gemini is unavailable/quota-limited
 */
const buildDatabaseFallbackAnswer = (analysis, recommendedDoctors, recommendedHospitals, isEmergency) => {
  if (analysis.isGreeting) {
    return (
      "Hello! I am MediFind's Doctor & Hospital Recommendation Assistant.\n\n" +
      '- **Find Doctors:** Ask for a specialty, city, or doctor name.\n' +
      '- **Health-Related Doctor Recommendations:** Describe your symptoms or health concern, and I will suggest the right medical specialist and matching doctors.\n' +
      '- **Find Hospitals:** Ask for nearby hospitals, 24/7 emergency hospitals, or bed availability.'
    );
  }

  const lines = [];
  if (isEmergency) {
    lines.push('**Urgent Medical Warning:** Your message mentions symptoms that may require immediate emergency care. Please use the **Emergency SOS** tool or go to the nearest emergency hospital right away.');
  }

  const primarySpecialty = analysis.matchedRules[0]?.specialty;
  if (primarySpecialty) {
    lines.push(`Based on your health concern, consulting a **${primarySpecialty}** is recommended (for general guidance only—not a medical diagnosis).`);
  }

  if (recommendedDoctors.length > 0) {
    lines.push('**Recommended MediFind Doctors:**');
    recommendedDoctors.forEach((d) => {
      const feeText = d.consultationFee ? ` · Fee: ₹${d.consultationFee}` : '';
      const locText = d.hospitalName || d.city ? ` (${[d.hospitalName, d.city].filter(Boolean).join(', ')})` : '';
      lines.push(`- **Dr. ${d.name}** — ${d.specialization}${locText}${feeText}`);
    });
  } else if (analysis.wantsDoctor) {
    lines.push(`No exact verified ${primarySpecialty || 'doctor'} matched in the directory filter right now. You can browse all verified specialists in **Find Doctors**.`);
  }

  if (recommendedHospitals.length > 0) {
    lines.push('**Recommended MediFind Hospitals:**');
    recommendedHospitals.forEach((h) => {
      const emgText = h.emergencyService ? ' · 24/7 Emergency' : '';
      const bedText = h.availableBeds ? ` · ${h.availableBeds} beds available` : '';
      lines.push(`- **${h.hospitalName}** — ${h.city || h.address || 'Registered Hospital'}${emgText}${bedText}`);
    });
  }

  return lines.join('\n\n');
};

const getHealthAdvice = async (message, history = [], userLocation = null) => {
  const isEmergency = EMERGENCY_KEYWORDS.some((kw) => message.toLowerCase().includes(kw));
  const analysis = analyzeQuery(message, history);

  // Enforce strict domain scoping immediately before touching Gemini
  if (!analysis.inScope) {
    return {
      answer: SCOPE_REFUSAL,
      isEmergency: false,
      recommendedSpecialty: null,
      recommendedDoctors: [],
      recommendedHospitals: [],
    };
  }

  const { recommendedDoctors, recommendedHospitals } = await findMatchingDirectoryRecords(
    message,
    analysis,
    userLocation
  );
  const recommendedSpecialty = analysis.matchedRules[0]?.specialty || null;

  if (analysis.isGreeting) {
    return {
      answer: buildDatabaseFallbackAnswer(analysis, recommendedDoctors, recommendedHospitals, false),
      isEmergency: false,
      recommendedSpecialty: null,
      recommendedDoctors: [],
      recommendedHospitals: [],
    };
  }

  if (!process.env.GEMINI_API_KEY) {
    return {
      answer: buildDatabaseFallbackAnswer(analysis, recommendedDoctors, recommendedHospitals, isEmergency),
      isEmergency,
      recommendedSpecialty,
      recommendedDoctors,
      recommendedHospitals,
    };
  }

  const directoryContext = JSON.stringify({
    suggestedSpecialtyForSymptoms: recommendedSpecialty,
    verifiedDoctorsInMediFind: recommendedDoctors,
    approvedHospitalsInMediFind: recommendedHospitals,
  });

  const SYSTEM_PROMPT = `
You are MediFind's Doctor & Hospital Recommendation Assistant.

STRICT SCOPE RULE (MANDATORY):
You must ONLY answer questions about:
1. Finding doctors on MediFind (by specialty, city, hospital, fee, or name).
2. Suggesting the right medical specialist doctor based on a user's health concern or symptoms.
3. Finding and recommending hospitals (including 24/7 emergency hospitals, specialties, and bed availability).

If the user asks ANYTHING outside doctor finding, health-related doctor recommendations, or hospital recommendations (such as coding, general trivia, cooking, weather, sports, movies, essays, or general wellness plans unrelated to choosing a doctor or hospital), reply ONLY with:
"${SCOPE_REFUSAL}"

DATA GROUNDING & SAFETY RULES:
- Use ONLY the verified doctors and hospitals provided in DIRECTORY_CONTEXT below. NEVER invent or fabricate any doctor name, hospital name, phone number, address, fee, or rating.
- If the user describes symptoms or a health condition:
  - Recommend the appropriate specialist type (e.g., Cardiologist, Dermatologist, Pediatrician, Orthopedic, General Physician).
  - Briefly explain why that specialist is relevant, and recommend matching doctors/hospitals from DIRECTORY_CONTEXT if available.
  - If DIRECTORY_CONTEXT has no matching doctor/hospital, state honestly that none currently match in the MediFind directory and direct them to the Find Doctors or Hospitals page.
- Do NOT diagnose diseases with certainty, prescribe medications, or give drug dosages.
- For emergency symptoms (chest pain, breathing difficulty, unconsciousness, severe bleeding, stroke), urge them to immediately contact emergency services or use MediFind Emergency SOS.
- Keep responses concise, friendly, and formatted with short bullet points.

DIRECTORY_CONTEXT:
${directoryContext}
  `.trim();

  const contents = [];
  if (Array.isArray(history)) {
    history.slice(-10).forEach((msg) => {
      const role = msg.role === 'assistant' ? 'model' : msg.role;
      if ((role === 'user' || role === 'model') && typeof msg.content === 'string') {
        contents.push({ role, parts: [{ text: msg.content }] });
      }
    });
  }
  contents.push({ role: 'user', parts: [{ text: message }] });

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  try {
    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.2,
      },
    });

    const answer = response.text?.trim() || buildDatabaseFallbackAnswer(analysis, recommendedDoctors, recommendedHospitals, isEmergency);

    // If model triggered scope refusal, suppress attachment cards
    const isRefusal = answer.includes('I can only answer questions about finding doctors');

    return {
      answer,
      isEmergency: isRefusal ? false : isEmergency,
      recommendedSpecialty: isRefusal ? null : recommendedSpecialty,
      recommendedDoctors: isRefusal ? [] : recommendedDoctors,
      recommendedHospitals: isRefusal ? [] : recommendedHospitals,
    };
  } catch (error) {
    console.error('Gemini API Fallback Triggered:', error.message);
    return {
      answer: buildDatabaseFallbackAnswer(analysis, recommendedDoctors, recommendedHospitals, isEmergency),
      isEmergency,
      recommendedSpecialty,
      recommendedDoctors,
      recommendedHospitals,
    };
  }
};

module.exports = {
  getHealthAdvice,
  SCOPE_REFUSAL,
};
