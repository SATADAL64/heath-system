/**
 * File-based JSON storage fallback when MongoDB is unavailable.
 * Stores triage reports in a local JSON file so data persists across reloads.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_FILE = path.join(__dirname, '..', 'data', 'reports.json');

// Ensure data directory exists
function ensureDir() {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function readAll() {
  ensureDir();
  if (!fs.existsSync(DATA_FILE)) return [];
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeAll(data) {
  ensureDir();
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

function saveReport(report) {
  const reports = readAll();
  report._id = crypto.randomUUID();
  report.timestamp = report.timestamp || new Date().toISOString();
  reports.unshift(report); // newest first
  writeAll(reports);
  return report;
}

function getReports(limit = 50) {
  const reports = readAll();
  return reports.slice(0, limit);
}

module.exports = { saveReport, getReports };
