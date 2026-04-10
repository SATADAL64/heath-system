const express = require('express');
const router = express.Router();
const VitalReport = require('../models/VitalReport');
const fileStore = require('../services/fileStore');

// GET /api/history - Get all vital reports
router.get('/', async (req, res) => {
  try {
    const reports = await VitalReport.find()
      .sort({ timestamp: -1 })
      .limit(50)
      .lean();
    res.json(reports);
  } catch (err) {
    // If DB is not connected, fallback to file store
    console.warn('MongoDB unavailable, fetching from local file storage...');
    const fallbackReports = fileStore.getReports(50);
    res.json(fallbackReports);
  }
});

module.exports = router;
