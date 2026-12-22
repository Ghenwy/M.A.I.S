#!/usr/bin/env node
/**
 * MAIS+ Framework - Test Report Generator v2.0
 *
 * Genera reportes HTML visuales con suites colapsables y animaciones.
 *
 * @created 2026-02-17
 * @updated 2026-02-17 - v2.0: Collapsible suites with animations
 * @author Montse MAIS+ Agent
 */

const fs = require('fs');
const path = require('path');
const { getFrameworkVersion } = require('../scripts/shared/framework-version');

const FRAMEWORK_VERSION = getFrameworkVersion();

/**
 * Parse individual tests from output
 */
function parseIndividualTests(output) {
  if (!output) return [];

  const tests = [];
  const lines = output.split('\n');

  // Strip ANSI escape codes
  const stripANSI = (str) => str.replace(/\x1b\[[0-9;]*m/g, '');

  for (const line of lines) {
    // Match [PASS], [FAIL], [WARN], [SKIP] patterns
    const match = line.match(/\[(PASS|FAIL|WARN|SKIP)\]\s*(.+)/i);
    if (match) {
      tests.push({
        status: match[1].toUpperCase(),
        message: stripANSI(match[2].trim())
      });
    }
  }

  return tests;
}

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

  // Generate suite cards with individual tests
  const suiteCards = Object.entries(results.suites).map(([key, suite]) => {
    const individualTests = parseIndividualTests(suite.output);
    const hasTests = individualTests.length > 0;

    return `
    <div class="suite-card ${suite.status}" data-suite="${key}">
      <div class="suite-header" onclick="toggleSuite('${key}')">
        <div class="suite-info">
          <div class="suite-title">
            <span class="expand-icon">
              <svg width="12" height="12" viewBox="0 0 12 12">
                <path d="M4 2L8 6L4 10" stroke="currentColor" stroke-width="2" fill="none"/>
              </svg>
            </span>
            <span class="suite-name">${suite.name}</span>
            <span class="critical-badge ${suite.critical ? 'yes' : 'no'}">${suite.critical ? 'CRITICAL' : 'optional'}</span>
          </div>
          <div class="suite-path">${suite.path}</div>
        </div>
        <div class="suite-meta">
          <span class="status-badge ${suite.status}">
            ${suite.status === 'pass' ? 'PASS' : (suite.status === 'skip' ? 'SKIP' : 'FAIL')}
          </span>
          <div class="test-stats">
            <span class="stat-pass"><span class="stat-icon">&#10003;</span> ${suite.passedTests || 0}</span>
            ${suite.failedTests > 0 ? `<span class="stat-fail"><span class="stat-icon">&#10007;</span> ${suite.failedTests}</span>` : ''}
            ${suite.warnings > 0 ? `<span class="stat-warn"><span class="stat-icon">&#9888;</span> ${suite.warnings}</span>` : ''}
          </div>
          <span class="duration">${suite.duration ? suite.duration + 'ms' : '-'}</span>
        </div>
      </div>
      <div class="suite-content" id="content-${key}">
        <div class="tests-container">
          ${hasTests ? `
            <div class="tests-list">
              ${individualTests.map(t => `
                <div class="test-item ${t.status.toLowerCase()}">
                  <span class="test-status">${t.status}</span>
                  <span class="test-message">${escapeHtml(t.message)}</span>
                </div>
              `).join('')}
            </div>
          ` : `
            <div class="no-tests">
              <span>No individual test details available</span>
            </div>
          `}
        </div>
      </div>
    </div>`;
  }).join('');

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MAIS+ Framework - Test Report v2.0</title>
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
      --shadow-sm: 0 1px 2px rgba(0,0,0,0.05);
      --shadow-md: 0 4px 6px rgba(0,0,0,0.1);
      --shadow-lg: 0 10px 25px rgba(0,0,0,0.15);
      --shadow-xl: 0 20px 40px rgba(0,0,0,0.2);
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
      background: rgba(255,255,255,0.98);
      border-radius: 20px;
      padding: 35px;
      margin-bottom: 25px;
      box-shadow: var(--shadow-xl);
      animation: slideDown 0.5s ease-out;
    }

    @keyframes slideDown {
      from { opacity: 0; transform: translateY(-20px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .header-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }

    .logo {
      font-size: 32px;
      font-weight: 700;
      color: var(--mais-navy);
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .logo span {
      color: var(--mais-blue);
    }

    .logo-icon {
      width: 40px;
      height: 40px;
      background: linear-gradient(135deg, var(--mais-blue), var(--mais-purple));
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: bold;
      font-size: 18px;
    }

    .timestamp {
      text-align: right;
      color: var(--mais-gray);
      font-size: 14px;
    }

    .header-title {
      font-size: 36px;
      font-weight: 700;
      color: var(--mais-dark);
      margin-bottom: 10px;
    }

    .header-subtitle {
      color: var(--mais-gray);
      font-size: 16px;
    }

    /* Status Banner */
    .status-banner {
      padding: 18px 30px;
      border-radius: 14px;
      font-size: 18px;
      font-weight: 600;
      text-align: center;
      margin-top: 25px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      animation: pulse 2s ease-in-out infinite;
    }

    @keyframes pulse {
      0%, 100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.4); }
      50% { box-shadow: 0 0 0 10px rgba(16, 185, 129, 0); }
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

    .status-banner .icon {
      font-size: 24px;
    }

    /* Metrics Grid */
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 18px;
      margin-bottom: 25px;
    }

    .metric-card {
      background: rgba(255,255,255,0.98);
      border-radius: 16px;
      padding: 25px;
      text-align: center;
      box-shadow: var(--shadow-md);
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      animation: fadeInUp 0.5s ease-out;
      animation-fill-mode: both;
    }

    .metric-card:nth-child(1) { animation-delay: 0.1s; }
    .metric-card:nth-child(2) { animation-delay: 0.15s; }
    .metric-card:nth-child(3) { animation-delay: 0.2s; }
    .metric-card:nth-child(4) { animation-delay: 0.25s; }
    .metric-card:nth-child(5) { animation-delay: 0.3s; }
    .metric-card:nth-child(6) { animation-delay: 0.35s; }

    @keyframes fadeInUp {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .metric-card:hover {
      transform: translateY(-5px) scale(1.02);
      box-shadow: var(--shadow-lg);
    }

    .metric-value {
      font-size: 42px;
      font-weight: 700;
      margin-bottom: 8px;
      line-height: 1;
    }

    .metric-value.green { color: var(--mais-green); }
    .metric-value.red { color: var(--mais-red); }
    .metric-value.blue { color: var(--mais-blue); }
    .metric-value.yellow { color: var(--mais-yellow); }
    .metric-value.purple { color: var(--mais-purple); }

    .metric-label {
      color: var(--mais-gray);
      font-size: 13px;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      font-weight: 600;
    }

    .metric-sublabel {
      color: var(--mais-gray);
      font-size: 12px;
      margin-top: 6px;
      opacity: 0.8;
    }

    /* Progress Bar */
    .progress-container {
      background: rgba(255,255,255,0.98);
      border-radius: 16px;
      padding: 25px;
      margin-bottom: 25px;
      box-shadow: var(--shadow-md);
      animation: fadeInUp 0.5s ease-out 0.4s;
      animation-fill-mode: both;
    }

    .progress-title {
      font-weight: 600;
      margin-bottom: 18px;
      color: var(--mais-dark);
      font-size: 16px;
    }

    .progress-bar {
      height: 36px;
      background: #E5E7EB;
      border-radius: 18px;
      overflow: hidden;
      display: flex;
    }

    .progress-segment {
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 13px;
      font-weight: 700;
      color: white;
      transition: width 1s cubic-bezier(0.4, 0, 0.2, 1);
    }

    .progress-passed { background: linear-gradient(90deg, var(--mais-green), #059669); }
    .progress-failed { background: linear-gradient(90deg, var(--mais-red), #DC2626); }
    .progress-skipped { background: linear-gradient(90deg, var(--mais-yellow), #D97706); }

    .progress-legend {
      display: flex;
      justify-content: center;
      gap: 40px;
      margin-top: 18px;
    }

    .legend-item {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 14px;
      color: var(--mais-gray);
    }

    .legend-dot {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      box-shadow: var(--shadow-sm);
    }

    /* Suites Section */
    .suites-section {
      background: rgba(255,255,255,0.98);
      border-radius: 20px;
      padding: 30px;
      box-shadow: var(--shadow-lg);
      animation: fadeInUp 0.5s ease-out 0.5s;
      animation-fill-mode: both;
    }

    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 25px;
    }

    .section-title {
      font-size: 22px;
      font-weight: 700;
      color: var(--mais-dark);
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .section-title .badge {
      font-size: 13px;
      padding: 6px 14px;
      border-radius: 20px;
      background: linear-gradient(135deg, var(--mais-blue), var(--mais-purple));
      color: white;
      font-weight: 600;
    }

    .expand-all-btn {
      padding: 10px 20px;
      border: none;
      border-radius: 10px;
      background: var(--mais-light);
      color: var(--mais-gray);
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s ease;
    }

    .expand-all-btn:hover {
      background: var(--mais-blue);
      color: white;
    }

    /* Suite Cards */
    .suite-card {
      background: white;
      border-radius: 14px;
      margin-bottom: 14px;
      box-shadow: var(--shadow-sm);
      overflow: hidden;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      border-left: 4px solid transparent;
    }

    .suite-card.pass { border-left-color: var(--mais-green); }
    .suite-card.fail { border-left-color: var(--mais-red); }
    .suite-card.skip { border-left-color: var(--mais-yellow); }

    .suite-card:hover {
      box-shadow: var(--shadow-md);
      transform: translateX(4px);
    }

    .suite-card.expanded {
      box-shadow: var(--shadow-lg);
    }

    .suite-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 18px 22px;
      cursor: pointer;
      transition: background 0.2s ease;
      user-select: none;
    }

    .suite-header:hover {
      background: #F9FAFB;
    }

    .suite-info {
      flex: 1;
    }

    .suite-title {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 4px;
    }

    .expand-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      border-radius: 6px;
      background: var(--mais-light);
      color: var(--mais-gray);
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    }

    .suite-card.expanded .expand-icon {
      transform: rotate(90deg);
      background: var(--mais-blue);
      color: white;
    }

    .suite-name {
      font-weight: 600;
      font-size: 15px;
      color: var(--mais-dark);
    }

    .critical-badge {
      padding: 4px 10px;
      border-radius: 6px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .critical-badge.yes {
      background: #FEE2E2;
      color: #DC2626;
    }
    .critical-badge.no {
      background: #E5E7EB;
      color: #6B7280;
    }

    .suite-path {
      font-size: 12px;
      color: var(--mais-gray);
      font-family: 'Consolas', 'Monaco', monospace;
      margin-left: 36px;
    }

    .suite-meta {
      display: flex;
      align-items: center;
      gap: 20px;
    }

    .status-badge {
      padding: 6px 14px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .status-badge.pass {
      background: linear-gradient(135deg, #D1FAE5, #A7F3D0);
      color: #059669;
    }
    .status-badge.fail {
      background: linear-gradient(135deg, #FEE2E2, #FECACA);
      color: #DC2626;
    }
    .status-badge.skip {
      background: linear-gradient(135deg, #FEF3C7, #FDE68A);
      color: #D97706;
    }

    .test-stats {
      display: flex;
      gap: 12px;
      font-size: 13px;
      font-weight: 600;
    }

    .stat-pass { color: var(--mais-green); }
    .stat-fail { color: var(--mais-red); }
    .stat-warn { color: var(--mais-yellow); }

    .stat-icon {
      font-size: 11px;
    }

    .duration {
      font-family: 'Consolas', 'Monaco', monospace;
      color: var(--mais-gray);
      font-size: 13px;
      min-width: 60px;
      text-align: right;
    }

    /* Suite Content (Collapsible) */
    .suite-content {
      max-height: 0;
      overflow: hidden;
      transition: max-height 0.4s cubic-bezier(0.4, 0, 0.2, 1),
                  padding 0.3s ease,
                  opacity 0.3s ease;
      opacity: 0;
      background: #FAFBFC;
    }

    .suite-card.expanded .suite-content {
      max-height: 2000px;
      opacity: 1;
    }

    .tests-container {
      padding: 0 22px 20px 22px;
    }

    .suite-card.expanded .tests-container {
      animation: slideDown 0.3s ease-out;
    }

    .tests-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .test-item {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 12px 16px;
      border-radius: 10px;
      font-size: 13px;
      transition: all 0.2s ease;
      animation: fadeInLeft 0.3s ease-out;
      animation-fill-mode: both;
    }

    .test-item:nth-child(odd) { background: white; }
    .test-item:nth-child(even) { background: #F9FAFB; }

    .test-item:hover {
      transform: translateX(4px);
    }

    @keyframes fadeInLeft {
      from { opacity: 0; transform: translateX(-10px); }
      to { opacity: 1; transform: translateX(0); }
    }

    .test-item.pass { border-left: 3px solid var(--mais-green); }
    .test-item.fail { border-left: 3px solid var(--mais-red); }
    .test-item.warn { border-left: 3px solid var(--mais-yellow); }
    .test-item.skip { border-left: 3px solid var(--mais-gray); }

    .test-status {
      font-weight: 700;
      font-size: 10px;
      padding: 3px 8px;
      border-radius: 4px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      flex-shrink: 0;
    }

    .test-item.pass .test-status {
      background: #D1FAE5;
      color: #059669;
    }
    .test-item.fail .test-status {
      background: #FEE2E2;
      color: #DC2626;
    }
    .test-item.warn .test-status {
      background: #FEF3C7;
      color: #D97706;
    }
    .test-item.skip .test-status {
      background: #E5E7EB;
      color: #6B7280;
    }

    .test-message {
      color: var(--mais-dark);
      line-height: 1.5;
      word-break: break-word;
    }

    .no-tests {
      padding: 30px;
      text-align: center;
      color: var(--mais-gray);
      font-style: italic;
    }

    /* Footer */
    .footer {
      text-align: center;
      padding: 40px 20px;
      color: rgba(255,255,255,0.6);
      font-size: 14px;
    }

    .footer a {
      color: var(--mais-blue);
      text-decoration: none;
      transition: color 0.2s;
    }

    .footer a:hover {
      color: white;
    }

    /* Responsive */
    @media (max-width: 900px) {
      .suite-header {
        flex-direction: column;
        align-items: flex-start;
        gap: 15px;
      }

      .suite-meta {
        width: 100%;
        justify-content: space-between;
      }

      .metrics-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }

    @media (max-width: 600px) {
      .metrics-grid {
        grid-template-columns: 1fr;
      }

      .progress-legend {
        flex-direction: column;
        gap: 10px;
      }

      .test-stats {
        flex-wrap: wrap;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- Header -->
    <div class="header">
      <div class="header-top">
        <div class="logo">
          <div class="logo-icon">M+</div>
          <div>MAIS<span>+</span> Framework</div>
        </div>
        <div class="timestamp">
          <div>${date}</div>
          <div>${time} UTC</div>
        </div>
      </div>
      <div class="header-title">Test Execution Report</div>
      <div class="header-subtitle">Comprehensive test suite results for MAIS+ Framework v${FRAMEWORK_VERSION}</div>

      <div class="status-banner ${results.failed === 0 ? 'success' : (results.passed > results.failed ? 'partial' : 'failure')}">
        <span class="icon">${results.failed === 0 ? '&#10003;' : '&#10007;'}</span>
        <span>${results.failed === 0 ? 'ALL TESTS PASSED' : `${results.failed} SUITE(S) FAILED`}</span>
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

    <!-- Suites Section -->
    <div class="suites-section">
      <div class="section-header">
        <div class="section-title">
          Test Suites Detail
          <span class="badge">${results.total} suites</span>
        </div>
        <button class="expand-all-btn" onclick="toggleAll()">
          Expand All
        </button>
      </div>

      <div class="suites-list">
        ${suiteCards}
      </div>
    </div>

    <!-- Footer -->
    <div class="footer">
      <p>Generated by <a href="#">MAIS+ Test Runner</a> v2.0</p>
      <p>Framework v${FRAMEWORK_VERSION} | ${date}</p>
    </div>
  </div>

  <script>
    // Toggle individual suite
    function toggleSuite(key) {
      const card = document.querySelector('[data-suite="' + key + '"]');
      if (card) {
        card.classList.toggle('expanded');
      }
    }

    // Toggle all suites
    let allExpanded = false;
    function toggleAll() {
      const cards = document.querySelectorAll('.suite-card');
      const btn = document.querySelector('.expand-all-btn');

      allExpanded = !allExpanded;

      cards.forEach((card, index) => {
        setTimeout(() => {
          if (allExpanded) {
            card.classList.add('expanded');
          } else {
            card.classList.remove('expanded');
          }
        }, index * 50); // Stagger animation
      });

      btn.textContent = allExpanded ? 'Collapse All' : 'Expand All';
    }

    // Add stagger animation delay to test items
    document.addEventListener('DOMContentLoaded', function() {
      document.querySelectorAll('.suite-card').forEach((card, index) => {
        card.style.animationDelay = (index * 0.05) + 's';
      });
    });

    // Keyboard navigation
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') {
        document.querySelectorAll('.suite-card.expanded').forEach(card => {
          card.classList.remove('expanded');
        });
        allExpanded = false;
        document.querySelector('.expand-all-btn').textContent = 'Expand All';
      }
    });
  </script>
</body>
</html>`;

  fs.writeFileSync(outputPath, html);
  return outputPath;
}

/**
 * Escape HTML entities
 */
function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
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

  // node:test summary ("ℹ pass 16" with the spec reporter, "# pass 16" with TAP)
  const nodePassMatch = output.match(/^(?:ℹ|#) pass (\d+)$/m);
  const nodeFailMatch = output.match(/^(?:ℹ|#) fail (\d+)$/m);
  if (nodePassMatch && nodeFailMatch) {
    result.passedTests = parseInt(nodePassMatch[1], 10);
    result.failedTests = parseInt(nodeFailMatch[1], 10);
    result.testCount = result.passedTests + result.failedTests;
    return result;
  }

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

module.exports = { generateHTMLReport, parseTestOutput, parseIndividualTests };
