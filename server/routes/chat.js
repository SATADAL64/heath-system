const express = require('express');
const router = express.Router();

const AI_API_KEY = process.env.AI_API_KEY || '';
const AI_MODEL = process.env.AI_MODEL || 'gemini-2.0-flash';

// Safety disclaimer appended to every response
const SAFETY_DISCLAIMER = '\n\n⚠️ *This is AI-generated health guidance, not a medical diagnosis. Always consult a qualified healthcare professional for medical decisions.*';

// System prompt for the LLM
function buildSystemPrompt(context) {
  return `You are CareLens AI, a healthcare triage support assistant. You help users understand their health vitals and triage results.

CRITICAL RULES:
- NEVER diagnose diseases or conditions
- NEVER prescribe medication or specific treatments
- NEVER claim to be a doctor or replace professional medical advice
- Always recommend consulting a healthcare professional
- For CRITICAL triage levels: strongly recommend immediate emergency care
- Keep responses concise (2-4 sentences max per point)
- Use empathetic, calm, reassuring tone
- Use bullet points for actionable steps
- Reference the patient's actual vitals when relevant

PATIENT CONTEXT:
- Age: ${context.age || 'Unknown'}
- Heart Rate: ${context.heart_rate || 'Unknown'} bpm
- Blood Pressure: ${context.systolic_blood_pressure || context.bp || 'Unknown'} mmHg
- Body Temperature: ${context.body_temperature || context.temperature || 'Unknown'}°C
- Pain Level: ${context.pain_level || context.pain || 'Unknown'}/10
- Chronic Conditions: ${context.chronic_disease_count || context.chronic || 0}
- Risk Score: ${context.risk_score || 'Not assessed'}%
- Triage Level: ${context.triage_level || 'Not assessed'}

Based on this context, assist the user with their health query. Be specific to their data.
If triage level is CRITICAL or HIGH, emphasize urgency and recommend immediate medical attention.`;
}

// Rule-based fallback when AI API is unavailable
function generateFallbackResponse(message, context) {
  const hr = context.heart_rate || 0;
  const pain = context.pain_level || context.pain || 0;
  const temp = context.body_temperature || context.temperature || 37;
  const bp = context.systolic_blood_pressure || context.bp || 120;
  const risk = context.risk_score || 0;
  const level = (context.triage_level || '').toUpperCase();
  const msg = message.toLowerCase();

  // Determine urgency from context
  let urgency = 'low';
  if (level === 'CRITICAL') urgency = 'critical';
  else if (level === 'HIGH') urgency = 'high';
  else if (level === 'MEDIUM') urgency = 'medium';

  // Critical case
  if (level === 'CRITICAL' || risk >= 80) {
    return {
      reply: `🚨 **Your vitals indicate a critical condition.**\n\nYour risk score is ${risk}% which requires immediate attention.\n\n• **Call emergency services (911) immediately**\n• Go to the nearest emergency room\n• Do not drive yourself — ask someone for help\n• Stay calm and try to remain still\n\nI've detected concerning values in your vitals that need urgent professional evaluation.${SAFETY_DISCLAIMER}`,
      urgency: 'critical'
    };
  }

  // High risk
  if (level === 'HIGH' || risk >= 60) {
    let concerns = [];
    if (hr > 110) concerns.push(`elevated heart rate (${hr} bpm)`);
    if (bp > 160) concerns.push(`high blood pressure (${bp} mmHg)`);
    if (temp > 38.5) concerns.push(`fever (${temp}°C)`);
    if (pain > 7) concerns.push(`severe pain (${pain}/10)`);

    return {
      reply: `⚠️ **Your assessment shows HIGH risk** (${risk}%).\n\n${concerns.length > 0 ? `Key concerns: ${concerns.join(', ')}.\n\n` : ''}• Schedule an urgent medical consultation today\n• Monitor your symptoms closely\n• If symptoms worsen, go to the nearest emergency room\n• Avoid strenuous activity until evaluated${SAFETY_DISCLAIMER}`,
      urgency: 'high'
    };
  }

  // Explain results
  if (msg.includes('explain') || msg.includes('result') || msg.includes('mean')) {
    let details = [];
    if (hr > 100) details.push(`Your heart rate of ${hr} bpm is above normal (60-100 bpm)`);
    else if (hr > 0) details.push(`Your heart rate of ${hr} bpm is within normal range`);
    if (bp > 140) details.push(`Your blood pressure of ${bp} mmHg is elevated (normal: <120 mmHg)`);
    else if (bp > 0) details.push(`Your blood pressure of ${bp} mmHg is acceptable`);
    if (temp > 38) details.push(`Your temperature of ${temp}°C indicates a mild fever`);
    if (pain > 5) details.push(`Your pain level of ${pain}/10 is moderate to high`);

    return {
      reply: `📊 **Your Triage Results Explained:**\n\nRisk Score: **${risk}%** | Level: **${level || 'Not assessed'}**\n\n${details.length > 0 ? details.map(d => `• ${d}`).join('\n') : '• All vitals appear within normal ranges.'}\n\n${level === 'MEDIUM' ? 'Consider scheduling a check-up within the next few days.' : 'Continue monitoring and maintain healthy habits.'}${SAFETY_DISCLAIMER}`,
      urgency
    };
  }

  // What should I do
  if (msg.includes('should i do') || msg.includes('what now') || msg.includes('next step') || msg.includes('recommend')) {
    const actions = [];
    if (urgency === 'medium') {
      actions.push('Schedule a doctor appointment within 24-48 hours');
      actions.push('Monitor your vitals regularly');
      actions.push('Stay hydrated and get adequate rest');
    } else {
      actions.push('Continue healthy lifestyle habits');
      actions.push('Schedule routine check-ups');
      actions.push('Monitor any new or worsening symptoms');
    }
    if (pain > 5) actions.push('Consider over-the-counter pain relief (consult pharmacist)');
    if (temp > 38) actions.push('Stay hydrated, rest, and monitor temperature');

    return {
      reply: `📋 **Recommended Next Steps:**\n\n${actions.map((a, i) => `${i + 1}. ${a}`).join('\n')}\n\nWould you like me to help you find a nearby hospital or explain your results in more detail?${SAFETY_DISCLAIMER}`,
      urgency
    };
  }

  // Hospital
  if (msg.includes('hospital') || msg.includes('doctor') || msg.includes('clinic')) {
    return {
      reply: `🏥 **Finding Medical Help:**\n\n• Use the **Hospital Finder** feature in the app to locate the nearest facility\n• For emergencies, call **911** immediately\n• For urgent but non-emergency care, visit an urgent care clinic\n• For routine follow-ups, schedule with your primary care physician\n\nWould you like me to explain your results or recommend next steps?${SAFETY_DISCLAIMER}`,
      urgency
    };
  }

  // Follow-up questions
  if (msg.includes('worse') || msg.includes('getting') || msg.includes('how long')) {
    return {
      reply: `To better assess your situation, could you tell me:\n\n• How long have you been experiencing these symptoms?\n• Are they getting worse, staying the same, or improving?\n• Do you feel any shortness of breath or dizziness?\n• Have you recently taken any medication?\n\nThis information can help refine your risk assessment.${SAFETY_DISCLAIMER}`,
      urgency
    };
  }

  // Default response
  return {
    reply: `I'm here to help you understand your health assessment.\n\nYour current risk level is **${level || 'Not assessed'}** with a score of **${risk}%**.\n\nI can help you with:\n• **Explaining your results** and what they mean\n• **Recommending next steps** based on your vitals\n• **Finding nearby hospitals** for medical care\n• **Answering health questions** about your symptoms\n\nWhat would you like to know?${SAFETY_DISCLAIMER}`,
    urgency
  };
}

// Call LLM API (Gemini)
async function callLLM(userMessage, context) {
  if (!AI_API_KEY) {
    return null; // Will trigger fallback
  }

  try {
    const systemPrompt = buildSystemPrompt(context);

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${AI_MODEL}:generateContent?key=${AI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [{ parts: [{ text: userMessage }] }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 500,
            topP: 0.9,
          },
          safetySettings: [
            { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
            { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
          ],
        }),
      }
    );

    if (!response.ok) {
      console.error('LLM API error:', response.status);
      return null;
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!text) return null;

    // Determine urgency from context
    const level = (context.triage_level || '').toUpperCase();
    let urgency = 'low';
    if (level === 'CRITICAL') urgency = 'critical';
    else if (level === 'HIGH') urgency = 'high';
    else if (level === 'MEDIUM') urgency = 'medium';

    return {
      reply: text + SAFETY_DISCLAIMER,
      urgency,
    };
  } catch (err) {
    console.error('LLM call failed:', err.message);
    return null;
  }
}

// POST /api/chat
router.post('/', async (req, res) => {
  try {
    const { message, context = {} } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Try LLM first, fallback to rules
    let result = await callLLM(message, context);

    if (!result) {
      result = generateFallbackResponse(message, context);
    }

    res.json({
      reply: result.reply,
      urgency: result.urgency,
      timestamp: new Date().toISOString(),
      source: AI_API_KEY ? 'ai' : 'rules',
    });
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({
      reply: 'I apologize, but I\'m having trouble processing your request right now. If you\'re experiencing a medical emergency, please call 911 immediately.',
      urgency: 'low',
      error: true,
    });
  }
});

module.exports = router;
