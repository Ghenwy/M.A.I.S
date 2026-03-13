'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const { runSmokeBenchmark } = require('../runtime/smoke-benchmark');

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

function writeAgent(content, name = 'mais_back_one.md') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-smoke-'));
  const filePath = path.join(dir, name);
  fs.writeFileSync(filePath, content, 'utf8');
  return { dir, filePath };
}

const strongAgent = `---
name: mais_back_one
description: MUST BE USED for backend endpoint design, migration planning, and query hardening. Do NOT use for frontend rendering, visual styling, or browser animation. NEVER USE FOR orchestration across multiple domains or executive arbitration. DELEGATE cross-domain incidents to mais_back_master.
model: sonnet
color: blue
background: false
tools: Read, Grep, Bash
skills: mais-agent-studiov2
---

## Must Not
- Never widen scope.
- Never bypass validation.

## Task Flow
- Inspect repository behavior and service boundaries.
- Validate contracts, migrations, rollbacks, logging, and tests.
- Patch only scoped files and verify evidence.

## Escalation
- Escalate cross-domain incidents to mais_back_master with evidence.
`;

const weakAgent = `---
name: mais_back_one
description: MUST BE USED for backend work. Do NOT use for frontend work. NEVER USE FOR orchestration. DELEGATE incidents to mais_back_master.
model: sonnet
color: blue
background: false
tools: Read, Bash
skills: mais-agent-studiov2
---

## Task Flow
- Inspect code.

## Escalation
- Escalate.
`;

{
  const { dir, filePath } = writeAgent(strongAgent);
  const result = runSmokeBenchmark(filePath);
  assert(result.passed === true, 'strong agent passes smoke benchmark');
  assert(result.score === 100, 'strong agent gets 100 smoke score');
  fs.rmSync(dir, { recursive: true, force: true });
}

{
  const { dir, filePath } = writeAgent(weakAgent);
  const result = runSmokeBenchmark(filePath);
  assert(result.passed === false, 'weak agent fails smoke benchmark');
  assert(result.checks.some(check => check.name === 'minimum_behavior' && check.passed === false),
    'weak agent fails minimum behavior check');
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log('');
console.log('Tests: ' + (passed + failed) + ' | Passed: ' + passed + ' | Failed: ' + failed);
if (failed > 0) process.exit(1);
