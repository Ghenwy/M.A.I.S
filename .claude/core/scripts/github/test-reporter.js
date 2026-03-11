'use strict';
// @owner mais_back_master
// @module test-reporter
// @domain github
/**
 * MR-04: Structured Test Reporter
 * Pure domain: converts MAIS+ runner output to JUnit XML or JSON.
 * No I/O — caller provides data, receives string output.
 */

// ============================================
// DOMAIN TYPES
// ============================================

/**
 * @typedef {{ name: string, passed: boolean, error?: string, durationMs?: number }} TestCase
 * @typedef {{ suite: string, total: number, passed: number, failed: number, durationMs: number, tests: TestCase[] }} SuiteResult
 * @typedef {{ suites: SuiteResult[], total: number, passed: number, failed: number, durationMs: number, timestamp: string }} ReportData
 */

// ============================================
// PARSERS
// ============================================

/**
 * Parse MAIS+ runner plain-text output into structured data.
 * Matches lines like: [OK] test name  or  [FAIL] test name: error
 * @param {string} text  Raw runner stdout
 * @param {string} [suiteName]
 * @returns {SuiteResult}
 */
function parseRunnerOutput(text, suiteName) {
  const lines = text.split('\n');
  const tests = [];

  for (const line of lines) {
    const okMatch = line.match(/\[(?:OK|PASS)\]\s+(.+)/);
    const failMatch = line.match(/\[FAIL\]\s+(.+?)(?::\s*(.+))?$/);
    if (okMatch) {
      tests.push({ name: okMatch[1].trim(), passed: true });
    } else if (failMatch) {
      tests.push({ name: failMatch[1].trim(), passed: false, error: (failMatch[2] || '').trim() });
    }
  }

  const passed = tests.filter(t => t.passed).length;
  const failed = tests.length - passed;

  return {
    suite: suiteName || 'unknown',
    total: tests.length,
    passed,
    failed,
    durationMs: 0,
    tests
  };
}

/**
 * Build a ReportData from one or more SuiteResult objects.
 * @param {SuiteResult[]} suites
 * @returns {ReportData}
 */
function buildReport(suites) {
  const total = suites.reduce((s, r) => s + r.total, 0);
  const passed = suites.reduce((s, r) => s + r.passed, 0);
  const failed = suites.reduce((s, r) => s + r.failed, 0);
  const durationMs = suites.reduce((s, r) => s + r.durationMs, 0);

  return {
    suites,
    total,
    passed,
    failed,
    durationMs,
    timestamp: new Date().toISOString()
  };
}

// ============================================
// FORMATTERS
// ============================================

/**
 * Escape special XML characters.
 * @param {string} str
 * @returns {string}
 */
function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Convert ReportData to JUnit XML string.
 * Spec: https://www.ibm.com/docs/en/developer-for-zos/14.1?topic=formats-junit-xml-format
 * @param {ReportData} report
 * @returns {string}
 */
function toJUnit(report) {
  const suiteXml = report.suites.map(suite => {
    const casesXml = suite.tests.map(t => {
      const nameAttr = `name="${escapeXml(t.name)}" classname="${escapeXml(suite.suite)}"`;
      const timeAttr = t.durationMs !== undefined ? ` time="${(t.durationMs / 1000).toFixed(3)}"` : '';
      if (t.passed) {
        return `    <testcase ${nameAttr}${timeAttr}/>`;
      }
      return [
        `    <testcase ${nameAttr}${timeAttr}>`,
        `      <failure message="${escapeXml(t.error || 'FAIL')}">${escapeXml(t.error || '')}`,
        `      </failure>`,
        `    </testcase>`
      ].join('\n');
    }).join('\n');

    return [
      `  <testsuite name="${escapeXml(suite.suite)}" tests="${suite.total}" failures="${suite.failed}" time="${(suite.durationMs / 1000).toFixed(3)}">`,
      casesXml,
      `  </testsuite>`
    ].join('\n');
  }).join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<testsuites tests="${report.total}" failures="${report.failed}" time="${(report.durationMs / 1000).toFixed(3)}" timestamp="${escapeXml(report.timestamp)}">`,
    suiteXml,
    '</testsuites>'
  ].join('\n');
}

/**
 * Convert ReportData to compact JSON string.
 * @param {ReportData} report
 * @param {boolean} [pretty]
 * @returns {string}
 */
function toJSON(report, pretty) {
  return JSON.stringify(report, null, pretty ? 2 : undefined);
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  parseRunnerOutput,
  buildReport,
  toJUnit,
  toJSON
};
