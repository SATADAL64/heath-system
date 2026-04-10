const express = require('express');
const router = express.Router();
const { predictTriage } = require('../services/triageEngine');
const { applyMedicalRules } = require('../services/rulesEngine');
const VitalReport = require('../models/VitalReport');
const fileStore = require('../services/fileStore');

// POST /api/triage - Run AI triage analysis
router.post('/', async (req, res) => {
  try {
    const { age, heart_rate, systolic_blood_pressure, body_temperature, pain_level, chronic_disease_count } = req.body;

    // Validate required fields
    if (age == null || heart_rate == null || systolic_blood_pressure == null ||
        body_temperature == null || pain_level == null || chronic_disease_count == null) {
      return res.status(400).json({ error: 'All vital fields are required.' });
    }

    const vitals = { age, heart_rate, systolic_blood_pressure, body_temperature, pain_level, chronic_disease_count };

    // Step 1: ML model prediction
    const prediction = predictTriage(vitals);

    // Step 2: Apply medical rules engine
    const result = applyMedicalRules(vitals, prediction);

    // Step 3: Save to database (MongoDB first, fallback to file storage)
    try {
      const report = new VitalReport({
        vitals,
        risk_score: result.risk_score,
        triage_level: result.triage_level,
        urgency_category: result.urgency_category,
        recommendations: result.recommendations,
        insights: result.insights,
      });
      await report.save();
      result._id = report._id;
    } catch (dbErr) {
      console.warn('MongoDB unavailable, saving to local file storage...');
      const saved = fileStore.saveReport({
        vitals,
        risk_score: result.risk_score,
        triage_level: result.triage_level,
        urgency_category: result.urgency_category,
        recommendations: result.recommendations,
        insights: result.insights,
      });
      result._id = saved._id;
    }

    result.vitals = vitals;
    res.json(result);
  } catch (err) {
    console.error('Triage error:', err);
    res.status(500).json({ error: 'Triage analysis failed.' });
  }
});

module.exports = router;
