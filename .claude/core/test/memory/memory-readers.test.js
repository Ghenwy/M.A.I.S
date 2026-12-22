#!/usr/bin/env node
'use strict';

/**
 * Memory reader tests.
 *
 * maisMemory has one on-disk format (behaviors.sections.<name>.{positive,negative}).
 * These tests run the real readers against a temporary project and check that
 * they see patterns in that format, that a legacy flat file is still read, and
 * that maisMemory archives its oldest patterns instead of growing forever.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const SCRIPTS_DIR = path.resolve(__dirname, '../../scripts');
const SEARCH_CLI = path.join(SCRIPTS_DIR, 'context/tfidf-search.js');
const CHECK_CLI = path.join(SCRIPTS_DIR, 'preflight/memory-check.js');
const memoryUtils = require(path.join(SCRIPTS_DIR, 'operativa/memory-utils'));
const memoryWriters = require(path.join(SCRIPTS_DIR, 'operativa/memory-writers'));
const normalizers = require(path.join(SCRIPTS_DIR, 'shared/memory-normalizers'));

const MAIS_PATH = '.claude/Memory/maisMemory.json';
const MAIS_ARCHIVE_PATH = '.claude/Memory/maisMemoryLD.json';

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
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-memory-readers-'));
  fs.mkdirSync(path.join(root, '.claude', 'Memory'), { recursive: true });
  return root;
}

function removeRoot(root) {
  fs.rmSync(root, { recursive: true, force: true });
}

function runCli(root, cliPath, args) {
  const env = { ...process.env, FRAMEWORK_ROOT: root, MAIS_SILENT_LOGGER: 'true' };
  delete env.CLAUDE_PROJECT_DIR;
  try {
    const stdout = execFileSync(process.execPath, [cliPath, ...args], {
      env,
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 20000
    });
    return { exitCode: 0, stdout };
  } catch (error) {
    const stdout = typeof error.stdout === 'string' ? error.stdout : '';
    return { exitCode: error.status, stdout };
  }
}

function writeRawJson(root, relativePath, data) {
  const fullPath = path.join(root, relativePath);
  fs.writeFileSync(fullPath, JSON.stringify(data, null, 2), 'utf8');
}

function seedOtherTiers(root) {
  writeRawJson(root, '.claude/Memory/agentMemory.json', { memory_bank: { version: '1.0', entries: [] } });
  writeRawJson(root, '.claude/Memory/frameworkMemory.json', { knowledge_base: { version: '1.0', entries: [] } });
}

function maisPatterns(root) {
  const memory = memoryUtils.loadMemory(root, MAIS_PATH);
  return normalizers.listMaisPatterns(memory);
}

function longDetails(label) {
  return `Decision: ${label} must go through the canonical writer because raw file writes skip the quality gate in this project.`;
}

// ---------------------------------------------------------------------------
// Search sees maisMemory in the sectioned format and in the legacy flat one
// ---------------------------------------------------------------------------

{
  const root = makeRoot();
  try {
    seedOtherTiers(root);
    const written = memoryWriters.writeMaisMemory(
      root,
      'negative',
      'Decision: never bypass the zebracorn validator because unvalidated writes corrupt the knowledge store in this project.',
      'writing memory by hand',
      'Use the writer CLI',
      {},
      'framework'
    );
    assert(written.success === true && !written.duplicate, 'writer stores a sectioned maisMemory pattern');

    const sectioned = runCli(root, SEARCH_CLI, ['zebracorn', '--type=mais']);
    assert(sectioned.stdout.includes(written.pattern_id), 'search finds a pattern stored under behaviors.sections');

    const byRule = runCli(root, SEARCH_CLI, ['writer CLI', '--type=mais']);
    assert(byRule.stdout.includes(written.pattern_id), 'search indexes decision_rule of maisMemory patterns');

    const later = memoryWriters.writeMaisMemory(
      root,
      'positive',
      'Decision: always run the narwhalsync step first because later steps read its output in this project.',
      'starting a sync',
      'Run the sync step first',
      {},
      'technical'
    );
    const afterWrite = runCli(root, SEARCH_CLI, ['narwhalsync', '--type=mais']);
    assert(afterWrite.stdout.includes(later.pattern_id), 'search rebuilds a stale index after memory changes');
  } catch (error) {
    assert(false, `sectioned search tests threw: ${error.message}`);
  } finally {
    removeRoot(root);
  }
}

{
  const root = makeRoot();
  try {
    seedOtherTiers(root);
    memoryWriters.writeMaisMemory(root, 'negative', longDetails('skipping the pangolinstep check'), 'old index', 'rebuild the stale index', {}, 'technical');
    const indexPath = path.join(root, '.claude', 'Framework', 'cache', 'tfidf-index.json');
    fs.mkdirSync(path.dirname(indexPath), { recursive: true });
    const oldIndex = {
      version: '1.0',
      created: new Date(Date.now() + 60000).toISOString(),
      stats: { documents: 0, terms: 0, inverted_index_size: 0 },
      idf: {},
      documents: [],
      invertedIndex: {}
    };
    writeRawJson(root, '.claude/Framework/cache/tfidf-index.json', oldIndex);
    const rebuilt = runCli(root, SEARCH_CLI, ['pangolinstep', '--type=mais']);
    assert(rebuilt.stdout.includes('N-'), 'search rebuilds an index written by an older index version');
    const storedIndex = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
    const storedVersion = storedIndex.data ? storedIndex.data.version : storedIndex.version;
    assert(storedVersion !== '1.0', 'the rebuilt index carries the current index version');
  } catch (error) {
    assert(false, `index version tests threw: ${error.message}`);
  } finally {
    removeRoot(root);
  }
}

{
  const root = makeRoot();
  try {
    seedOtherTiers(root);
    const legacyEntry = { id: 'N-LEGACY-777', timestamp: '2026-01-01T00:00:00Z', pattern: 'Skipping the quokkafile step', result: 'Broken install' };
    writeRawJson(root, MAIS_PATH, { behaviors: { version: '1.0', positive: [], negative: [legacyEntry] } });

    const legacy = runCli(root, SEARCH_CLI, ['quokkafile', '--type=mais']);
    assert(legacy.stdout.includes('N-LEGACY-777'), 'search still reads a legacy flat maisMemory file');

    const check = runCli(root, CHECK_CLI, ['--json']);
    const report = JSON.parse(check.stdout);
    assert(report.files['maisMemory.json'].entries === 1, 'memory-check counts maisMemory patterns');

    const added = memoryWriters.writeMaisMemory(root, 'positive', '', 'writing to an old file', 'migrate the flat arrays into sections', {}, 'technical');
    const rawFile = JSON.parse(fs.readFileSync(path.join(root, MAIS_PATH), 'utf8'));
    const storedBehaviors = rawFile.data ? rawFile.data.behaviors : rawFile.behaviors;
    assert(storedBehaviors.positive === undefined && storedBehaviors.negative === undefined,
      'the writer leaves no flat positive/negative arrays');
    const patterns = maisPatterns(root);
    assert(patterns.positive.some((entry) => entry.id === added.pattern_id), 'the writer stores the new pattern in a section');
    assert(patterns.negative.some((entry) => entry.id === 'N-LEGACY-777'), 'the writer keeps the legacy pattern when it migrates the file');
  } catch (error) {
    assert(false, `legacy reader tests threw: ${error.message}`);
  } finally {
    removeRoot(root);
  }
}

{
  const root = makeRoot();
  try {
    memoryWriters.writeAgentMemory(root, 'reader-test', 'testing', 'status=ok', '', 'Decision: reader test entry kept long enough to pass the gate because short notes are rejected in this project.');
    memoryWriters.writeFrameworkMemory(root, longDetails('framework entry'), 'reader test', 'count through the normalizers', {});
    memoryWriters.writeMaisMemory(root, 'positive', longDetails('mais entry'), 'reader test', 'count the stored patterns', {}, 'technical');

    const check = runCli(root, CHECK_CLI, ['--json']);
    const report = JSON.parse(check.stdout);
    assert(report.files['frameworkMemory.json'].entries === 1, 'memory-check counts entries inside the versioned envelope');
    assert(report.files['maisMemory.json'].entries === 1, 'memory-check counts sectioned maisMemory patterns');
    assert(report.files['agentMemory.json'].entries >= 1, 'memory-check counts agentMemory entries');
  } catch (error) {
    assert(false, `memory-check tests threw: ${error.message}`);
  } finally {
    removeRoot(root);
  }
}

// ---------------------------------------------------------------------------
// maisMemory archives its oldest patterns and keeps protected sections
// ---------------------------------------------------------------------------

{
  const root = makeRoot();
  try {
    const limit = memoryUtils.CONFIG.maisMaxPatterns;
    const identity = memoryWriters.writeMaisMemory(root, 'positive', longDetails('identity pattern'), 'identity', 'keep this identity forever', {}, 'identity');
    const earlyPositive = memoryWriters.writeMaisMemory(root, 'positive', longDetails('early technical pattern'), 'early', 'this one is archived first', {}, 'technical');
    const total = limit + 1;
    let compactions = 0;
    for (let index = 1; index <= total; index += 1) {
      const result = memoryWriters.writeMaisMemory(root, 'negative', longDetails(`technical pattern number ${index}`), `trigger-${index}`, `technical rule number ${index}`, {}, 'technical');
      if (result.compaction && result.compaction.compacted) compactions += 1;
    }
    assert(compactions === 1, 'maisMemory compacts once when it passes the limit');

    const live = maisPatterns(root);
    const liveCount = live.positive.length + live.negative.length;
    assert(liveCount < limit, 'maisMemory stays under the limit after compaction');
    assert(live.positive.some((entry) => entry.id === identity.pattern_id), 'maisMemory never archives the identity section');
    assert(live.negative.some((entry) => entry.trigger === `trigger-${total}`), 'maisMemory keeps the newest pattern');
    assert(!live.negative.some((entry) => entry.trigger === 'trigger-1'), 'maisMemory archives the oldest pattern');

    const archive = memoryUtils.loadMemory(root, MAIS_ARCHIVE_PATH);
    const archived = archive.archive.entries;
    assert(archived.length + liveCount === total + 2, 'no pattern is lost between maisMemory and its archive');
    const oldest = archived.find((entry) => entry.trigger === 'trigger-1');
    assert(Boolean(oldest) && oldest.section === 'technical' && oldest.pattern_type === 'negative' && oldest.decision_rule === 'technical rule number 1',
      'archived patterns keep their full content and origin');

    const next = memoryWriters.writeMaisMemory(root, 'negative', longDetails('pattern written after compaction'), 'after', 'written after compaction', {}, 'technical');
    const archivedIds = archived.map((entry) => entry.id);
    assert(!archivedIds.includes(next.pattern_id), 'ids issued after compaction do not reuse archived ids');

    assert(archivedIds.includes(earlyPositive.pattern_id), 'the only non-protected positive pattern is archived');
    const nextPositive = memoryWriters.writeMaisMemory(root, 'positive', longDetails('positive written after its peers were archived'), 'after-positive', 'positive written after compaction', {}, 'technical');
    assert(nextPositive.success === true && !archivedIds.includes(nextPositive.pattern_id),
      'a new id does not reuse an archived id when no live pattern of that type outranks it');
  } catch (error) {
    assert(false, `mais compaction tests threw: ${error.message}`);
  } finally {
    removeRoot(root);
  }
}

// ---------------------------------------------------------------------------
// Session analyzer heuristics match whole words only
// ---------------------------------------------------------------------------

{
  try {
    const sessionCore = require(path.join(SCRIPTS_DIR, 'operativa/session-core'));
    const analyze = (text) => {
      const line = JSON.stringify({ type: 'user', message: { content: text } });
      return sessionCore.analyzeLine(line, 1);
    };

    const neutral = analyze('Another console normal note about the controller');
    assert(neutral.length === 0, 'analyzer finds nothing in neutral text ("no" in "another", "ole" in "console", "mal" in "normal")');

    const correction = analyze('No, eso esta mal. En realidad queria otra cosa');
    assert(correction.some((finding) => finding.heuristic === 'user_correction'), 'analyzer still detects a real user correction');

    const approval = analyze('perfecto, muy bien');
    assert(approval.some((finding) => finding.heuristic === 'user_approval'), 'analyzer still detects a real user approval');

    const delimited = [
      ['We decided PostgreSQL', 'architectural_decision'],
      ['The root cause was deadlock', 'solution_discovered'],
      ['GET /api/users', 'api_contract'],
      ['Change settings.yaml', 'configuration_insight']
    ];
    for (const [text, heuristicName] of delimited) {
      const found = analyze(text);
      assert(found.some((finding) => finding.heuristic === heuristicName), `analyzer keeps "${text}" as ${heuristicName} (pattern ends or starts at a delimiter)`);
    }

    const accented = analyze('La configuración quedó así');
    assert(!accented.some((finding) => finding.matched_text === 'así' && finding.heuristic === 'user_correction'),
      'analyzer treats accented words as whole words');
  } catch (error) {
    assert(false, `session analyzer tests threw: ${error.message}`);
  }
}

// ---------------------------------------------------------------------------
// Session analyzer reads real Claude Code sessions
// ---------------------------------------------------------------------------

{
  const root = makeRoot();
  try {
    const sessionCore = require(path.join(SCRIPTS_DIR, 'operativa/session-core'));
    const sessionIo = require(path.join(SCRIPTS_DIR, 'operativa/session-io'));

    assert(sessionIo.getProjectSlug('/home/user/m.a.i.s') === '-home-user-m-a-i-s',
      'project slug is the whole path with every non-alphanumeric character as "-"');

    const projectsDir = path.join(root, 'projects');
    fs.mkdirSync(path.join(projectsDir, 'C--Work-app'), { recursive: true });
    fs.mkdirSync(path.join(projectsDir, '-home-user'), { recursive: true });
    assert(sessionIo.findProjectDir(projectsDir, 'c--Work-app') === path.join(projectsDir, 'C--Work-app'),
      'project directory matches a drive letter in another case');
    assert(sessionIo.findProjectDir(projectsDir, '-home-user-other') === null,
      'a project with a longer path does not fall back to a parent directory');

    const toolTurn = (isError, content) => JSON.stringify({
      type: 'user',
      message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_1', is_error: isError, content }] }
    });
    const failed = sessionCore.analyzeLine(toolTurn(true, [{ type: 'text', text: 'Error: the build still failing after the retry' }]), 1);
    assert(failed.some((finding) => finding.type === 'negative'), 'a failed tool call (content as text blocks) is read');
    const ordinary = sessionCore.analyzeLine(toolTurn(false, 'We decided PostgreSQL. perfecto, muy bien'), 1);
    assert(ordinary.length === 0, 'ordinary tool output is not read as something the user said');

    const sessionFile = path.join(root, 'abc123.jsonl');
    const userLine = JSON.stringify({ type: 'user', message: { role: 'user', content: 'perfecto, muy bien' } });
    fs.writeFileSync(sessionFile, `${userLine}\n`, 'utf8');
    const outputDir = path.join(root, 'out');
    fs.mkdirSync(outputDir);
    const analyzer = path.join(SCRIPTS_DIR, 'operativa/session-analyzer.js');
    const stdout = execFileSync('node', [analyzer, sessionFile, outputDir], {
      encoding: 'utf8',
      env: { ...process.env, FRAMEWORK_ROOT: root }
    });
    const payload = JSON.parse(stdout.trim());
    const expectedPath = path.join(outputDir, 'session-analysis-abc123.json');
    assert(payload.status === 'ok' && payload.output_path === expectedPath,
      'analyzer CLI prints one JSON line and writes inside a directory output path');
    assert(fs.existsSync(expectedPath), 'analysis file exists in the output directory');
  } catch (error) {
    assert(false, `session analyzer session tests threw: ${error.message}`);
  } finally {
    removeRoot(root);
  }
}

// ---------------------------------------------------------------------------
// Archived lessons stay searchable
// ---------------------------------------------------------------------------

{
  const root = makeRoot();
  try {
    seedOtherTiers(root);
    const first = memoryWriters.writeFrameworkMemory(root, '', 'quokkaledger migrations', 'run the quokkaledger migration twice', {});
    for (let index = 1; index <= memoryUtils.CONFIG.maxEntries; index += 1) {
      memoryWriters.writeFrameworkMemory(root, '', `filler trigger ${index}`, `filler rule number ${index} for compaction`, {});
    }
    const live = memoryUtils.loadMemory(root, '.claude/Memory/frameworkMemory.json').knowledge_base.entries;
    assert(!live.some((entry) => entry.id === first.entry_id), 'the first lesson was moved to the archive');

    const found = runCli(root, SEARCH_CLI, ['quokkaledger', '--type=framework']);
    assert(found.stdout.includes(first.entry_id), 'search finds a lesson that compaction archived');
    assert(found.stdout.includes('archived'), 'search marks an archived lesson as archived');
  } catch (error) {
    assert(false, `archive search tests threw: ${error.message}`);
  } finally {
    removeRoot(root);
  }
}

process.stdout.write(`\nSummary: passed=${passed} failed=${failed}\n`);
process.exit(failed === 0 ? 0 : 1);
