#!/usr/bin/env node
'use strict';
/**
 * MAIS+ Framework - agent files of this repository
 *
 * The evaluator suites (agent-eval-*.test.js) test the rules on fixtures. This suite
 * applies those rules to the real files in .claude/agents:
 * - every specialist has valid frontmatter, an honest read-only claim, a body within budget,
 *   no retired mechanism and no broken reference
 * - the specialists the documentation routes to exist
 * - nothing of the retired hierarchy is left in the folder
 * - .claude/core/index/agents.json lists exactly the files on disk
 */

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const AGENTS_DIR = path.join(PROJECT_ROOT, '.claude', 'agents');
const INDEX_FILE = path.join(PROJECT_ROOT, '.claude', 'core', 'index', 'agents.json');
const lib = require(path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'hardening', 'agent-eval-lib'));
const { parseFrontmatter } = require(path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'shared', 'frontmatter-parser'));

const SPECIALISTS = [
  'mais_backend', 'mais_frontend', 'mais_qa', 'mais_security', 'mais_ops_docs',
  'mais_styles', 'mais_tech_quality', 'mais_researcher', 'mais_reviewer'
];
const READ_ONLY_SPECIALISTS = ['mais_researcher', 'mais_reviewer'];
const RETIRED_NAME = /^mais_(cto|tech_excell|qa_back_reviewer|.+_master|.+_(one|two)|.+_worker_(one|two|three))$/;
const RETIRED_ENTRIES = ['shared', 'tiers', 'domains', 'agent-heartbeat', 'escalation-matrix.json'];

let passed = 0;
let failed = 0;

function check(condition, label, detail) {
  if (condition) {
    passed += 1;
    console.log(`\x1b[32m[PASS]\x1b[0m ${label}`);
    return;
  }
  failed += 1;
  console.log(`\x1b[31m[FAIL]\x1b[0m ${label}${detail ? ' -- ' + detail : ''}`);
}

function loadAgents() {
  const files = fs.readdirSync(AGENTS_DIR).filter((file) => file.startsWith('mais_') && file.endsWith('.md'));
  return files.map((file) => {
    const content = fs.readFileSync(path.join(AGENTS_DIR, file), 'utf8');
    const parsed = parseFrontmatter(content);
    const name = file.replace(/\.md$/, '');
    return { name, frontmatter: lib.normalizeFrontmatter(parsed.frontmatter), body: parsed.body };
  });
}

const agents = loadAgents();
const names = agents.map((agent) => agent.name);
const knownNames = new Set(names);

// --- Each specialist passes the evaluator rules ---
// The skill-scoped mais_rag_* agents are reviewed together with the RAG skills.
const specialists = agents.filter((agent) => !lib.isSkillScopedAgent(agent.name));
for (const agent of specialists) {
  const frontmatterResult = lib.validateFrontmatter(agent.frontmatter, agent.name);
  check(frontmatterResult.valid, `${agent.name}: frontmatter is valid`, frontmatterResult.errors.join('; '));

  const readOnlyResult = lib.checkReadOnlyConsistency(agent.frontmatter);
  check(readOnlyResult.consistent, `${agent.name}: read-only claim matches its tools`, JSON.stringify(readOnlyResult));

  const budgetResult = lib.validateBodyBudget(agent.body);
  check(budgetResult.valid, `${agent.name}: body within the token ceiling`, String(budgetResult.tokens));

  const phantomResult = lib.checkPhantomMechanisms(agent.body);
  check(phantomResult.found.length === 0, `${agent.name}: no retired mechanism`, JSON.stringify(phantomResult.found));

  const pathResult = lib.checkPathReferences(agent.body, (relativePath) => fs.existsSync(path.join(PROJECT_ROOT, relativePath)));
  check(pathResult.broken.length === 0, `${agent.name}: every .claude path cited exists`, pathResult.broken.join(', '));
}

// --- The specialists exist and the read-only ones cannot write ---
for (const specialist of SPECIALISTS) {
  check(knownNames.has(specialist), `${specialist} exists`);
}
for (const readOnlyName of READ_ONLY_SPECIALISTS) {
  const agent = agents.find((candidate) => candidate.name === readOnlyName);
  const tools = agent ? agent.frontmatter.tools || [] : ['Write'];
  const writes = tools.filter((tool) => lib.WRITE_TOOLS.includes(tool));
  check(writes.length === 0, `${readOnlyName} declares no write tool`, writes.join(', '));
}

// --- Nothing of the hierarchy is left ---
const retiredFiles = names.filter((name) => RETIRED_NAME.test(name));
check(retiredFiles.length === 0, 'no agent of the retired hierarchy remains', retiredFiles.join(', '));
const retiredEntries = RETIRED_ENTRIES.filter((entry) => fs.existsSync(path.join(AGENTS_DIR, entry)));
check(retiredEntries.length === 0, 'no hierarchy support file remains', retiredEntries.join(', '));

// --- The index matches the folder ---
const index = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'));
const indexedNames = index.agents.map((entry) => entry.name).sort();
const diskNames = names.slice().sort();
check(JSON.stringify(indexedNames) === JSON.stringify(diskNames), 'agents.json lists exactly the agent files', `index ${indexedNames.length}, disk ${diskNames.length}`);
check(index.totalAgents === diskNames.length, 'agents.json totalAgents matches');
const reviewerEntry = index.agents.find((entry) => entry.name === 'mais_reviewer');
check(Boolean(reviewerEntry) && reviewerEntry.readOnly === true, 'agents.json marks the reviewer as read-only');

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
