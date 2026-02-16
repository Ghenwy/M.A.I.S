#!/usr/bin/env node
/**
 * MAIS+ Contract Evolution Tracker v1.0
 * Tracks API schema changes for mais_back_api_platform
 *
 * Usage:
 *   node contract-evolution-tracker.js --record --endpoint "/api/users" --change "added field: role"
 *   node contract-evolution-tracker.js --history --endpoint "/api/users"
 *   node contract-evolution-tracker.js --breaking
 */

const fs = require('fs');
const path = require('path');

const EVOLUTION_FILE = path.join(__dirname, '../../../Framework/temp/contracts/evolution.json');

function loadEvolution() {
  try {
    if (fs.existsSync(EVOLUTION_FILE)) {
      return JSON.parse(fs.readFileSync(EVOLUTION_FILE, 'utf8'));
    }
  } catch {}
  return { version: '1.0', entries: [] };
}

function saveEvolution(data) {
  const dir = path.dirname(EVOLUTION_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(EVOLUTION_FILE, JSON.stringify(data, null, 2));
}

function recordChange(endpoint, change, breaking = false) {
  const evolution = loadEvolution();
  // Fix Windows Git Bash path conversion (C:/Program Files/Git/...)
  let cleanEndpoint = endpoint;
  if (cleanEndpoint.includes('/Git/') && cleanEndpoint.includes('Program Files')) {
    cleanEndpoint = '/' + cleanEndpoint.split('/').slice(-2).join('/');
  }
  const entry = {
    id: `CE-${Date.now().toString(36).toUpperCase()}`,
    timestamp: new Date().toISOString(),
    endpoint: cleanEndpoint,
    change,
    breaking,
    agent: 'mais_back_api_platform'
  };
  evolution.entries.push(entry);
  
  // Keep last 200 entries
  if (evolution.entries.length > 200) {
    evolution.entries = evolution.entries.slice(-200);
  }
  
  saveEvolution(evolution);
  console.log(JSON.stringify({ success: true, id: entry.id }, null, 2));
}

function getHistory(endpoint) {
  const evolution = loadEvolution();
  const history = endpoint
    ? evolution.entries.filter(e => e.endpoint === endpoint)
    : evolution.entries;
  console.log(JSON.stringify(history, null, 2));
}

function getBreaking() {
  const evolution = loadEvolution();
  const breaking = evolution.entries.filter(e => e.breaking);
  console.log(JSON.stringify(breaking, null, 2));
}

// CLI
const args = process.argv.slice(2);

if (args.includes('--help') || args.length === 0) {
  console.log(`
MAIS+ Contract Evolution Tracker

Usage:
  --record --endpoint "/api/x" --change "desc" [--breaking]  Record change
  --history [--endpoint "/api/x"]                             Show history
  --breaking                                                  Show breaking changes
`);
  process.exit(0);
}

if (args.includes('--record')) {
  const epIdx = args.indexOf('--endpoint');
  const chIdx = args.indexOf('--change');
  const endpoint = epIdx !== -1 ? args[epIdx + 1] : 'unknown';
  const change = chIdx !== -1 ? args[chIdx + 1] : 'no description';
  const breaking = args.includes('--breaking');
  recordChange(endpoint, change, breaking);
} else if (args.includes('--history')) {
  const epIdx = args.indexOf('--endpoint');
  const endpoint = epIdx !== -1 ? args[epIdx + 1] : null;
  getHistory(endpoint);
} else if (args.includes('--breaking')) {
  getBreaking();
}
