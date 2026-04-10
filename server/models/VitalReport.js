const mongoose = require('mongoose');

const vitalReportSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient' },
  vitals: {
    age: Number,
    heart_rate: Number,
    systolic_blood_pressure: Number,
    body_temperature: Number,
    pain_level: Number,
    chronic_disease_count: Number,
  },
  risk_score: { type: Number, required: true },
  triage_level: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], required: true },
  urgency_category: String,
  recommendations: [String],
  insights: [String],
  timestamp: { type: Date, default: Date.now },
});

module.exports = mongoose.model('VitalReport', vitalReportSchema);
