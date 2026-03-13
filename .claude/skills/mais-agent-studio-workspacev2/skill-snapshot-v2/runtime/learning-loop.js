'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { AUTO_DEFENSE_TASKS_PATH, CONTRACT, WORKSPACE_DIR } = require('./studio-contract');

function stableId(input) {
  return crypto.createHash('sha1').update(input).digest('hex').slice(0, 12);
}

function readJsonSafe(filePath, fallback) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (_error) {
    return fallback;
  }
}

function buildFingerprint(report, defect) {
  return stableId([
    report.agent_name,
    report.agent_tier,
    report.domain,
    defect.dimension,
    defect.priority,
    defect.description
  ].join('|'));
}

function buildDefensiveTask(report, defect, fingerprint, ordinal) {
  const prefix = report.domain === 'cross-domain' ? 'CTO' : report.domain.toUpperCase().replace(/[^A-Z]/g, '');
  return {
    id: prefix + '-AUTO-' + String(ordinal).padStart(2, '0'),
    tier: report.agent_tier || 'emerald',
    domain: report.domain || 'back',
    prompt: 'Auto-defense task for ' + defect.dimension + ': reproduce and prevent "' + defect.description + '"',
    goodOutput: defect.fix || defect.description,
    failurePatterns: defect.description,
    primaryDimensions: [defect.dimension || 'BF'],
    fingerprint,
    auto_generated: true
  };
}

function applyLearningLoop({ report, workspaceDir = WORKSPACE_DIR }) {
  const tasksPath = AUTO_DEFENSE_TASKS_PATH;
  const eventsDir = path.join(workspaceDir, 'learning-events');
  fs.mkdirSync(eventsDir, { recursive: true });

  const bank = readJsonSafe(tasksPath, { tasks: [] });
  const existingFingerprints = new Set((bank.tasks || []).map(task => task.fingerprint));
  const sourceDefects = (report.phase3 && report.phase3.defects) || report.defects || [];
  const accepted = [];
  const learningEvents = [];

  for (const defect of sourceDefects) {
    if (accepted.length >= CONTRACT.learning_loop.max_new_items_per_run) break;
    if (!['P0', 'P1'].includes(defect.priority)) continue;

    const fingerprint = buildFingerprint(report, defect);
    if (existingFingerprints.has(fingerprint)) continue;

    const eventId = 'learning-' + fingerprint;
    const event = {
      event_id: eventId,
      fingerprint,
      source_run_id: report.filename || report.agent_name || 'unknown-run',
      artifact_type: 'benchmark_task',
      status: 'accepted',
      stability_score: CONTRACT.learning_loop.minimum_stability_score
    };
    learningEvents.push(event);

    const task = buildDefensiveTask(report, defect, fingerprint, (bank.tasks || []).length + accepted.length + 1);
    accepted.push(task);
    existingFingerprints.add(fingerprint);

    fs.writeFileSync(
      path.join(eventsDir, eventId + '.json'),
      JSON.stringify(event, null, 2),
      'utf8'
    );
  }

  if (accepted.length > 0) {
    const nextBank = { tasks: (bank.tasks || []).concat(accepted) };
    fs.writeFileSync(tasksPath, JSON.stringify(nextBank, null, 2), 'utf8');
  }

  return { learningEvents, acceptedCount: accepted.length };
}

module.exports = { applyLearningLoop, buildFingerprint };
