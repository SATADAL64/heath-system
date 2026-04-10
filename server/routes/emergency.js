const express = require('express');
const router = express.Router();
const EmergencyAlert = require('../models/EmergencyAlert');

// POST /api/emergency - Create emergency alert
router.post('/', async (req, res) => {
  try {
    const { type, level, patientId, location } = req.body;

    // Save to database
    try {
      const alert = new EmergencyAlert({
        patient: patientId || undefined,
        alert_type: type || 'SOS',
        triage_level: level,
        location,
      });
      await alert.save();
    } catch (dbErr) {
      console.warn('Emergency alert DB save failed:', dbErr.message);
    }

    // In production: trigger Twilio SMS here
    // Example:
    // const twilio = require('twilio')(ACCOUNT_SID, AUTH_TOKEN);
    // await twilio.messages.create({
    //   body: `🚨 CareLens AI Emergency - ${level} risk detected. Seek medical care immediately.`,
    //   from: TWILIO_PHONE,
    //   to: EMERGENCY_CONTACT,
    // });

    console.log(`🚨 Emergency alert triggered! Level: ${level}`);

    res.json({
      success: true,
      message: 'Emergency alert processed.',
      alert_type: type,
      triage_level: level,
    });
  } catch (err) {
    console.error('Emergency alert error:', err);
    res.status(500).json({ error: 'Failed to process emergency alert.' });
  }
});

module.exports = router;
