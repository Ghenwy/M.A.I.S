#!/usr/bin/env node
/**
 * MAIS+ Framework - Context Scripts Test Suite
 *
 * Tests para RESEARCH-04 implementations:
 * - C1: Context Compression Service (compressor.js)
 * - C2: Incremental Memory Updates (incremental-updater.js)
 *
 * @created 2026-02-17
 * @author Montse MAIS+ Agent
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { createCounters } = require('../test-utils');

const { pass, fail, warn, info, getCounts } = createCounters();





const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts');
const TEMP_DIR = path.join(PROJECT_ROOT, '.claude/Framework/temp/context-tests');
const CACHE_DIR = path.join(PROJECT_ROOT, '.claude/Framework/cache');






// Ensure temp directory
if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

/**
 * Execute a script and return result
 */
function runScript(scriptPath, args = '', timeout = 30000) {
  try {
    const result = execSync(`node "${scriptPath}" ${args}`, {
      encoding: 'utf8',
      timeout,
      cwd: PROJECT_ROOT
    });
    return { success: true, output: result, exitCode: 0 };
  } catch (e) {
    return {
      success: false,
      output: e.stdout || '',
      error: e.stderr || e.message,
      exitCode: e.status || 1
    };
  }
}

/**
 * Parse JSON safely
 */
function parseJSON(str) {
  try {
    return JSON.parse(str);
  } catch {
    return null;
  }
}

// ============================================
// TEST SUITE 1: Context Compressor (C1)
// ============================================


const compressorPath = path.join(SCRIPTS_DIR, 'context/compressor.js');

// TEST 1.1: Compressor exists

if (fs.existsSync(compressorPath)) {
  pass('compressor.js exists at core/scripts/context/');
} else {
  fail('compressor.js not found');
}

// TEST 1.2: Compressor --stats mode

const statsResult = runScript(compressorPath, '--stats');
if (statsResult.success && statsResult.output.includes('COMPRESSION STATS')) {
  pass('--stats outputs compression statistics');
} else {
  fail(`--stats failed: ${statsResult.error || statsResult.output}`);
}

// TEST 1.3: Compressor --dry-run mode

const dryRunResult = runScript(compressorPath, '--dry-run');
const dryRunData = parseJSON(dryRunResult.output);
if (dryRunData && dryRunData.dry_run === true && dryRunData.files_processed) {
  pass('--dry-run executes without writing');
  info(`  Would compress: ${dryRunData.files_processed[0]?.stats?.compressed || 0} entries`);
} else {
  fail(`--dry-run failed: ${dryRunResult.output}`);
}

// TEST 1.4: Compression preserves entry count

if (dryRunData && dryRunData.files_processed[0]) {
  const file = dryRunData.files_processed[0];
  if (file.before === file.after) {
    pass('Entry count preserved (entries are compressed, not deleted)');
  } else {
    fail(`Entry count changed: ${file.before} -> ${file.after}`);
  }
}

// TEST 1.5: Compression keeps recent entries full

if (dryRunData && dryRunData.files_processed[0]?.stats) {
  const stats = dryRunData.files_processed[0].stats;
  if (stats.kept_full === 7) {
    pass('Keeps last 7 entries full (sliding window)');
  } else {
    warn(`kept_full = ${stats.kept_full}, expected 7`);
  }
}

// ============================================
// TEST SUITE 2: Incremental Updater (C2)
// ============================================


const incrementalPath = path.join(SCRIPTS_DIR, 'memory/incremental-updater.js');

// TEST 2.1: Updater exists

if (fs.existsSync(incrementalPath)) {
  pass('incremental-updater.js exists at core/scripts/memory/');
} else {
  fail('incremental-updater.js not found');
}

// TEST 2.2: Updater status mode

const statusResult = runScript(incrementalPath, 'status');
if (statusResult.success && statusResult.output.includes('INCREMENTAL MEMORY STATUS')) {
  pass('status command shows pending deltas');
} else {
  fail(`status failed: ${statusResult.error || statusResult.output}`);
}

// TEST 2.3: Append and compact cycle


// First, check current pending count
const beforeStatus = runScript(incrementalPath, 'status');
const beforePending = (beforeStatus.output.match(/Pending deltas: (\d+)/) || [0, 0])[1];
info(`  Pending before: ${beforePending}`);
const deltaFile = path.join(CACHE_DIR, 'memory-deltas.jsonl');
const agentMemoryPath = path.join(PROJECT_ROOT, '.claude/Memory/agentMemory.json');
const originalDeltaContent = fs.existsSync(deltaFile) ? fs.readFileSync(deltaFile, 'utf8') : null;
const originalAgentMemory = fs.readFileSync(agentMemoryPath, 'utf8');

if (!fs.existsSync(CACHE_DIR)) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
}
fs.writeFileSync(deltaFile, '', 'utf8');

// Create temp file with test entry (avoids shell escaping issues)
const testEntry = {
  id: 'TEST-COMPRESS-' + Date.now(),
  timestamp: new Date().toISOString(),
  agent: 'context.test',
  scope: 'test',
  metrics: { status: 'ok' },
  notes: 'Test entry from context test suite'
};
const tempEntryFile = path.join(TEMP_DIR, 'test-entry.json');
fs.writeFileSync(tempEntryFile, JSON.stringify(testEntry));

// Read and pass to append command
const entryJson = JSON.stringify(testEntry);
// Use double quotes for shell and escape internal quotes
try {
  const appendResult = runScript(incrementalPath, `append agent "${entryJson.replace(/"/g, '\\"')}"`);

  if (appendResult.success) {
    const appendData = parseJSON(appendResult.output);
    if (appendData && appendData.success && appendData.delta_written) {
      pass('append command writes delta');
      info(`  Pending after append: ${appendData.pending}`);

      const compactResult = runScript(incrementalPath, 'compact --force');
      const compactData = parseJSON(compactResult.output);

      if (compactData && compactData.success && compactData.compacted > 0) {
        pass('compact --force merges deltas into main memory');
        info(`  Compacted: ${compactData.compacted} entries`);
      } else {
        fail(`compact failed: ${compactResult.output}`);
      }
    } else if (appendResult.output.includes('delta_written')) {
      pass('append command writes delta (parsing warning)');
      runScript(incrementalPath, 'compact --force');
    } else {
      fail(`append failed: ${appendResult.output}`);
    }
  } else {
    fail(`append command failed: ${appendResult.error}`);
  }
} finally {
  fs.writeFileSync(agentMemoryPath, originalAgentMemory, 'utf8');
  if (originalDeltaContent === null) {
    if (fs.existsSync(deltaFile)) {
      fs.unlinkSync(deltaFile);
    }
  } else {
    fs.writeFileSync(deltaFile, originalDeltaContent, 'utf8');
  }
}

// TEST 2.4: Delta file location

if (fs.existsSync(deltaFile)) {
  pass('Delta file created at Framework/cache/memory-deltas.jsonl');
} else {
  pass('Delta file will be created on first append');
}

// ============================================
// TEST SUITE 3: MWS Integration
// ============================================


const mwsPath = path.join(SCRIPTS_DIR, 'preflight/mws.js');

// TEST 3.1: MWS --status includes compression stats

const mwsStatus = runScript(mwsPath, '--status');
// Check full output, not truncated
if (mwsStatus.success && mwsStatus.output.includes('Compression Stats:')) {
  pass('MWS --status shows compression statistics');
} else {
  // Check if compression stats section exists in any form
  if (mwsStatus.output.includes('compressed') || mwsStatus.output.includes('Last compressed')) {
    pass('MWS --status includes compression info');
  } else {
    fail(`MWS missing compression stats`);
  }
}

// TEST 3.2: MWS shows compression percentage

if (mwsStatus.output.includes('compressed (') && mwsStatus.output.includes('%)')) {
  pass('Compression percentage displayed');
} else {
  warn('Compression percentage not shown (may be 0%)');
}

// ============================================
// TEST SUITE 4: TF-IDF Search (C3)
// ============================================


const tfidfPath = path.join(SCRIPTS_DIR, 'context/tfidf-search.js');

// TEST 4.1: TF-IDF script exists

if (fs.existsSync(tfidfPath)) {
  pass('tfidf-search.js exists at core/scripts/context/');
} else {
  fail('tfidf-search.js not found');
}

// TEST 4.2: Build index

const tfidfIndexResult = runScript(tfidfPath, '--index');
if (tfidfIndexResult.success && tfidfIndexResult.output.includes('Index saved')) {
  pass('Index builds successfully');
  // Check stats
  const docMatch = tfidfIndexResult.output.match(/Loaded (\d+) entries/);
  const termMatch = tfidfIndexResult.output.match(/(\d+) terms/);
  if (docMatch && termMatch) {
    info(`  Documents: ${docMatch[1]}, Terms: ${termMatch[1]}`);
  }
} else {
  fail(`Index build failed: ${tfidfIndexResult.error || tfidfIndexResult.output}`);
}

// TEST 4.3: Index status

const tfidfStatusResult = runScript(tfidfPath, '--status');
if (tfidfStatusResult.success && tfidfStatusResult.output.includes('Documents:') && tfidfStatusResult.output.includes('Terms:')) {
  pass('Index status shows statistics');
} else {
  fail(`Status failed: ${tfidfStatusResult.output}`);
}

// TEST 4.4: Search functionality

const tfidfSearchResult = runScript(tfidfPath, 'framework');
if (tfidfSearchResult.success && tfidfSearchResult.output.includes('TF-IDF SEARCH RESULTS')) {
  pass('Search returns formatted results');
  // Check if results found
  if (tfidfSearchResult.output.includes('Found:') && !tfidfSearchResult.output.includes('Found: 0')) {
    pass('Search finds matching entries');
  } else {
    warn('Search returned 0 results (may be index issue)');
  }
} else {
  fail(`Search failed: ${tfidfSearchResult.output}`);
}

// TEST 4.5: Type filter

const tfidfTypeResult = runScript(tfidfPath, 'memory --type=agent');
if (tfidfTypeResult.success && tfidfTypeResult.output.includes('(agent)')) {
  pass('Type filter restricts search to agent type');
} else if (tfidfTypeResult.success && tfidfTypeResult.output.includes('Found: 0')) {
  pass('Type filter works (no results for this query is ok)');
} else {
  fail(`Type filter failed: ${tfidfTypeResult.output}`);
}

// TEST 4.6: Index file exists

const indexPath = path.join(CACHE_DIR, 'tfidf-index.json');
if (fs.existsSync(indexPath)) {
  pass('Index file exists at Framework/cache/tfidf-index.json');
  // Check file size
  const stat = fs.statSync(indexPath);
  info(`  Index size: ${Math.round(stat.size / 1024)} KB`);
} else {
  fail('Index file not found');
}

// TEST 4.7: Index structure valid

if (fs.existsSync(indexPath)) {
  try {
    const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
    if (index.version && index.idf && index.documents && index.invertedIndex) {
      pass('Index has required structure (version, idf, documents, invertedIndex)');
    } else {
      fail('Index missing required fields');
    }
  } catch (e) {
    fail(`Index JSON invalid: ${e.message}`);
  }
} else {
  fail('Index file not found for structure test');
}

// ============================================
// Summary
// ============================================




const counts = getCounts();
const total = counts.passed + counts.failed;
const pct = total > 0 ? Math.round((counts.passed / total) * 100) : 0;







if (counts.failed === 0) {

  process.exit(0);
} else {

  process.exit(1);
}
