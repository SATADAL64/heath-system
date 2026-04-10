const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/carelens';
mongoose.connect(MONGO_URI)
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.warn('⚠️  MongoDB not connected (running without persistence):', err.message));

// Routes
app.use('/api/triage', require('./routes/triage'));
app.use('/api/history', require('./routes/history'));
app.use('/api/emergency', require('./routes/emergency'));
app.use('/api/chat', require('./routes/chat'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'CareLens AI API', timestamp: new Date().toISOString() });
});

// Start server (only if not in Vercel serverless environment)
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`🏥 CareLens AI Server running on http://localhost:${PORT}`);
    console.log(`📊 API endpoints:`);
    console.log(`   POST /api/triage    - AI triage analysis`);
    console.log(`   GET  /api/history   - Patient history`);
    console.log(`   POST /api/emergency - Emergency alerts`);
    console.log(`   POST /api/chat      - AI healthcare assistant`);
  });
}

// Export the app for Vercel Serverless Functions
module.exports = app;
