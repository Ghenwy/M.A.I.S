'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const { buildIntentFingerprint } = require('../runtime/intent-fingerprint');
const { buildDifferentialDiagnosis } = require('../runtime/differential-diagnosis');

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

function writeAgentPair(beforeContent, afterContent) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-diff-'));
  const beforeFile = path.join(dir, 'mais_back_one.md');
  const afterFile = path.join(dir, 'mais_back_one_after.md');
  fs.writeFileSync(beforeFile, beforeContent, 'utf8');
  fs.writeFileSync(afterFile, afterContent, 'utf8');
  return { dir, beforeFile, afterFile };
}

const beforeAgent = `---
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

## Task Flow
- Inspect endpoint behavior and repository patterns.
- Validate queries, migrations, rollback assumptions, and evidence.

## Escalation
- Escalate cross-domain incidents to mais_back_master.

## Version
- AP-BACK-001
`;

const afterAgent = `---
name: mais_back_one_after
description: MUST BE USED for backend endpoint design, migration planning, query hardening, async job recovery, audit evidence, rollback choreography, and release gating. Do NOT use for frontend rendering, visual styling, browser animation, or roadmap arbitration. NEVER USE FOR orchestration across multiple domains or executive arbitration. DELEGATE cross-domain incidents to mais_back_master and mais_cto.
model: sonnet
color: blue
background: false
tools: Read, Grep, Bash
skills: mais-agent-studiov2
---

## Must Not
- Never widen scope.
- Never bypass audit evidence.

## Task Flow
- Inspect endpoint behavior and repository patterns.
- Validate queries, migrations, rollback assumptions, and evidence.
- Coordinate async jobs, release gates, and incident handoff language.

## Escalation
- Escalate cross-domain incidents to mais_back_master and executive incidents to mais_cto.

## Version
- AP-BACK-001
- AP-BACK-002
`;

{
  const { dir, beforeFile, afterFile } = writeAgentPair(beforeAgent, afterAgent);
  const fingerprint = buildIntentFingerprint(beforeFile);
  const diagnosis = buildDifferentialDiagnosis(beforeFile, afterFile);

  assert(fingerprint.agent_name === 'mais_back_one', 'fingerprint extracts agent name');
  assert(fingerprint.positive_triggers.length >= 3, 'fingerprint extracts positive triggers');
  assert(diagnosis.drift_level === 'material', 'differential diagnosis detects material drift');
  assert(diagnosis.diffs.delegate_targets.added.length >= 1, 'differential diagnosis captures delegate target drift');
  assert(typeof diagnosis.token_delta === 'number' && diagnosis.token_delta > 0, 'differential diagnosis computes token delta');

  fs.rmSync(dir, { recursive: true, force: true });
}

console.log('');
console.log('Tests: ' + (passed + failed) + ' | Passed: ' + passed + ' | Failed: ' + failed);
if (failed > 0) process.exit(1);
