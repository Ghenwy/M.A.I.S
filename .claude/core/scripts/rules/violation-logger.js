#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Violation Logger (GC3)
 * Reads framework-health.js output and writes rule/cleancode violations
 * to maisMemory.json as N-XXXXXX behavioral entries.
 *
 * Usage:
 *   node violation-logger.js [--input <path>] [--dry-run] [--output json|text] [--help]
 */

const path = require('path');
const fs = require('fs');
const { parseCliArgs } = require('../shared/arg-parser');
const { readJson, writeJson, fileExists } = require('../shared/file-utils');
const { normalizeMaisMemory } = require('../shared/memory-normalizers');

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const MAIS_MEMORY_PATH = path.join(PROJECT_ROOT, '.claude/Memory/maisMemory.json');
const DEFAULT_REPORT_PATH = path.join(
  PROJECT_ROOT,
  '.claude/Framework/reports/hardening/latest/framework_health_report.json'
);
const SEQUENCE_FILE = path.join(PROJECT_ROOT, '.claude/Framework/cache/violation-seq.json');

const VIOLATION_SOURCES = ['rules-drift', 'cleancode', 'rules-frontmatter'];
const DEDUP_WINDOW_MS = 24 * 60 * 60 * 1000; // 24h

function printUsage() {
  console.log(`
MAIS+ Violation Logger (GC3)

Reads framework-health output and writes violations to maisMemory.json.

Usage:
  node violation-logger.js [OPTIONS]

Options:
  --input <path>       Health report JSON path (default: auto-detect latest)
  --dry-run            Show what would be written without writing
  --output json|text   Output format (default: text)
  --help, -h           Show this help

Exit codes:
  0 = Success
  1 = Error
`);
}

function loadSequence() {
  const dir = path.dirname(SEQUENCE_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fileExists(SEQUENCE_FILE)) return { next: 1 };
  return readJson(SEQUENCE_FILE, { next: 1 });
}

function saveSequence(seq) {
  seq.last_used = new Date().toISOString();
  writeJson(SEQUENCE_FILE, seq);
}

function nextNId() {
  const seq = loadSequence();
  const id = `N-RULE-${String(seq.next).padStart(4, '0')}`;
  seq.next++;
  saveSequence(seq);
  return id;
}

function isDuplicate(existingNegatives, finding, windowMs) {
  const cutoff = Date.now() - windowMs;
  return existingNegatives.some(entry => {
    if (entry.source !== finding.source) return false;
    if (entry.code !== finding.code) return false;
    const entryTime = new Date(entry.timestamp_utc || entry.timestamp || 0).getTime();
    return entryTime > cutoff;
  });
}

/**
 * Filter violations from findings
 */
function filterViolations(findings) {
  return findings.filter(f =>
    VIOLATION_SOURCES.some(src => (f.source || '').includes(src))
  );
}

/**
 * Format output for violations logged
 */
function renderViolationOutput(outputFormat, result, logged, skipped, dryRun) {
  if (outputFormat === 'json') {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`Violation Logger | Found: ${result.violations_found} | Logged: ${result.violations_logged} | Skipped: ${result.skipped}`);
    for (const e of logged) {
      console.log(`  ${dryRun ? '[DRY]' : '[OK]'} ${e.id}: ${e.code} (${e.source})`);
    }
    for (const s of skipped) {
      console.log(`  [SKIP] ${s.code}: ${s.reason}`);
    }
  }
}

function main() {
  const ARG_DEFS = [
    { flag: '--input', type: 'string', default: null },
    { flag: '--dry-run', type: 'boolean', default: false },
    { flag: '--output', type: 'string', default: 'text' },
    { flag: '--help', type: 'boolean', default: false }
  ];

  const parsed = parseCliArgs(ARG_DEFS, process.argv.slice(2));

  if (parsed.help) {
    printUsage();
    process.exit(0);
  }

  const reportPath = parsed.input || DEFAULT_REPORT_PATH;

  if (!fileExists(reportPath)) {
    const msg = `Health report not found: ${reportPath}\nRun: node framework-health.js --check all first`;
    if (parsed.output === 'json') {
      console.log(JSON.stringify({ error: msg, violations_logged: 0 }));
    } else {
      console.error(msg);
    }
    process.exit(1);
  }

  const report = readJson(reportPath, {});
  const allFindings = report.findings || [];
  const violations = filterViolations(allFindings);

  if (violations.length === 0) {
    const msg = 'No rule/cleancode violations found in health report.';
    if (parsed.output === 'json') {
      console.log(JSON.stringify({ violations_found: 0, violations_logged: 0 }));
    } else {
      console.log(msg);
    }
    process.exit(0);
  }

  // Load maisMemory
  // Violations go to behaviors.sections.technical.negative (single maisMemory format)
  const storedMemory = readJson(MAIS_MEMORY_PATH, {});
  const memory = normalizeMaisMemory(storedMemory);
  const technicalNegatives = memory.behaviors.sections.technical.negative;

  const logged = [];
  const skipped = [];

  for (const finding of violations) {
    // Enrich finding for dedup check
    const enriched = {
      source: finding.source,
      code: finding.code,
      timestamp_utc: new Date().toISOString()
    };

    if (isDuplicate(technicalNegatives, enriched, DEDUP_WINDOW_MS)) {
      skipped.push({ code: finding.code, reason: 'duplicate within 24h' });
      continue;
    }

    const id = parsed.dryRun ? `N-RULE-DRY` : nextNId();

    const entry = {
      id,
      source: finding.source,
      code: finding.code,
      pattern: `${finding.source}: ${finding.code}`,
      result: finding.message || 'Rule violation detected',
      confidence: 0.9,
      avoid: `Fix ${finding.code} violation before marking task complete`,
      timestamp_utc: enriched.timestamp_utc,
      severity: finding.severity || 'MEDIUM',
      ttl_days: 30
    };

    if (!parsed.dryRun) {
      technicalNegatives.push(entry);
    }

    logged.push(entry);
  }

  if (!parsed.dryRun && logged.length > 0) {
    writeJson(MAIS_MEMORY_PATH, memory);
  }

  const result = {
    violations_found: violations.length,
    violations_logged: logged.length,
    skipped: skipped.length,
    dry_run: parsed.dryRun,
    entries: logged.map(e => ({ id: e.id, code: e.code, source: e.source }))
  };

  renderViolationOutput(parsed.output, result, logged, skipped, parsed.dryRun);
  process.exit(0);
}

if (require.main === module) {
  main();
}

module.exports = { main };
