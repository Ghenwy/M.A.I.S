#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * Preflight Skip Escalation - MAIS+ Framework
 * Emits escalation events when agents skip/fail preflight
 *
 * MR6 from 10x Analysis session-1
 *
 * Usage:
 *   node preflight-escalate.js <agent_name> <reason> [details...]
 *   node preflight-escalate.js mais_tech_excell "preflight-skipped" "no-certificate"
 *   node preflight-escalate.js --list
 *   node preflight-escalate.js --stats
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('../shared/file-utils');
const { getFrameworkVersion } = require('../shared/framework-version');
const logger = require('../../utils/logger');

const PROJECT_ROOT = process.cwd();
const ESCALATION_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'preflight', 'escalations');
const ESCALATION_LOG = path.join(ESCALATION_DIR, 'escalations.jsonl');

// Ensure escalation directory exists
if (!fs.existsSync(ESCALATION_DIR)) {
  fs.mkdirSync(ESCALATION_DIR, { recursive: true });
}

const ESCALATION_LEVELS = {
  'preflight-skipped': 'HIGH',
  'preflight-failed': 'CRITICAL',
  'certificate-missing': 'MEDIUM',
  'memory-corrupted': 'HIGH',
  'ascii-violation': 'LOW',
  'temp-violation': 'MEDIUM'
};

function generateEscalationId() {
  const timestamp = Date.now().toString(36);
  return `ESC-${timestamp}`.toUpperCase();
}

function createEscalation(agentName, reason, details = []) {
  const escalation = {
    id: generateEscalationId(),
    timestamp: new Date().toISOString(),
    agent: agentName,
    reason,
    severity: ESCALATION_LEVELS[reason] || 'MEDIUM',
    details: details.filter(Boolean),
    framework_version: getFrameworkVersion(PROJECT_ROOT),
    environment: {
      platform: process.platform,
      cwd: PROJECT_ROOT
    },
    acknowledged: false,
    resolved_at: null
  };

  return escalation;
}

function saveEscalation(escalation) {
  // Append to JSONL log
  const line = JSON.stringify(escalation) + '\n';
  fs.appendFileSync(ESCALATION_LOG, line, 'utf8');

  // Also create individual file for easy access
  const filePath = path.join(ESCALATION_DIR, `${escalation.id}.json`);
  fs.writeFileSync(filePath, JSON.stringify(escalation, null, 2), 'utf8');

  return filePath;
}

function listEscalations(options = {}) {
  if (!fs.existsSync(ESCALATION_LOG)) {
    return [];
  }

  const lines = fs.readFileSync(ESCALATION_LOG, 'utf8').trim().split('\n');
  let escalations = lines.map(line => JSON.parse(line));

  // Filter by acknowledged
  if (options.unacknowledged) {
    escalations = escalations.filter(e => !e.acknowledged);
  }

  // Filter by severity
  if (options.severity) {
    escalations = escalations.filter(e => e.severity === options.severity);
  }

  // Filter by agent
  if (options.agent) {
    escalations = escalations.filter(e => e.agent === options.agent);
  }

  // Sort by timestamp (newest first)
  escalations.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  // Limit
  if (options.limit) {
    escalations = escalations.slice(0, options.limit);
  }

  return escalations;
}

function getStats() {
  const escalations = listEscalations();

  const stats = {
    total: escalations.length,
    bySeverity: {},
    byReason: {},
    byAgent: {},
    unacknowledged: 0,
    recent24h: 0
  };

  const oneDayAgo = Date.now() - (24 * 60 * 60 * 1000);

  for (const esc of escalations) {
    // By severity
    stats.bySeverity[esc.severity] = (stats.bySeverity[esc.severity] || 0) + 1;

    // By reason
    stats.byReason[esc.reason] = (stats.byReason[esc.reason] || 0) + 1;

    // By agent
    stats.byAgent[esc.agent] = (stats.byAgent[esc.agent] || 0) + 1;

    // Unacknowledged
    if (!esc.acknowledged) {
      stats.unacknowledged++;
    }

    // Recent 24h
    if (new Date(esc.timestamp).getTime() > oneDayAgo) {
      stats.recent24h++;
    }
  }

  return stats;
}

function acknowledge(escalationId) {
  if (!fs.existsSync(ESCALATION_LOG)) {
    return { success: false, error: 'No escalations found' };
  }

  const lines = fs.readFileSync(ESCALATION_LOG, 'utf8').trim().split('\n');
  const escalations = lines.map(line => JSON.parse(line));
  const index = escalations.findIndex(e => e.id === escalationId);

  if (index === -1) {
    return { success: false, error: 'Escalation not found' };
  }

  escalations[index].acknowledged = true;
  escalations[index].acknowledged_at = new Date().toISOString();

  // Rewrite log
  fs.writeFileSync(ESCALATION_LOG, escalations.map(e => JSON.stringify(e)).join('\n') + '\n', 'utf8');

  // Update individual file
  const filePath = path.join(ESCALATION_DIR, `${escalationId}.json`);
  if (fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(escalations[index], null, 2), 'utf8');
  }

  return { success: true, escalation: escalations[index] };
}

function cleanEscalations(days = 3) {
  const cutoff = Date.now() - (days * 24 * 60 * 60 * 1000);
  const files = fs.readdirSync(ESCALATION_DIR).filter(f => f.startsWith('ESC-') && f.endsWith('.json'));
  let cleaned = 0;

  for (const file of files) {
    const filePath = path.join(ESCALATION_DIR, file);
    try {
      const content = readJson(filePath);
      if (new Date(content.timestamp).getTime() < cutoff) {
        fs.unlinkSync(filePath);
        cleaned++;
      }
    } catch {
      // Invalid file, skip
    }
  }

  // Also clean the JSONL log
  if (fs.existsSync(ESCALATION_LOG)) {
    const lines = fs.readFileSync(ESCALATION_LOG, 'utf8').trim().split('\n');
    const kept = lines.filter(line => {
      try {
        const esc = JSON.parse(line);
        return new Date(esc.timestamp).getTime() >= cutoff;
      } catch {
        return false;
      }
    });
    fs.writeFileSync(ESCALATION_LOG, kept.join('\n') + (kept.length > 0 ? '\n' : ''), 'utf8');
  }

  return cleaned;
}

// Auto-clean on load (retention: 3 days = 72 hours)
const RETENTION_DAYS = 3;
if (fs.existsSync(ESCALATION_DIR)) {
  try { cleanEscalations(RETENTION_DAYS); } catch { /* best-effort cleanup: must never block the preflight */ }
}

function formatEscalation(esc) {
  const ack = esc.acknowledged ? '[ACK]' : '[NEW]';
  return `${ack} ${esc.id} | ${esc.severity} | ${esc.agent} | ${esc.reason} | ${esc.timestamp}`;
}

function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args[0] === '--help') {
    console.log(`
Preflight Skip Escalation - MAIS+ Framework

Usage:
  node preflight-escalate.js <agent> <reason> [details...]  Create escalation
  node preflight-escalate.js --list [--unack]               List escalations
  node preflight-escalate.js --stats                        Show statistics
  node preflight-escalate.js --ack <id>                     Acknowledge
  node preflight-escalate.js --clean [--days N]             Clean old (default: 3 days)

Reasons:
  preflight-skipped, preflight-failed, certificate-missing,
  memory-corrupted, ascii-violation, temp-violation
`);
    process.exit(0);
  }

  // Stats mode
  if (args[0] === '--stats') {
    const stats = getStats();
    console.log('=== ESCALATION STATS ===');
    console.log(`Total: ${stats.total}`);
    console.log(`Unacknowledged: ${stats.unacknowledged}`);
    console.log(`Recent 24h: ${stats.recent24h}`);
    console.log('\nBy Severity:');
    for (const [sev, count] of Object.entries(stats.bySeverity).sort((a, b) => b[1] - a[1])) {
      console.log(`  ${sev}: ${count}`);
    }
    console.log('\nBy Reason:');
    for (const [reason, count] of Object.entries(stats.byReason).sort((a, b) => b[1] - a[1])) {
      console.log(`  ${reason}: ${count}`);
    }
    process.exit(0);
  }

  // Clean mode
  if (args[0] === '--clean') {
    const days = parseInt(args[args.indexOf('--days') + 1]) || 30;
    const cleaned = cleanEscalations(days);
    console.log(`Cleaned ${cleaned} acknowledged escalations older than ${days} days`);
    process.exit(0);
  }

  // List mode
  if (args[0] === '--list') {
    const options = {
      unacknowledged: args.includes('--unack'),
      limit: parseInt(args[args.indexOf('--limit') + 1]) || 20
    };
    const escalations = listEscalations(options);
    console.log('=== ESCALATIONS ===');

    if (escalations.length === 0) {
      console.log('No escalations found');
    } else {
      escalations.forEach(esc => console.log(formatEscalation(esc)));
    }
    process.exit(0);
  }

  // Acknowledge mode
  if (args[0] === '--ack') {
    const id = args[1];
    if (!id) {
      console.error('Error: Escalation ID required');
      process.exit(1);
    }

    const result = acknowledge(id);
    if (result.success) {
      console.log(`[OK] Acknowledged: ${id}`);
    } else {
      console.error(`[FAIL] ${result.error}`);
    }
    process.exit(result.success ? 0 : 1);
  }

  // Create mode
  const agentName = args[0];
  const reason = args[1];
  const details = args.slice(2);

  if (!agentName || !reason) {
    console.error('Error: Agent name and reason required');
    process.exit(1);
  }

  const escalation = createEscalation(agentName, reason, details);
  const filePath = saveEscalation(escalation);

  console.log(`[ESCALATION] ${escalation.id}`);
  console.log(`  Severity: ${escalation.severity}`);
  console.log(`  Agent: ${escalation.agent}`);
  console.log(`  Reason: ${escalation.reason}`);
  if (details.length > 0) {
    console.log(`  Details: ${details.join(', ')}`);
  }
  console.log(`  Path: ${filePath}`);

  // Exit with non-zero for CRITICAL/HIGH
  process.exit(escalation.severity === 'CRITICAL' ? 2 : escalation.severity === 'HIGH' ? 1 : 0);
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    logger.error('[ERROR]', error.message);
    process.exit(1);
  }
}
