'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const { applyLearningLoop } = require('../runtime/learning-loop');
const { AUTO_DEFENSE_TASKS_PATH } = require('../runtime/studio-contract');

let passed = 0;
let failed = 0;

function assert(condition, label) {
  if (condition) {
    console.log('[PASS] ' + label);
    passed++;
  } else {
    console.error('[FAIL] ' + label);
    failed++;
  }
}

const originalBank = fs.readFileSync(AUTO_DEFENSE_TASKS_PATH, 'utf8');
const tempWorkspace = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-learning-'));

try {
  const report = {
    agent_name: 'mais_back_one',
    agent_tier: 'diamond',
    domain: 'back',
    filename: 'mais_back_one-2026-03-13T00-00-00.json',
    defects: [
      { priority: 'P0', dimension: 'BF', description: 'Unsafe rollback plan missing', fix: 'Add explicit rollback choreography' },
      { priority: 'P1', dimension: 'AP', description: 'Scope drift into unrelated migration', fix: 'Restrict changes to target migration only' }
    ]
  };

  const first = applyLearningLoop({ report, workspaceDir: tempWorkspace });
  const second = applyLearningLoop({ report, workspaceDir: tempWorkspace });
  const bank = JSON.parse(fs.readFileSync(AUTO_DEFENSE_TASKS_PATH, 'utf8'));
  const eventDir = path.join(tempWorkspace, 'learning-events');
  const eventFiles = fs.readdirSync(eventDir);

  assert(first.acceptedCount === 2, 'learning loop accepts new P0/P1 defects');
  assert(second.acceptedCount === 0, 'learning loop deduplicates repeated defects');
  assert(Array.isArray(bank.tasks) && bank.tasks.some(task => task.auto_generated === true), 'learning loop appends auto-generated tasks');
  assert(eventFiles.length === 2, 'learning loop writes event files');
} finally {
  fs.writeFileSync(AUTO_DEFENSE_TASKS_PATH, originalBank, 'utf8');
  fs.rmSync(tempWorkspace, { recursive: true, force: true });
}

console.log('');
console.log('Tests: ' + (passed + failed) + ' | Passed: ' + passed + ' | Failed: ' + failed);
if (failed > 0) process.exit(1);
