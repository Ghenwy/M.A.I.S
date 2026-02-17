#!/usr/bin/env node
/**
 * MAIS+ Framework - Test Report Generator
 *
 * Genera reportes HTML visuales a partir de resultados de tests.
 *
 * @created 2026-02-17
 * @author Montse MAIS+ Agent
 */

const fs = require('fs');
const path = require('path');

/**
 * Generate HTML report from test results
 */
function generateHTMLReport(results, outputPath) {
  const timestamp = new Date().toISOString();
  const date = timestamp.split('T')[0];
  const time = timestamp.split('T')[1].split('.')[0];

  const totalTests = Object.values(results.suites).reduce((sum, s) => sum + (s.testCount || 0), 0);
  const totalPassed = Object.values(results.suites).reduce((sum, s) => sum + (s.passedTests || 0), 0);
  const totalFailed = Object.values(results.suites).reduce((sum, s) => sum + (s.failedTests || 0), 0);
  const totalWarnings = Object.values(results.suites).reduce((sum, s) => sum + (s.warnings || 0), 0);

  const passRate = totalTests > 0 ? Math.round((totalPassed / totalTests) * 100) : 0;
  const suitePassRate = results.total > 0 ? Math.round((results.passed / results.total) * 100) : 0;

  // Calculate coverage metrics
  const criticalSuites = Object.values(results.suites).filter(s => s.critical);
  const criticalPassed = criticalSuites.filter(s => s.status === 'pass').length;
  const criticalRate = criticalSuites.length > 0 ? Math.round((criticalPassed / criticalSuites.length) * 100) : 0;

  // Duration
  const totalDuration = Object.values(results.suites).reduce((sum, s) => sum + (s.duration || 0), 0);

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MAIS+ Framework - Test Report</title>
  <style>
    :root {
      --mais-navy: #0B0B45;
      --mais-blue: #1E90FF;
      --mais-green: #10B981;
      --mais-red: #EF4444;
      --mais-yellow: #F59E0B;
      --mais-purple: #8B5CF6;
      --mais-gray: #6B7280;
      --mais-light: #F3F4F6;
      --mais-dark: #1F2937;
    }

    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      background: linear-gradient(135deg, var(--mais-navy) 0%, #1a1a4e 100%);
      min-height: 100vh;
      color: var(--mais-dark);
    }

    .container {
      max-width: 1400px;
      margin: 0 auto;
      padding: 20px;
    }

    /* Header */
    .header {
      background: rgba(255,255,255,0.95);
      border-radius: 16px;
      padding: 30px;
      margin-bottom: 20px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.2);
    }

    .header-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }

    .logo {
      font-size: 28px;
      font-weight: 700;
      color: var(--mais-navy);
    }

    .logo span {
      color: var(--mais-blue);
    }

    .timestamp {
      text-align: right;
      color: var(--mais-gray);
      font-size: 14px;
    }

    .header-title {
      font-size: 32px;
      font-weight: 600;
      color: var(--mais-dark);
      margin-bottom: 10px;
    }

    .header-subtitle {
      color: var(--mais-gray);
      font-size: 16px;
    }

    /* Status Banner */
    .status-banner {
      padding: 15px 25px;
      border-radius: 12px;
      font-size: 18px;
      font-weight: 600;
      text-align: center;
      margin-top: 20px;
    }

    .status-banner.success {
      background: linear-gradient(135deg, var(--mais-green), #059669);
      color: white;
    }

    .status-banner.failure {
      background: linear-gradient(135deg, var(--mais-red), #DC2626);
      color: white;
    }

    .status-banner.partial {
      background: linear-gradient(135deg, var(--mais-yellow), #D97706);
      color: white;
    }

    /* Metrics Grid */
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 15px;
      margin-bottom: 20px;
    }

    .metric-card {
      background: rgba(255,255,255,0.95);
      border-radius: 12px;
      padding: 20px;
      text-align: center;
      box-shadow: 0 4px 15px rgba(0,0,0,0.1);
      transition: transform 0.2s;
    }

    .metric-card:hover {
      transform: translateY(-3px);
    }

    .metric-value {
      font-size: 36px;
      font-weight: 700;
      margin-bottom: 5px;
    }

    .metric-value.green { color: var(--mais-green); }
    .metric-value.red { color: var(--mais-red); }
    .metric-value.blue { color: var(--mais-blue); }
    .metric-value.yellow { color: var(--mais-yellow); }
    .metric-value.purple { color: var(--mais-purple); }

    .metric-label {
      color: var(--mais-gray);
      font-size: 14px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }

    .metric-sublabel {
      color: var(--mais-gray);
      font-size: 12px;
      margin-top: 5px;
    }

    /* Progress Bar */
    .progress-container {
      background: rgba(255,255,255,0.95);
      border-radius: 12px;
      padding: 20px;
      margin-bottom: 20px;
      box-shadow: 0 4px 15px rgba(0,0,0,0.1);
    }

    .progress-title {
      font-weight: 600;
      margin-bottom: 15px;
      color: var(--mais-dark);
    }

    .progress-bar {
      height: 30px;
      background: #E5E7EB;
      border-radius: 15px;
      overflow: hidden;
      display: flex;
    }

    .progress-segment {
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      font-weight: 600;
      color: white;
      transition: width 0.5s ease;
    }

    .progress-passed { background: var(--mais-green); }
    .progress-failed { background: var(--mais-red); }
    .progress-skipped { background: var(--mais-yellow); }

    .progress-legend {
      display: flex;
      justify-content: center;
      gap: 30px;
      margin-top: 15px;
    }

    .legend-item {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      color: var(--mais-gray);
    }

    .legend-dot {
      width: 12px;
      height: 12px;
      border-radius: 50%;
    }

    /* Suites Table */
    .suites-section {
      background: rgba(255,255,255,0.95);
      border-radius: 16px;
      padding: 25px;
      box-shadow: 0 4px 15px rgba(0,0,0,0.1);
    }

    .section-title {
      font-size: 20px;
      font-weight: 600;
      margin-bottom: 20px;
      color: var(--mais-dark);
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .section-title .badge {
      font-size: 12px;
      padding: 4px 10px;
      border-radius: 20px;
      background: var(--mais-blue);
      color: white;
    }

    .suites-table {
      width: 100%;
      border-collapse: collapse;
    }

    .suites-table th {
      text-align: left;
      padding: 12px 15px;
      background: var(--mais-light);
      color: var(--mais-gray);
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 1px;
      border-bottom: 2px solid #E5E7EB;
    }

    .suites-table td {
      padding: 15px;
      border-bottom: 1px solid #E5E7EB;
    }

    .suites-table tr:hover {
      background: #F9FAFB;
    }

    .suite-name {
      font-weight: 600;
      color: var(--mais-dark);
    }

    .suite-path {
      font-size: 12px;
      color: var(--mais-gray);
      font-family: monospace;
    }

    .status-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 5px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
    }

    .status-badge.pass { background: #D1FAE5; color: #059669; }
    .status-badge.fail { background: #FEE2E2; color: #DC2626; }
    .status-badge.skip { background: #FEF3C7; color: #D97706; }

    .critical-badge {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
    }

    .critical-badge.yes { background: #FEE2E2; color: #DC2626; }
    .critical-badge.no { background: #E5E7EB; color: #6B7280; }

    .test-counts {
      display: flex;
      gap: 15px;
      font-size: 13px;
    }

    .count-pass { color: var(--mais-green); }
    .count-fail { color: var(--mais-red); }
    .count-warn { color: var(--mais-yellow); }

    .duration {
      font-family: monospace;
      color: var(--mais-gray);
    }

    /* Footer */
    .footer {
      text-align: center;
      padding: 30px;
      color: rgba(255,255,255,0.6);
      font-size: 14px;
    }

    .footer a {
      color: var(--mais-blue);
      text-decoration: none;
    }

    /* Responsive */
    @media (max-width: 768px) {
      .metrics-grid {
        grid-template-columns: repeat(2, 1fr);
      }

      .suites-table {
        font-size: 14px;
      }

      .suites-table th:nth-child(4),
      .suites-table td:nth-child(4) {
        display: none;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- Header -->
    <div class="header">
      <div class="header-top">
        <div class="logo">MAIS<span>+</span> Framework</div>
        <div class="timestamp">
          <div>${date}</div>
          <div>${time} UTC</div>
        </div>
      </div>
      <div class="header-title">Test Execution Report</div>
      <div class="header-subtitle">Comprehensive test suite results for MAIS+ Framework v9.9.1</div>

      <div class="status-banner ${results.failed === 0 ? 'success' : (results.passed > results.failed ? 'partial' : 'failure')}">
        ${results.failed === 0 ? 'ALL TESTS PASSED' : `${results.failed} SUITE(S) FAILED`}
      </div>
    </div>

    <!-- Metrics Grid -->
    <div class="metrics-grid">
      <div class="metric-card">
        <div class="metric-value blue">${results.total}</div>
        <div class="metric-label">Test Suites</div>
        <div class="metric-sublabel">${criticalSuites.length} critical</div>
      </div>

      <div class="metric-card">
        <div class="metric-value green">${results.passed}</div>
        <div class="metric-label">Passed</div>
        <div class="metric-sublabel">${suitePassRate}% pass rate</div>
      </div>

      <div class="metric-card">
        <div class="metric-value red">${results.failed}</div>
        <div class="metric-label">Failed</div>
        <div class="metric-sublabel">${results.total > 0 ? Math.round((results.failed / results.total) * 100) : 0}% fail rate</div>
      </div>

      <div class="metric-card">
        <div class="metric-value yellow">${results.skipped}</div>
        <div class="metric-label">Skipped</div>
        <div class="metric-sublabel">Not executed</div>
      </div>

      <div class="metric-card">
        <div class="metric-value purple">${totalTests}</div>
        <div class="metric-label">Total Tests</div>
        <div class="metric-sublabel">${totalPassed} passed</div>
      </div>

      <div class="metric-card">
        <div class="metric-value ${passRate >= 80 ? 'green' : (passRate >= 50 ? 'yellow' : 'red')}">${passRate}%</div>
        <div class="metric-label">Pass Rate</div>
        <div class="metric-sublabel">${totalFailed} failed</div>
      </div>
    </div>

    <!-- Progress Bar -->
    <div class="progress-container">
      <div class="progress-title">Suite Distribution</div>
      <div class="progress-bar">
        <div class="progress-segment progress-passed" style="width: ${suitePassRate}%">${results.passed}</div>
        ${results.failed > 0 ? `<div class="progress-segment progress-failed" style="width: ${results.total > 0 ? Math.round((results.failed / results.total) * 100) : 0}%">${results.failed}</div>` : ''}
        ${results.skipped > 0 ? `<div class="progress-segment progress-skipped" style="width: ${results.total > 0 ? Math.round((results.skipped / results.total) * 100) : 0}%">${results.skipped}</div>` : ''}
      </div>
      <div class="progress-legend">
        <div class="legend-item"><div class="legend-dot" style="background: var(--mais-green)"></div> Passed (${results.passed})</div>
        <div class="legend-item"><div class="legend-dot" style="background: var(--mais-red)"></div> Failed (${results.failed})</div>
        <div class="legend-item"><div class="legend-dot" style="background: var(--mais-yellow)"></div> Skipped (${results.skipped})</div>
      </div>
    </div>

    <!-- Suites Table -->
    <div class="suites-section">
      <div class="section-title">
        Test Suites Detail
        <span class="badge">${results.total} suites</span>
      </div>
      <table class="suites-table">
        <thead>
          <tr>
            <th>Suite</th>
            <th>Status</th>
            <th>Tests</th>
            <th>Duration</th>
            <th>Critical</th>
          </tr>
        </thead>
        <tbody>
          ${Object.entries(results.suites).map(([key, suite]) => `
          <tr>
            <td>
              <div class="suite-name">${suite.name}</div>
              <div class="suite-path">${suite.path}</div>
            </td>
            <td>
              <span class="status-badge ${suite.status}">
                ${suite.status === 'pass' ? 'PASS' : (suite.status === 'skip' ? 'SKIP' : 'FAIL')}
              </span>
            </td>
            <td>
              <div class="test-counts">
                <span class="count-pass">${suite.passedTests || '-'} passed</span>
                ${suite.failedTests > 0 ? `<span class="count-fail">${suite.failedTests} failed</span>` : ''}
                ${suite.warnings > 0 ? `<span class="count-warn">${suite.warnings} warn</span>` : ''}
              </div>
            </td>
            <td>
              <span class="duration">${suite.duration ? suite.duration + 'ms' : '-'}</span>
            </td>
            <td>
              <span class="critical-badge ${suite.critical ? 'yes' : 'no'}">${suite.critical ? 'YES' : 'no'}</span>
            </td>
          </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    <!-- Footer -->
    <div class="footer">
      <p>Generated by <a href="#">MAIS+ Test Runner</a> v2.1</p>
      <p>Framework v9.9.1 | ${date}</p>
    </div>
  </div>
</body>
</html>`;

  fs.writeFileSync(outputPath, html);
  return outputPath;
}

/**
 * Parse test output to extract counts
 */
function parseTestOutput(output) {
  const result = {
    passedTests: 0,
    failedTests: 0,
    warnings: 0,
    testCount: 0
  };

  if (!output) return result;

  // Look for patterns like "Passed: 54" or "[PASS]" counts
  const passMatch = output.match(/Passed:\s*(\d+)/i);
  const failMatch = output.match(/Failed:\s*(\d+)/i);
  const warnMatch = output.match(/Warnings?:\s*(\d+)/i);

  if (passMatch) result.passedTests = parseInt(passMatch[1]);
  if (failMatch) result.failedTests = parseInt(failMatch[1]);
  if (warnMatch) result.warnings = parseInt(warnMatch[1]);

  // Count [PASS] and [FAIL] in output
  const passCount = (output.match(/\[PASS\]/gi) || []).length;
  const failCount = (output.match(/\[FAIL\]/gi) || []).length;
  const warnCount = (output.match(/\[WARN\]/gi) || []).length;

  if (result.passedTests === 0 && passCount > 0) result.passedTests = passCount;
  if (result.failedTests === 0 && failCount > 0) result.failedTests = failCount;
  if (result.warnings === 0 && warnCount > 0) result.warnings = warnCount;

  result.testCount = result.passedTests + result.failedTests;

  return result;
}

module.exports = { generateHTMLReport, parseTestOutput };
