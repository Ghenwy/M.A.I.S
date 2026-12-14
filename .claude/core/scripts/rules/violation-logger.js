#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Violation Logger (GC3)
 * Reads framework-health.js output and writes rule/cleancode violations
 * to maisMemory.json as negative lessons (N-XXXXXX) through the shared writer,
 * so the quality gate, duplicate check and pattern cap apply to them too.
 *
 * Usage:
 *   node violation-logger.js [--input <path>] [--dry-run] [--output json|text] [--help]
 */

const path = require('path');
const { parseCliArgs } = require('../shared/arg-parser');
const { readJson, fileExists } = require('../shared/file-utils');
const { writeMaisMemory } = require('../operativa/memory-writers');

const PROJECT_ROOT = process.env.FRAMEWORK_ROOT || path.resolve(__dirname, '../../../../');
const DEFAULT_REPORT_PATH = path.join(
  PROJECT_ROOT,
  '.claude/Framework/reports/hardening/latest/framework_health_report.json'
);

const VIOLATION_SOURCES = ['rules-drift', 'cleancode', 'rules-frontmatter'];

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

/**
 * The lesson a violation teaches: when (source and code) and what to do.
 */
function violationLesson(finding) {
  return {
    trigger: `${finding.source}: ${finding.code}`,
    rule: `Fix ${finding.code} before marking a task complete`,
    details: finding.message || 'Rule violation detected'
  };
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
  // arg-parser keys flags by name: --dry-run is parsed['dry-run']
  const dryRun = parsed['dry-run'] === true;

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

  const logged = [];
  const skipped = [];

  for (const finding of violations) {
    const lesson = violationLesson(finding);
    if (dryRun) {
      logged.push({ id: 'N-DRY', code: finding.code, source: finding.source });
      continue;
    }
    const evidence = { source_file: 'violation-logger', heuristic: finding.source };
    const written = writeMaisMemory(PROJECT_ROOT, 'negative', lesson.details, lesson.trigger, lesson.rule, evidence, 'technical');
    if (written.duplicate) {
      skipped.push({ code: finding.code, reason: `already stored as ${written.pattern_id}` });
    } else if (written.rejected || !written.success) {
      skipped.push({ code: finding.code, reason: written.reason || 'write failed' });
    } else {
      logged.push({ id: written.pattern_id, code: finding.code, source: finding.source });
    }
  }

  const result = {
    violations_found: violations.length,
    violations_logged: logged.length,
    skipped: skipped.length,
    dry_run: dryRun,
    entries: logged.map(e => ({ id: e.id, code: e.code, source: e.source }))
  };

  renderViolationOutput(parsed.output, result, logged, skipped, dryRun);
  process.exit(0);
}

if (require.main === module) {
  main();
}

module.exports = { main };
