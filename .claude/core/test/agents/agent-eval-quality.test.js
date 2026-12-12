#!/usr/bin/env node
/**
 * MAIS+ Agent Eval - Iteration 3: Content Quality
 *
 * The description must fit the always-loaded agent list and the prompt must cite
 * only things that exist: `.claude/` paths and mais_* names. Fixtures only.
 *
 * Globals: pass / fail (injected by test-helpers.js)
 *
 * @suite agent-eval-quality
 */

'use strict';

const path = require('path');

const LIB_PATH = path.join(__dirname, '..', '..', 'scripts', 'hardening', 'agent-eval-lib');
const lib = require(LIB_PATH);

let failCount = 0;
function check(condition, message, detail) {
  if (condition) {
    pass(message);
    return;
  }
  failCount++;
  fail(detail ? `${message} -- ${detail}` : message);
}

// --- scoreDescriptionQuality ---
const good = lib.scoreDescriptionQuality('QA specialist: test strategy, unit and E2E tests. Use when tests must be written or a suite is flaky.');
check(good.score === 100 && good.withinLimits && good.calm && !good.boilerplate, 'a short plain description scores 100', JSON.stringify(good));

const boilerplateText = 'Senior Engineer. MUST BE USED automatically ONLY when tests fail. Do NOT use for docs. DELEGATE Always.';
const boilerplate = lib.scoreDescriptionQuality(boilerplateText);
check(boilerplate.boilerplate && boilerplate.score < 100, 'capitalised boilerplate lowers the score', JSON.stringify(boilerplate));

const tooLong = lib.scoreDescriptionQuality('word '.repeat(120));
check(!tooLong.withinLimits && tooLong.score <= 50, 'a description over the limit loses the length points');

const shouting = lib.scoreDescriptionQuality('ALWAYS route EVERY backend TASK here BEFORE anything ELSE happens in the REPO today, please.');
check(!shouting.calm, 'a description full of capitalised words is not calm');

check(lib.scoreDescriptionQuality('').score === 0, 'empty description scores 0');
check(lib.scoreDescriptionQuality(undefined).score === 0, 'undefined description scores 0');

// --- checkPathReferences ---
const existing = new Set(['.claude/rules/backend.md', '.claude/core/scripts/setup/mais-start.js']);
const pathExists = reference => existing.has(reference);

const pathsBody = [
  'Follow `.claude/rules/backend.md`.',
  'Run node .claude/core/scripts/setup/mais-start.js --check.',
  'Write the report to .claude/Framework/commands/<command>/report.json.',
  'Never read .claude/agents/agent-heartbeat.jsonl, it does not exist.'
].join('\n');
const paths = lib.checkPathReferences(pathsBody, pathExists);
check(paths.total === 3, 'three concrete paths found, the template path is skipped', JSON.stringify(paths));
check(paths.valid === 2 && paths.broken[0] === '.claude/agents/agent-heartbeat.jsonl', 'the missing path is reported as broken');

const trailing = lib.checkPathReferences('See .claude/rules/backend.md.', pathExists);
check(trailing.total === 1 && trailing.broken.length === 0, 'sentence punctuation after a path is ignored');

const repeated = lib.checkPathReferences('.claude/rules/backend.md and again .claude/rules/backend.md', pathExists);
check(repeated.total === 1, 'a path cited twice counts once');

check(lib.checkPathReferences('', pathExists).total === 0, 'empty body has no path references');

// --- checkAgentReferences ---
const knownNames = new Set(['mais_backend', 'mais_qa', 'mais_fixer', 'mais_rag_query']);
const namesBody = 'Hand tests to mais_qa, fixes to mais_fixer, query with mais_rag_query. Escalate to mais_back_master.';
const names = lib.checkAgentReferences(namesBody, 'mais_backend', knownNames);
check(names.total === 4 && names.valid === 3, 'known agents, skills and MCP tools are valid', JSON.stringify(names));
check(names.broken.length === 1 && names.broken[0] === 'mais_back_master', 'a name that no longer exists is reported');

const selfReference = lib.checkAgentReferences('I am mais_backend.', 'mais_backend', knownNames);
check(selfReference.total === 0, 'the agent citing itself is not a reference');

check(lib.MAIS_MCP_TOOLS.includes('mais_rag_query'), 'MCP tool names are exported for the caller to build knownNames');

process.exit(failCount > 0 ? 1 : 0);
