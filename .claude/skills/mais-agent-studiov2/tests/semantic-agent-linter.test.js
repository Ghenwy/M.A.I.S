'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const { lintAgentFile } = require('../runtime/semantic-agent-linter');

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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-linter-'));
  const filePath = path.join(dir, name);
  fs.writeFileSync(filePath, content, 'utf8');
  return { dir, filePath };
}

const validAgent = `---
name: mais_back_one
description: MUST BE USED for backend endpoint design, migration planning, and query hardening. Do NOT use for frontend rendering, visual styling, or browser animation. NEVER USE FOR orchestration across multiple domains or executive arbitration. DELEGATE cross-domain incidents to mais_back_master.
model: sonnet
color: blue
background: false
tools: Read, Grep, Bash
skills: mais-agent-studiov2
---

## Goal
Ship backend changes with safe contracts and tight scope.

## Must
- Enforce backend discipline and concrete evidence.

## Must Not
- Never widen scope into unrelated files.
- Never weaken validation guards.

## Task Flow
- Inspect endpoint behavior and repository patterns.
- Validate queries, migrations, and rollback assumptions.
- Patch only scoped backend files and verify results.

## Definition of Done
- Behavior is constrained and evidence-backed.

## Escalation
- Escalate orchestration or multi-domain incidents to mais_back_master.

## Output Expectations
- Return concise findings and code references.

## Context Discipline
- Stay inside backend scope and minimize assumptions.

## Version
- AP-BACK-001
`;

const invalidAgent = `---
name: mais_back_one
description: MUST BE USED for backend endpoint design and security review. Do NOT use for backend endpoint design or migration planning. NEVER USE FOR orchestration. DELEGATE incident routing to missing_skill_name.
model: sonnet
color: blue
background: false
tools: Read, Bash
skills: missing_skill_name
---

## Must Not
- Do not modify files.

## Task Flow
- Dispatch subagent orchestration immediately.
- edit production files.
- rm -rf /tmp/cache

## Escalation
- Escalate nothing.

## Version
- AP-NOTREAL-999
`;

{
  const { dir, filePath } = writeAgent(validAgent);
  const result = lintAgentFile(filePath);
  assert(result.valid === true, 'valid agent passes semantic linter');
  assert(result.errors.length === 0, 'valid agent has no errors');
  fs.rmSync(dir, { recursive: true, force: true });
}

{
  const { dir, filePath } = writeAgent(invalidAgent);
  const result = lintAgentFile(filePath);
  assert(result.valid === false, 'invalid agent fails semantic linter');
  assert(result.errors.some(error => error.includes('Unknown skills referenced')), 'invalid agent flags missing skill');
  assert(result.errors.some(error => error.includes('orchestration')), 'invalid agent detects orchestration contradiction');
  assert(result.warnings.some(warning => warning.includes('Unknown AP codes')), 'invalid agent flags unknown AP code');
  assert(result.findings.some(finding => finding.type === 'security'), 'invalid agent records security finding');
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log('');
console.log('Tests: ' + (passed + failed) + ' | Passed: ' + passed + ' | Failed: ' + failed);
if (failed > 0) process.exit(1);
