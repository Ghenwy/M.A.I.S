#!/usr/bin/env node
/**
 * MAIS+ Framework - Context Scripts Test Suite
 *
 * Tests para RESEARCH-04 implementations:
 * - mws.js integration and the TF-IDF memory search (tfidf-search.js)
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
// TEST SUITE 3: MWS Integration
// ============================================


const mwsPath = path.join(SCRIPTS_DIR, 'preflight/mws.js');

// TEST 3.1: MWS --status includes entry counts

const mwsStatus = runScript(mwsPath, '--status');
// mws exits 1 when memory is degraded; the report is printed either way
if (/\(\d+ entries\)/.test(mwsStatus.output)) {
  pass('MWS --status shows entry counts per memory file');
} else {
  fail('MWS --status is missing the entry counts');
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
