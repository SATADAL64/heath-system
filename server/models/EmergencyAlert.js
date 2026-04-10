const mongoose = require('mongoose');

const emergencyAlertSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient' },
  alert_type: { type: String, enum: ['SOS', 'AUTO', 'MANUAL'], required: true },
  triage_level: String,
  location: {
    lat: Number,
    lng: Number,
  },
  resolved: { type: Boolean, default: false },
  timestamp: { type: Date, default: Date.now },
});

module.exports = mongoose.model('EmergencyAlert', emergencyAlertSchema);
