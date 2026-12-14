#!/usr/bin/env node
'use strict';

/**
 * Memory write flow tests.
 *
 * These run the real CLI and the real writers against a temporary framework
 * root (FRAMEWORK_ROOT), then read the files back. They cover what the
 * persistence tests in memory.test.js do not: that each mode lands in its own
 * tier, that IDs stay unique after compaction, and that compaction archives
 * the oldest entries.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const SCRIPTS_DIR = path.resolve(__dirname, '../../scripts');
const WRITER_CLI = path.join(SCRIPTS_DIR, 'operativa/memory-bank-writer.js');
const memoryUtils = require(path.join(SCRIPTS_DIR, 'operativa/memory-utils'));
const memoryWriters = require(path.join(SCRIPTS_DIR, 'operativa/memory-writers'));
const normalizers = require(path.join(SCRIPTS_DIR, 'shared/memory-normalizers'));

const AGENT_PATH = '.claude/Memory/agentMemory.json';
const FRAMEWORK_PATH = '.claude/Memory/frameworkMemory.json';
const MAIS_PATH = '.claude/Memory/maisMemory.json';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    passed += 1;
    process.stdout.write(`[PASS] ${message}\n`);
    return;
  }
  failed += 1;
  process.stdout.write(`[FAIL] ${message}\n`);
}

function makeRoot() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-memory-flow-'));
  fs.mkdirSync(path.join(root, '.claude', 'Memory'), { recursive: true });
  return root;
}

function removeRoot(root) {
  fs.rmSync(root, { recursive: true, force: true });
}

function runCli(root, args) {
  const env = { ...process.env, FRAMEWORK_ROOT: root };
  delete env.CLAUDE_PROJECT_DIR;
  try {
    const stdout = execFileSync(process.execPath, [WRITER_CLI, ...args], {
      env,
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 20000
    });
    return { exitCode: 0, payload: parseLastJsonLine(stdout) };
  } catch (error) {
    const stdout = typeof error.stdout === 'string' ? error.stdout : '';
    return { exitCode: error.status, payload: parseLastJsonLine(stdout) };
  }
}

function parseLastJsonLine(stdout) {
  const lines = stdout.split('\n').filter((line) => line.trim().startsWith('{'));
  if (lines.length === 0) return null;
  try {
    return JSON.parse(lines[lines.length - 1]);
  } catch (_error) {
    return null;
  }
}

function load(root, relativePath) {
  return memoryUtils.loadMemory(root, relativePath);
}

function agentEntries(root) {
  const memory = load(root, AGENT_PATH);
  return memory ? normalizers.listAgentMemoryEntries(memory) : [];
}

function frameworkEntries(root) {
  const memory = load(root, FRAMEWORK_PATH);
  return memory ? normalizers.listFrameworkMemoryEntries(memory) : [];
}

function maisPatterns(root) {
  const memory = load(root, MAIS_PATH);
  return memory ? normalizers.listMaisPatterns(memory) : { positive: [], negative: [] };
}

function findDuplicates(values) {
  return values.filter((value, index) => values.indexOf(value) !== index);
}

function waitOneMillisecond() {
  const start = Date.now();
  while (Date.now() === start) {
    // busy wait: entry timestamps have millisecond resolution
  }
}

const KNOWLEDGE_TEXT = 'Decision: core scripts log through the Pino logger because stdout is reserved for JSON payloads in this framework.';
const NEGATIVE_TEXT = 'Never publish invented numbers in a report because every figure must come from a command that was run.';
const POSITIVE_TEXT = 'Verify each change in a clean worktree before committing because tests rewrite tracked files in this project.';

// ---------------------------------------------------------------------------
// CLI: each mode writes to its own tier
// ---------------------------------------------------------------------------

{
  const root = makeRoot();
  try {
    const agentRun = runCli(root, ['mais_back_one', 'backend/cache', 'status:ok', '', 'cache with atomic writes']);
    assert(agentRun.exitCode === 0 && agentRun.payload?.status === 'written', 'CLI agent mode reports written');
    assert(agentEntries(root).some((entry) => entry.agent === 'mais_back_one'), 'CLI agent mode writes to agentMemory');

    const frameworkRun = runCli(root, ['--framework', '', 'console.log in core', 'use the pino logger in core', '', KNOWLEDGE_TEXT]);
    assert(frameworkRun.exitCode === 0 && frameworkRun.payload?.status === 'written', 'CLI --framework reports written');
    assert(/^K-\d{6}$/.test(frameworkRun.payload?.entry_id || ''), 'CLI --framework returns a K- entry id');
    const knowledge = frameworkEntries(root);
    assert(knowledge.some((entry) => entry.details === KNOWLEDGE_TEXT), 'CLI --framework writes to frameworkMemory');
    assert(knowledge.some((entry) => entry.trigger === 'console.log in core' && entry.decision_rule === 'use the pino logger in core'),
      'CLI --framework keeps trigger and decision rule');

    const negativeRun = runCli(root, ['--mais', '--type', 'negative', '', 'report figures', 'never invent data in a report', '', NEGATIVE_TEXT]);
    assert(negativeRun.exitCode === 0 && negativeRun.payload?.status === 'written', 'CLI --mais negative reports written');
    const positiveRun = runCli(root, ['--mais', '--type', 'positive', '', 'verification', 'verify in a clean worktree', '', POSITIVE_TEXT]);
    assert(positiveRun.exitCode === 0 && /^P-\d{6}$/.test(positiveRun.payload?.entry_id || ''), 'CLI --mais positive returns a P- id');
    const patterns = maisPatterns(root);
    assert(patterns.negative.some((entry) => entry.details === NEGATIVE_TEXT), 'CLI --mais negative writes to maisMemory');
    assert(patterns.positive.some((entry) => entry.details === POSITIVE_TEXT), 'CLI --mais positive writes to maisMemory');

    const leaked = agentEntries(root).filter((entry) => String(entry.agent).startsWith('--'));
    assert(leaked.length === 0, 'CLI mode flags never become agentMemory entries');
    assert(agentEntries(root).length === 1, 'agentMemory holds only the agent-mode entry');

    const duplicateRun = runCli(root, ['--framework', '', 'Console.log in core', 'Use the pino logger in core.', '', 'other context']);
    assert(duplicateRun.exitCode === 0 && duplicateRun.payload?.status === 'duplicate', 'CLI reports a duplicate without writing');
    assert(duplicateRun.payload?.entry_id === frameworkRun.payload?.entry_id, 'CLI duplicate names the entry that already holds the lesson');
    assert(frameworkEntries(root).length === 1, 'a lesson that differs only in case and punctuation is not stored twice');

    const sameContextRun = runCli(root, ['--framework', '', 'console.log in core', 'write diagnostics to stderr, never to stdout', '', KNOWLEDGE_TEXT]);
    assert(sameContextRun.payload?.status === 'written', 'a different rule with the same context is a new lesson');

    const rejectedRun = runCli(root, ['--framework', '', 'trigger', 'rule', '', KNOWLEDGE_TEXT]);
    assert(rejectedRun.exitCode === 1 && rejectedRun.payload?.status === 'rejected', 'CLI exits 1 when the quality gate rejects');
    assert(typeof rejectedRun.payload?.reason === 'string' && rejectedRun.payload.reason.length > 0, 'CLI rejection carries a reason');

    const missingTypeRun = runCli(root, ['--mais', '', 'trigger', 'rule', '', NEGATIVE_TEXT]);
    assert(missingTypeRun.exitCode === 1 && missingTypeRun.payload?.status === 'error', 'CLI --mais without --type exits 1');

    const tooFewRun = runCli(root, ['--framework', 'only', 'three', 'args']);
    assert(tooFewRun.exitCode === 1, 'CLI exits 1 with too few arguments');
  } catch (error) {
    assert(false, `CLI mode tests threw: ${error.message}`);
  } finally {
    removeRoot(root);
  }
}

// ---------------------------------------------------------------------------
// Compaction keeps the newest entries and IDs never repeat
// ---------------------------------------------------------------------------

{
  const root = makeRoot();
  try {
    const total = memoryUtils.CONFIG.maxEntries + 15;
    for (let index = 1; index <= total; index++) {
      memoryWriters.writeAgentMemory(root, 'mais_back_one', `scope-${index}`, `n:${index}`, '', `note ${index}`);
      waitOneMillisecond();
    }
    const live = agentEntries(root);
    const liveNumbers = live.map((entry) => parseInt(entry.metrics.n, 10));
    const newest = Math.max(...liveNumbers);
    const oldest = Math.min(...liveNumbers);
    assert(newest === total, 'agentMemory keeps the newest entry after compaction');
    assert(live.length < memoryUtils.CONFIG.maxEntries, 'agentMemory stays under the entry cap');
    assert(newest - oldest === live.length - 1, 'agentMemory keeps a contiguous newest block, not old leftovers');
    assert(findDuplicates(live.map((entry) => entry.id)).length === 0, 'agentMemory ids are unique after compaction');

    const archive = load(root, '.claude/Memory/agentMemoryLD.json');
    const archivedBatches = archive ? normalizers.listAgentMemoryEntries(archive) : [];
    assert(archivedBatches.length >= 1, 'agentMemory compaction writes a batch to the long-term archive');

    for (let index = total + 1; index <= total * 2; index++) {
      memoryWriters.writeAgentMemory(root, 'mais_back_one', `scope-${index}`, `n:${index}`, '', `note ${index}`);
    }
    const laterArchive = load(root, '.claude/Memory/agentMemoryLD.json');
    const laterBatches = normalizers.listAgentMemoryEntries(laterArchive);
    const batchIds = laterBatches.map((batch) => batch.id);
    assert(laterBatches.length >= 2, 'a second compaction adds a second archive batch');
    assert(findDuplicates(batchIds).length === 0, 'archive batch ids never repeat');
  } catch (error) {
    assert(false, `agent compaction tests threw: ${error.message}`);
  } finally {
    removeRoot(root);
  }
}

{
  const root = makeRoot();
  try {
    const total = memoryUtils.CONFIG.maxEntries + 15;
    const issuedIds = [];
    for (let index = 1; index <= total; index++) {
      const details = `Knowledge ${index}: write files atomically because readers must never see partial content, variant ${index}.`;
      const result = memoryWriters.writeFrameworkMemory(root, details, `trigger-${index}`, `write the file atomically, case ${index}`, {});
      if (result.entry_id) issuedIds.push(result.entry_id);
      waitOneMillisecond();
    }
    assert(issuedIds.length === total, 'frameworkMemory accepts every distinct structured entry');
    assert(findDuplicates(issuedIds).length === 0, 'frameworkMemory never issues the same id twice');
    const live = frameworkEntries(root);
    assert(findDuplicates(live.map((entry) => entry.id)).length === 0, 'frameworkMemory live ids are unique after compaction');
    assert(live.some((entry) => entry.trigger === `trigger-${total}`), 'frameworkMemory keeps the newest entry after compaction');
    assert(!live.some((entry) => entry.trigger === 'trigger-1'), 'frameworkMemory archives the oldest entry');

    const archived = load(root, '.claude/Memory/frameworkMemoryLD.json')?.knowledge_base?.entries || [];
    const firstArchived = archived.find((entry) => entry.trigger === 'trigger-1');
    assert(firstArchived?.decision_rule === 'write the file atomically, case 1', 'frameworkMemory archives whole entries with their rule');
    assert(archived.length + live.length === total, 'frameworkMemory compaction loses no lesson');
    const allIds = archived.concat(live).map((entry) => entry.id);
    assert(findDuplicates(allIds).length === 0, 'live and archived framework ids never collide');

    const again = memoryWriters.writeFrameworkMemory(root, '', 'trigger-1', 'Write the file atomically, case 1.', {});
    assert(again.duplicate === true && again.entry_id === firstArchived?.id, 'a lesson already in the archive is a duplicate');
  } catch (error) {
    assert(false, `framework compaction tests threw: ${error.message}`);
  } finally {
    removeRoot(root);
  }
}

{
  const root = makeRoot();
  try {
    const first = memoryWriters.writeMaisMemory(root, 'negative', NEGATIVE_TEXT, 'trigger-a', 'never skip the tests to get green', {}, 'technical');
    const second = memoryWriters.writeMaisMemory(root, 'negative', NEGATIVE_TEXT, 'trigger-b', 'never print a token in a log line', {}, 'framework');
    assert(first.pattern_id !== second.pattern_id, 'maisMemory ids are unique across sections');
    const all = maisPatterns(root).negative.map((entry) => entry.id);
    assert(findDuplicates(all).length === 0, 'maisMemory holds no repeated negative id');

    const junk = memoryWriters.writeMaisMemory(root, 'positive', '', 'x', 'y', {}, 'technical');
    assert(junk.rejected === true, 'maisMemory rejects a lesson without a real trigger and rule');
    const crossSection = memoryWriters.writeMaisMemory(root, 'negative', '', 'Trigger-A', 'Never skip the tests to get green.', {}, 'framework');
    assert(crossSection.duplicate === true && crossSection.pattern_id === first.pattern_id, 'maisMemory finds a duplicate lesson in another section');
  } catch (error) {
    assert(false, `mais id tests threw: ${error.message}`);
  } finally {
    removeRoot(root);
  }
}

// ---------------------------------------------------------------------------
// Auto-learn writes through the canonical writers
// ---------------------------------------------------------------------------

{
  const root = makeRoot();
  const previousRoot = process.env.FRAMEWORK_ROOT;
  process.env.FRAMEWORK_ROOT = root;
  try {
    const autoLearn = require(path.join(SCRIPTS_DIR, 'learning/mais-learn-auto'));
    autoLearn.resetState();

    const plainScore = autoLearn.scoreContent('Agent execution');
    assert(plainScore.structure_score === 0 && plainScore.confidence < autoLearn.AUTO_LEARN_CONFIG.minConfidence,
      'auto-learn scores content without structure below the threshold');

    const structuredText = 'Decision: use hexagonal architecture because the domain must stay isolated when adapters change in this project.';
    const structuredScore = autoLearn.scoreContent(structuredText);
    assert(structuredScore.structure_score >= autoLearn.AUTO_LEARN_CONFIG.minStructureScore, 'auto-learn measures structure on the text');

    const finding = {
      id: 'FLOW-1',
      type: 'knowledge',
      category: 'task-completed',
      content_preview: structuredText,
      confidence: structuredScore.confidence,
      structure_score: structuredScore.structure_score,
      session_id: 'flow-test'
    };
    const check = autoLearn.shouldAutoExtract(finding);
    assert(check.trigger === true, 'auto-learn triggers for a structured finding scored by scoreContent');

    const result = autoLearn.executeAutoLearn(finding, { autoWrite: true, logEvents: false });
    assert(result.written === true && /^K-\d{6}$/.test(result.entry_id || ''), 'auto-learn reports a K- entry id');
    const knowledge = frameworkEntries(root);
    assert(knowledge.some((entry) => entry.details === structuredText), 'auto-learn entry lands in knowledge_base.entries');
    const rawFile = JSON.parse(fs.readFileSync(path.join(root, FRAMEWORK_PATH), 'utf8'));
    assert(rawFile.data.entries === undefined, 'auto-learn no longer writes a stray top-level entries array');

    const weakFinding = { ...finding, id: 'FLOW-2', content_preview: 'Agent execution', confidence: 0.95, structure_score: 4 };
    const weakResult = autoLearn.executeAutoLearn(weakFinding, { autoWrite: true, logEvents: false });
    assert(weakResult.written === false, 'auto-learn does not report a rejected write as written');
  } catch (error) {
    assert(false, `auto-learn tests threw: ${error.message}`);
  } finally {
    if (previousRoot === undefined) {
      delete process.env.FRAMEWORK_ROOT;
    } else {
      process.env.FRAMEWORK_ROOT = previousRoot;
    }
    removeRoot(root);
  }
}

process.stdout.write(`\nSummary: passed=${passed} failed=${failed}\n`);
process.exit(failed === 0 ? 0 : 1);
