#!/usr/bin/env node
/**
 * MAIS+ context-weight.js Test Suite
 *
 * The script of the mais_token_audit skill measures what skills, commands and
 * agents cost in context. Every case builds its own project tree in a temp dir,
 * so the figures asserted here do not depend on the repository contents.
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const SCRIPT_PATH = path.join(PROJECT_ROOT, '.claude', 'skills', 'mais_token_audit', 'scripts', 'context-weight.js');
const contextWeight = require(SCRIPT_PATH);

let testsRun = 0;
const failures = [];

function runTest(name, fn) {
  testsRun++;
  try {
    fn();
  } catch (error) {
    failures.push({ name, error: error.message });
  }
}

function assertEqual(actual, expected, message) {
  const actualText = JSON.stringify(actual);
  const expectedText = JSON.stringify(expected);
  if (actualText !== expectedText) {
    throw new Error(`${message || 'Value mismatch'}: expected ${expectedText}, got ${actualText}`);
  }
}

function writeFile(root, relativePath, content) {
  const filePath = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content);
}

function buildProject() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-context-weight-'));
  const listedSkill = '---\nname: alpha\ndescription: "0123456789"\n---\n' + 'a'.repeat(360);
  const hiddenSkill = '---\ndescription: hidden skill text\ndisable-model-invocation: true\n---\n' + 'b'.repeat(40);
  const command = '---\ndescription: \'abcde\'\n---\n' + 'c'.repeat(100);
  const agentPlain = '---\nname: plain\ndescription: plain agent\ntools: Read\n---\nbody';
  const agentPreload = '---\nname: loader\ndescription: loader agent\nskills:\n  - alpha\n---\nbody';

  writeFile(root, '.claude/skills/alpha/SKILL.md', listedSkill);
  writeFile(root, '.claude/skills/beta/SKILL.md', hiddenSkill);
  writeFile(root, '.claude/skills/no-skill-file/notes.md', 'not a skill');
  writeFile(root, '.claude/skills/CLAUDE.md', 'index, not a skill');
  writeFile(root, '.claude/commands/run.md', command);
  writeFile(root, '.claude/commands/CLAUDE.md', '---\ndescription: index\n---\nindex');
  writeFile(root, '.claude/agents/plain.md', agentPlain);
  writeFile(root, '.claude/agents/loader.md', agentPreload);
  writeFile(root, '.claude/agents/README.md', 'index');
  writeFile(root, '.claude/agents/plain_ext.md', '# Sidecar for plain.md, no frontmatter\n' + 'd'.repeat(4000));
  writeFile(root, 'CLAUDE.md', 'e'.repeat(400));
  writeFile(root, '.claude/CLAUDE.md', 'f'.repeat(200));
  writeFile(root, '.claude/rules/base.md', 'g'.repeat(80));
  writeFile(root, '.claude/rules/web/scoped.md', '---\npaths:\n  - "src/**"\n---\n' + 'h'.repeat(971));
  return root;
}

const projectRoot = buildProject();
const result = contextWeight.measure(projectRoot, 5);

runTest('should count CLAUDE.md and unscoped rules as loaded at start, and scoped rules apart', () => {
  const memory = result.always_in_context.memory_files;
  assertEqual(memory.count, 3, 'files at start');
  assertEqual(memory.tokens, 170, 'tokens at start');
  assertEqual(memory.heaviest[0], { name: 'CLAUDE.md', tokens: 100 }, 'heaviest');
  assertEqual(memory.on_demand_count, 1, 'scoped rules');
  assertEqual(memory.on_demand_tokens, 250, 'scoped tokens');
});

runTest('should count only folders that contain a SKILL.md', () => {
  assertEqual(result.skills.count, 2, 'skills.count');
});

runTest('should leave skills with disable-model-invocation out of the listed descriptions', () => {
  assertEqual(result.skills.listed_count, 1, 'skills.listed_count');
  assertEqual(result.skills.listed_description_chars, 10, 'skills.listed_description_chars');
});

runTest('should add listed skill and command descriptions into always_in_context', () => {
  assertEqual(result.always_in_context.listed_description_chars, 15, 'listed chars');
  assertEqual(result.always_in_context.listed_description_tokens, 4, 'listed tokens');
});

runTest('should skip CLAUDE.md and README.md when listing commands and agents', () => {
  assertEqual(result.commands.count, 1, 'commands.count');
  assertEqual(result.agents.count, 2, 'agents.count');
});

runTest('should not count a file without agent frontmatter as an agent', () => {
  const agentNames = result.agents.heaviest.map(agent => agent.name);
  assertEqual(agentNames.includes('plain_ext'), false, 'sidecar listed as agent');
});

runTest('should order the heaviest items by estimated tokens', () => {
  const heaviestSkill = result.skills.heaviest[0];
  assertEqual(heaviestSkill.name, 'alpha', 'heaviest skill');
  const alphaLength = '---\nname: alpha\ndescription: "0123456789"\n---\n'.length + 360;
  assertEqual(heaviestSkill.tokens, Math.round(alphaLength / 4), 'heaviest skill tokens');
});

runTest('should report the agents that preload skills', () => {
  assertEqual(result.agents.preloading_skills, ['loader'], 'preloading_skills');
});

runTest('should return empty figures for a project without a .claude folder', () => {
  const emptyRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-context-weight-empty-'));
  const emptyResult = contextWeight.measure(emptyRoot, 5);
  assertEqual(emptyResult.skills.count, 0, 'skills.count');
  assertEqual(emptyResult.always_in_context.listed_description_chars, 0, 'listed chars');
  fs.rmSync(emptyRoot, { recursive: true, force: true });
});

runTest('should print one JSON document from the CLI', () => {
  const run = spawnSync(process.execPath, [SCRIPT_PATH, '--root', projectRoot, '--top', '1'], { encoding: 'utf8' });
  const payload = JSON.parse(run.stdout);
  assertEqual(run.status, 0, 'exit code');
  assertEqual(payload.skills.heaviest.length, 1, 'top limit');
});

runTest('should reject a --top that is not a positive integer with a JSON error', () => {
  const run = spawnSync(process.execPath, [SCRIPT_PATH, '--root', projectRoot, '--top', 'many'], { encoding: 'utf8' });
  const payload = JSON.parse(run.stdout);
  assertEqual(run.status, 1, 'exit code');
  assertEqual(payload.error, 'INVALID_TOP', 'error code');
});

fs.rmSync(projectRoot, { recursive: true, force: true });

const passed = testsRun - failures.length;
const summary = { suite: 'context-weight', total: testsRun, passed, failed: failures.length, failures };
process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
process.exitCode = failures.length > 0 ? 1 : 0;
