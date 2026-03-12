#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * Rules Panel Rendering - Extracted from tui-dashboard.js
 *
 * Renders rules compliance metrics for the dashboard.
 */

const fs = require('fs');
const path = require('path');
const { readVersionedJsonFile } = require('../../shared/versioned-persistence');
const { normalizeMaisMemory } = require('../../shared/memory-normalizers');

/**
 * Load rules compliance data from health report + maisMemory
 */
function loadRulesData(claudeDir) {
  const reportPath = path.join(
    claudeDir,
    'Framework/reports/hardening/latest/framework_health_report.json'
  );
  const memoryPath = path.join(claudeDir, 'Memory/maisMemory.json');

  const result = { reportFound: false, report: null, violations: [], reportPath };

  try {
    if (fs.existsSync(reportPath)) {
      result.report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
      result.reportFound = true;
    }
  } catch (e) { /* ignore */ }

  try {
    if (fs.existsSync(memoryPath)) {
      const memory = normalizeMaisMemory(readVersionedJsonFile(memoryPath, null));
      const sections = memory.behaviors && memory.behaviors.sections ? memory.behaviors.sections : {};
      const negatives = Object.values(sections).flatMap((section) =>
        Array.isArray(section.negative) ? section.negative : []
      );
      result.violations = negatives
        .filter(e => e.id && e.id.startsWith('N-RULE-'))
        .slice(-5)
        .reverse();
    }
  } catch (e) { /* ignore */ }

  return result;
}

/**
 * Render rules compliance panel (5 metrics)
 */
function renderRulesPanel(rulesData, color, hr, pad) {
  const lines = [
    '',
    hr(60),
    color('Rules Compliance Panel', 'bold'),
    hr(60)
  ];

  if (!rulesData || !rulesData.reportFound) {
    lines.push('');
    lines.push('  ' + color('[NO DATA]', 'yellow') + ' Health report not found.');
    lines.push('  Run: node .claude/core/scripts/hardening/framework-health.js --check all');
    lines.push('');
    return lines.join('\n');
  }

  const report = rulesData.report;
  const findings = report.findings || [];
  const rulesResult = report.results?.rules || null;

  // Metric 1: Enforcement Rate
  const totalRuleFiles = rulesResult?.summary?.total || 16;
  const checksRan = (report.checks_ran || []).includes('rules');
  const automatedRuleFiles = rulesResult?.evidence?.files_scanned || rulesResult?.summary?.total || 0;
  const enforcementColor = checksRan
    ? (automatedRuleFiles >= totalRuleFiles ? 'green' : automatedRuleFiles >= Math.ceil(totalRuleFiles / 2) ? 'yellow' : 'red')
    : 'dim';
  const enforcementText = checksRan
    ? `${automatedRuleFiles}/${totalRuleFiles} automated (${Math.round((automatedRuleFiles / totalRuleFiles) * 100)}%)`
    : 'Run --check rules for data';

  // Metric 2: Drift Warnings
  const driftFindings = findings.filter(f => (f.source || '').includes('rules-drift'));
  const driftCount = driftFindings.length;
  const driftColor = driftCount === 0 ? 'green' : driftCount <= 3 ? 'yellow' : 'red';

  // Metric 3: Recent Violations (from maisMemory N-RULE-*)
  const violations = rulesData.violations || [];

  // Metric 4: File Health (LOC violations)
  const locFindings = findings.filter(f =>
    (f.code || '').includes('LOC') || (f.source || '').includes('file-limits')
  );
  const fileHealthOk = locFindings.length === 0;

  // Metric 5: Last Health Run
  const runTimestamp = report.metadata?.generated_at || report.generated_at || report.timestamp || null;
  const runStatus = report.gate?.status || report.status || 'UNKNOWN';
  const runDisplay = runTimestamp
    ? new Date(runTimestamp).toISOString().replace('T', ' ').substring(0, 16) + ' | ' + runStatus
    : 'Never';
  const runColor = runStatus === 'PASS' ? 'green' : runStatus === 'WARN' ? 'yellow' : 'red';

  lines.push('');
  lines.push(`  Enforcement Rate:  ${color(enforcementText, enforcementColor)}`);
  lines.push(`  Drift Warnings:    ${color(driftCount + ' rule(s) with copy drift', driftColor)}`);

  if (violations.length > 0) {
    lines.push(`  Recent Violations:`);
    for (const v of violations) {
      lines.push(`    ${color('[' + v.id + ']', 'red')} ${v.code || v.pattern || ''}`);
    }
  } else {
    lines.push(`  Recent Violations: ${color('None', 'green')}`);
  }

  lines.push(`  File Health:       ${color('All files within LOC limits: ' + (fileHealthOk ? 'YES' : 'NO'), fileHealthOk ? 'green' : 'red')}`);
  lines.push(`  Last Health Run:   ${color(runDisplay, runColor)}`);
  lines.push('');

  return lines.join('\n');
}

module.exports = {
  loadRulesData,
  renderRulesPanel
};
