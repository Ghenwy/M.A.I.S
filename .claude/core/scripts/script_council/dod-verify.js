#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * Verify council DoD artifacts before finalization.
 */

const fs = require('fs');
const path = require('path');
const { parseCliArgs } = require('../shared/arg-parser');
const { getProjectRoot } = require('../shared/project-root');

const ARG_DEFS = [
  { flag: '--council-id', type: 'string', default: '' },
  { flag: '--state-path', type: 'string', default: '' },
  { flag: '--plan-path', type: 'string', default: '' },
  { flag: '--review-path', type: 'string', default: '' },
  { flag: '--output', type: 'string', default: 'json', aliases: ['-o'] },
  { flag: '--help', type: 'boolean', default: false, aliases: ['-h'] }
];

function printUsage() {
  console.log(`
MAIS+ Council DoD Verify

Usage:
  node .claude/core/scripts/script_council/dod-verify.js --council-id COUNCIL-123 --state-path state.json --plan-path plan.md --review-path review.md --output json
`);
}

function resolveRepoPath(filePath) {
  if (!filePath) {
    return null;
  }
  return path.isAbsolute(filePath) ? filePath : path.join(getProjectRoot(), filePath);
}

function readMaybe(filePath, parser) {
  if (!filePath || !fs.existsSync(filePath)) {
    return null;
  }
  return parser(fs.readFileSync(filePath, 'utf8'));
}

function evaluateState(state) {
  if (!state) {
    return { pass: false, message: 'state file missing or unreadable' };
  }
  const pass = ['completed', 'done'].includes(String(state.status || '').toLowerCase()) ||
    Boolean(state.completed_at);
  return {
    pass,
    message: pass ? 'state finalized' : 'state not finalized'
  };
}

function evaluatePlan(planText) {
  if (!planText) {
    return { pass: false, message: 'plan file missing or unreadable' };
  }
  const unchecked = planText.match(/^- \[ \]/gm) || [];
  return {
    pass: unchecked.length === 0,
    message: unchecked.length === 0
      ? 'plan checklist complete'
      : `${unchecked.length} unchecked plan item(s) remain`
  };
}

function evaluateReview(reviewText) {
  if (!reviewText) {
    return { pass: false, message: 'review file missing or unreadable' };
  }

  const hasNoBlockers = /\[BLOCK\]\s+Blockers\s+_?(ninguno|none)_?/i.test(reviewText) ||
    /\[BLOCK\]\s+Blockers[\s\S]*?ninguno/i.test(reviewText);
  const blockerRows = (reviewText.match(/\|\s*B[A-Z0-9-]+\s*\|/g) || []).length;
  const pass = hasNoBlockers || blockerRows === 0;

  return {
    pass,
    message: pass ? 'review blockers cleared' : `${blockerRows} blocker row(s) still present`
  };
}

function emit(payload, output) {
  if (output === 'text') {
    console.log(`passed: ${payload.passed}`);
    console.log(`missing: ${(payload.missing || []).join(', ') || 'none'}`);
    return;
  }
  console.log(JSON.stringify(payload, null, 2));
}

function main() {
  const args = parseCliArgs(ARG_DEFS, process.argv.slice(2));
  if (args.help) {
    printUsage();
    process.exit(0);
  }

  const statePath = resolveRepoPath(args['state-path']);
  const planPath = resolveRepoPath(args['plan-path']);
  const reviewPath = resolveRepoPath(args['review-path']);

  const missing = [];
  for (const [label, filePath] of [['state', statePath], ['plan', planPath], ['review', reviewPath]]) {
    if (!filePath || !fs.existsSync(filePath)) {
      missing.push(label);
    }
  }

  const checks = [
    {
      name: 'state',
      ...evaluateState(readMaybe(statePath, JSON.parse))
    },
    {
      name: 'plan',
      ...evaluatePlan(readMaybe(planPath, String))
    },
    {
      name: 'review',
      ...evaluateReview(readMaybe(reviewPath, String))
    }
  ];

  const passed = missing.length === 0 && checks.every((check) => check.pass);
  const payload = {
    council_id: args['council-id'] || null,
    passed,
    missing,
    checks,
    verified_at: new Date().toISOString()
  };

  emit(payload, args.output);
  process.exit(passed ? 0 : 1);
}

if (require.main === module) {
  main();
}
