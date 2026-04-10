const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema({
  age: { type: Number, required: true },
  heart_rate: { type: Number, required: true },
  systolic_blood_pressure: { type: Number, required: true },
  body_temperature: { type: Number, required: true },
  pain_level: { type: Number, required: true, min: 1, max: 10 },
  chronic_disease_count: { type: Number, required: true, min: 0 },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Patient', patientSchema);
