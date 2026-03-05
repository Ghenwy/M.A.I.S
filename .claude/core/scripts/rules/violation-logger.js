#!/usr/bin/env node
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
const { readJson, writeJson, fileExists } = require('../shared/file-utils');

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

function main() {
  const argv = process.argv.slice(2);

  if (argv.includes('--help') || argv.includes('-h')) {
    printUsage();
    process.exit(0);
  }

  let inputPath = null;
  let dryRun = false;
  let outputFormat = 'text';

  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--input') inputPath = argv[++i];
    else if (argv[i] === '--dry-run') dryRun = true;
    else if (argv[i] === '--output') outputFormat = argv[++i] || 'text';
  }

  const reportPath = inputPath || DEFAULT_REPORT_PATH;

  if (!fileExists(reportPath)) {
    const msg = `Health report not found: ${reportPath}\nRun: node framework-health.js --check all first`;
    if (outputFormat === 'json') {
      console.log(JSON.stringify({ error: msg, violations_logged: 0 }));
    } else {
      console.error(msg);
    }
    process.exit(1);
  }

  const report = readJson(reportPath, {});
  const allFindings = report.findings || [];

  // Filter to violation sources
  const violations = allFindings.filter(f =>
    VIOLATION_SOURCES.some(src => (f.source || '').includes(src))
  );

  if (violations.length === 0) {
    const msg = 'No rule/cleancode violations found in health report.';
    if (outputFormat === 'json') {
      console.log(JSON.stringify({ violations_found: 0, violations_logged: 0 }));
    } else {
      console.log(msg);
    }
    process.exit(0);
  }

  // Load maisMemory
  const memory = readJson(MAIS_MEMORY_PATH, { behaviors: { positive: [], negative: [] } });
  if (!memory.behaviors) memory.behaviors = { positive: [], negative: [] };
  if (!memory.behaviors.negative) memory.behaviors.negative = [];

  const logged = [];
  const skipped = [];

  for (const finding of violations) {
    // Enrich finding for dedup check
    const enriched = {
      source: finding.source,
      code: finding.code,
      timestamp_utc: new Date().toISOString()
    };

    if (isDuplicate(memory.behaviors.negative, enriched, DEDUP_WINDOW_MS)) {
      skipped.push({ code: finding.code, reason: 'duplicate within 24h' });
      continue;
    }

    const id = dryRun ? `N-RULE-DRY` : nextNId();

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

    if (!dryRun) {
      memory.behaviors.negative.push(entry);
    }

    logged.push(entry);
  }

  if (!dryRun && logged.length > 0) {
    writeJson(MAIS_MEMORY_PATH, memory);
  }

  const result = {
    violations_found: violations.length,
    violations_logged: logged.length,
    skipped: skipped.length,
    dry_run: dryRun,
    entries: logged.map(e => ({ id: e.id, code: e.code, source: e.source }))
  };

  if (outputFormat === 'json') {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`Violation Logger | Found: ${violations.length} | Logged: ${logged.length} | Skipped: ${skipped.length}`);
    for (const e of logged) {
      console.log(`  ${dryRun ? '[DRY]' : '[OK]'} ${e.id}: ${e.code} (${e.source})`);
    }
    for (const s of skipped) {
      console.log(`  [SKIP] ${s.code}: ${s.reason}`);
    }
  }

  process.exit(0);
}

if (require.main === module) {
  main();
}

module.exports = { main };
