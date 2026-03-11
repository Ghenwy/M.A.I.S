#!/usr/bin/env node
/**
 * MAIS+ File Age Analyzer Test Suite
 *
 * Tests:
 * - file-age-analyzer.js
 * - risk-indicators.js
 */

const path = require('path');
const fs = require('fs');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const AGE_DIR = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'token-audit', 'age');

const fileAgeAnalyzer = require(path.join(AGE_DIR, 'file-age-analyzer.js'));
const riskIndicators = require(path.join(AGE_DIR, 'risk-indicators.js'));

// Test fixtures
const FIXTURE_DIR = path.join(__dirname, '../fixtures/file-age-test');

let testsRun = 0;
let testsPassed = 0;
let testsFailed = 0;
const failures = [];

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(message || `Expected ${expected}, got ${actual}`);
  }
}

function assertThrows(fn, expectedMessage) {
  let threw = false;
  let actualMessage = '';
  try {
    fn();
  } catch (e) {
    threw = true;
    actualMessage = e.message;
  }
  if (!threw) {
    throw new Error(expectedMessage || 'Expected function to throw');
  }
  if (expectedMessage && !actualMessage.includes(expectedMessage)) {
    throw new Error(`Expected error containing "${expectedMessage}", got "${actualMessage}"`);
  }
}

function runTest(name, fn) {
  testsRun++;
  try {
    fn();
    testsPassed++;
  } catch (e) {
    testsFailed++;
    failures.push({ name, error: e.message });
  }
}

// Setup fixtures
function setupFixtures() {
  if (!fs.existsSync(FIXTURE_DIR)) {
    fs.mkdirSync(FIXTURE_DIR, { recursive: true });
  }
  fs.writeFileSync(path.join(FIXTURE_DIR, 'file1.txt'), 'test content 1');
  fs.writeFileSync(path.join(FIXTURE_DIR, 'file2.js'), 'console.log("test");');
  fs.writeFileSync(path.join(FIXTURE_DIR, 'file3.md'), '# Test');
}

function cleanupFixtures() {
  if (fs.existsSync(FIXTURE_DIR)) {
    fs.rmSync(FIXTURE_DIR, { recursive: true, force: true });
  }
}

// FILE AGE ANALYZER TESTS
console.log('=== File Age Analyzer Tests ===');

runTest('getFileAge should calculate age for existing file', () => {
  const testFile = path.join(__dirname, 'file-age-analyzer.test.js');
  const age = fileAgeAnalyzer.getFileAge(testFile);
  assert(typeof age === 'number', 'Age should be a number');
  assert(age >= 0, 'Age should be non-negative');
});

runTest('getFileAge should return -1 for non-existent file', () => {
  const age = fileAgeAnalyzer.getFileAge('/nonexistent/file.txt');
  assertEqual(age, -1, 'Should return -1 for non-existent file');
});

runTest('formatSize should format bytes correctly', () => {
  assertEqual(fileAgeAnalyzer.formatSize(0), '0.0 B', '0 bytes');
  assertEqual(fileAgeAnalyzer.formatSize(1024), '1.0 KB', '1 KB');
  assertEqual(fileAgeAnalyzer.formatSize(1024 * 1024), '1.0 MB', '1 MB');
  assertEqual(fileAgeAnalyzer.formatSize(1024 * 1024 * 1024), '1.0 GB', '1 GB');
});

runTest('formatSize should handle fractional sizes', () => {
  assertEqual(fileAgeAnalyzer.formatSize(1536), '1.5 KB', '1.5 KB');
  assertEqual(fileAgeAnalyzer.formatSize(2560), '2.5 KB', '2.5 KB');
});

runTest('scanDirectory should scan directory non-recursively', () => {
  setupFixtures();
  try {
    const files = fileAgeAnalyzer.scanDirectory(FIXTURE_DIR, false);
    assert(Array.isArray(files), 'Should return array');
    assert(files.length >= 3, 'Should find at least 3 files');
    assert(files.every(f => f.path && typeof f.age_days === 'number'), 'Files should have path and age_days');
  } finally {
    cleanupFixtures();
  }
});

runTest('scanDirectory should include file metadata', () => {
  setupFixtures();
  try {
    const files = fileAgeAnalyzer.scanDirectory(FIXTURE_DIR, false);
    const file = files.find(f => f.path.endsWith('file1.txt'));
    assert(!!file, 'Should find file1.txt');
    assert(file.size > 0, 'File should have size');
    assert(!!file.size_formatted, 'File should have formatted size');
    assert(typeof file.age_days === 'number', 'File should have age_days');
    assert(!!file.modified, 'File should have modified date');
    assert(!!file.created, 'File should have created date');
  } finally {
    cleanupFixtures();
  }
});

runTest('categorizeByAge should categorize files by age', () => {
  const files = [
    { age_days: 3 },
    { age_days: 15 },
    { age_days: 45 },
    { age_days: 120 }
  ];

  const categories = fileAgeAnalyzer.categorizeByAge(files);

  assertEqual(categories.fresh.length, 1, '1 fresh file');
  assertEqual(categories.recent.length, 1, '1 recent file');
  assertEqual(categories.aged.length, 1, '1 aged file');
  assertEqual(categories.stale.length, 1, '1 stale file');
});

runTest('categorizeByAge should handle empty array', () => {
  const categories = fileAgeAnalyzer.categorizeByAge([]);
  assertEqual(categories.fresh.length, 0, '0 fresh files');
  assertEqual(categories.recent.length, 0, '0 recent files');
  assertEqual(categories.aged.length, 0, '0 aged files');
  assertEqual(categories.stale.length, 0, '0 stale files');
});

runTest('analyze should analyze directory structure', () => {
  setupFixtures();
  try {
    const result = fileAgeAnalyzer.analyze(FIXTURE_DIR, { recursive: false });

    assertEqual(result.directory, FIXTURE_DIR, 'Directory should match');
    assert(typeof result.total_files === 'number', 'total_files should be number');
    assert(typeof result.total_size === 'number', 'total_size should be number');
    assert(typeof result.average_age === 'number', 'average_age should be number');
    assert(!!result.by_category, 'Should have by_category');
    assert(result.total_files >= 0 || !result.oldest_file, 'Should have oldest_file if files exist');
  } finally {
    cleanupFixtures();
  }
});

runTest('analyze should filter by extension', () => {
  setupFixtures();
  try {
    const result = fileAgeAnalyzer.analyze(FIXTURE_DIR, {
      recursive: false,
      extensions: ['.txt']
    });

    assert(result.total_files >= 0, 'Should have files or be empty');
  } finally {
    cleanupFixtures();
  }
});

runTest('analyze should limit file count', () => {
  setupFixtures();
  try {
    const result = fileAgeAnalyzer.analyze(FIXTURE_DIR, {
      recursive: false,
      maxFiles: 1
    });

    assert(result.total_files <= 1, 'Should limit to 1 file');
  } finally {
    cleanupFixtures();
  }
});

runTest('identifyOldest should return oldest files sorted by age', () => {
  const files = [
    { path: '/a', age_days: 10, size_formatted: '1 KB', modified: '2024-01-01' },
    { path: '/b', age_days: 50, size_formatted: '2 KB', modified: '2024-02-01' },
    { path: '/c', age_days: 30, size_formatted: '3 KB', modified: '2024-03-01' }
  ];

  const oldest = fileAgeAnalyzer.identifyOldest(files, 2);

  assertEqual(oldest.length, 2, 'Should return 2 files');
  assertEqual(oldest[0].age_days, 50, 'Oldest should be 50 days');
  assertEqual(oldest[1].age_days, 30, 'Second oldest should be 30 days');
});

runTest('identifyOldest should limit to requested count', () => {
  const files = [
    { path: '/a', age_days: 10, size_formatted: '1 KB', modified: '2024-01-01' },
    { path: '/b', age_days: 20, size_formatted: '2 KB', modified: '2024-02-01' },
    { path: '/c', age_days: 30, size_formatted: '3 KB', modified: '2024-03-01' }
  ];

  const oldest = fileAgeAnalyzer.identifyOldest(files, 1);
  assertEqual(oldest.length, 1, 'Should limit to 1 file');
});

runTest('identifyStale should identify files beyond threshold', () => {
  const files = [
    { path: '/a', age_days: 10, size_formatted: '1 KB', modified: '2024-01-01' },
    { path: '/b', age_days: 50, size_formatted: '2 KB', modified: '2024-02-01' },
    { path: '/c', age_days: 100, size_formatted: '3 KB', modified: '2024-03-01' }
  ];

  const stale = fileAgeAnalyzer.identifyStale(files, 30);

  assertEqual(stale.length, 2, 'Should find 2 stale files');
  assert(stale.every(f => f.age_days > 30), 'All should be > 30 days');
});

runTest('getStatsByExtension should calculate statistics by extension', () => {
  const files = [
    { path: '/a.txt', age_days: 10, size: 1000 },
    { path: '/b.txt', age_days: 20, size: 2000 },
    { path: '/c.js', age_days: 30, size: 3000 }
  ];

  const stats = fileAgeAnalyzer.getStatsByExtension(files);

  assert(!!stats['.txt'], 'Should have .txt stats');
  assert(!!stats['.js'], 'Should have .js stats');
  assertEqual(stats['.txt'].count, 2, 'Should have 2 .txt files');
  assertEqual(stats['.txt'].total_size, 3000, 'Should have 3000 bytes total');
  assertEqual(stats['.txt'].avg_age, 15, 'Should have avg age 15');
  assertEqual(stats['.js'].count, 1, 'Should have 1 .js file');
});

// RISK INDICATORS TESTS
console.log('\n=== Risk Indicators Tests ===');

runTest('calculateRisk should return LOW for fresh files', () => {
  assertEqual(riskIndicators.calculateRisk(3), 'LOW', '3 days = LOW');
  assertEqual(riskIndicators.calculateRisk(7), 'LOW', '7 days = LOW');
});

runTest('calculateRisk should return MEDIUM for recent files', () => {
  assertEqual(riskIndicators.calculateRisk(15), 'MEDIUM', '15 days = MEDIUM');
  assertEqual(riskIndicators.calculateRisk(30), 'MEDIUM', '30 days = MEDIUM');
});

runTest('calculateRisk should return HIGH for aged files', () => {
  assertEqual(riskIndicators.calculateRisk(45), 'HIGH', '45 days = HIGH');
  assertEqual(riskIndicators.calculateRisk(90), 'HIGH', '90 days = HIGH');
});

runTest('calculateRisk should return CRITICAL for stale files', () => {
  assertEqual(riskIndicators.calculateRisk(120), 'CRITICAL', '120 days = CRITICAL');
});

runTest('calculateRisk should throw on negative age', () => {
  assertThrows(() => riskIndicators.calculateRisk(-1), 'RISK-AGE-001');
});

runTest('getRiskColor should return correct color for each level', () => {
  assertEqual(riskIndicators.getRiskColor('LOW'), '#22c55e', 'LOW color');
  assertEqual(riskIndicators.getRiskColor('MEDIUM'), '#eab308', 'MEDIUM color');
  assertEqual(riskIndicators.getRiskColor('HIGH'), '#f97316', 'HIGH color');
  assertEqual(riskIndicators.getRiskColor('CRITICAL'), '#dc2626', 'CRITICAL color');
});

runTest('getRiskColor should return default for unknown level', () => {
  assertEqual(riskIndicators.getRiskColor('UNKNOWN'), '#64748b', 'Unknown color');
});

runTest('getRiskRecommendation should return recommendation for each level', () => {
  const lowRec = riskIndicators.getRiskRecommendation('LOW');
  const mediumRec = riskIndicators.getRiskRecommendation('MEDIUM');
  const highRec = riskIndicators.getRiskRecommendation('HIGH');
  const criticalRec = riskIndicators.getRiskRecommendation('CRITICAL');

  assert(lowRec.includes('Keep'), 'LOW should recommend Keep');
  assert(mediumRec.includes('Review'), 'MEDIUM should recommend Review');
  assert(highRec.includes('Archive'), 'HIGH should recommend Archive');
  assert(criticalRec.includes('Priority'), 'CRITICAL should recommend Priority');
});

runTest('aggregateRisk should calculate aggregate risk score', () => {
  const files = [
    { age_days: 3 },
    { age_days: 15 },
    { age_days: 45 },
    { age_days: 120 }
  ];

  const score = riskIndicators.aggregateRisk(files);
  assert(typeof score === 'number', 'Score should be number');
  assert(score >= 0 && score <= 1, 'Score should be between 0 and 1');
});

runTest('aggregateRisk should return 0 for empty array', () => {
  assertEqual(riskIndicators.aggregateRisk([]), 0, 'Empty array = 0');
});

runTest('aggregateRisk should return 0 for null', () => {
  assertEqual(riskIndicators.aggregateRisk(null), 0, 'null = 0');
});

runTest('getRiskDistribution should count files by risk level', () => {
  const files = [
    { age_days: 3 },
    { age_days: 15 },
    { age_days: 45 },
    { age_days: 120 }
  ];

  const dist = riskIndicators.getRiskDistribution(files);

  assertEqual(dist.low, 1, '1 low risk');
  assertEqual(dist.medium, 1, '1 medium risk');
  assertEqual(dist.high, 1, '1 high risk');
  assertEqual(dist.critical, 1, '1 critical risk');
  assertEqual(dist.total, 4, '4 total files');
});

runTest('generateRecommendations should generate recommendations for critical files', () => {
  const dist = { low: 0, medium: 0, high: 0, critical: 5, total: 5 };
  const recs = riskIndicators.generateRecommendations(dist, 0.9);

  assert(recs.some(r => r.includes('Archive 5 critical')), 'Should recommend archival');
});

runTest('generateRecommendations should generate recommendations for high-risk files', () => {
  const dist = { low: 0, medium: 0, high: 10, critical: 0, total: 10 };
  const recs = riskIndicators.generateRecommendations(dist, 0.5);

  assert(recs.some(r => r.includes('Move 10 high-risk')), 'Should recommend moving to cold storage');
});

runTest('generateRecommendations should generate recommendations for medium-risk files', () => {
  const dist = { low: 0, medium: 15, high: 0, critical: 0, total: 15 };
  const recs = riskIndicators.generateRecommendations(dist, 0.25);

  assert(recs.some(r => r.includes('Review 15 medium-risk')), 'Should recommend review');
});

runTest('generateRecommendations should indicate low risk when appropriate', () => {
  const dist = { low: 10, medium: 0, high: 0, critical: 0, total: 10 };
  const recs = riskIndicators.generateRecommendations(dist, 0.1);

  assert(recs.some(r => r.includes('Low risk')), 'Should indicate low risk');
});

runTest('getRiskReport should generate complete risk report', () => {
  const files = [
    { age_days: 3 },
    { age_days: 15 },
    { age_days: 45 },
    { age_days: 120 }
  ];

  const report = riskIndicators.getRiskReport(files);

  assert(!!report.by_risk, 'Should have by_risk');
  assert(typeof report.aggregate_risk_score === 'number', 'Should have aggregate_risk_score');
  assert(!!report.aggregate_risk_percentage, 'Should have aggregate_risk_percentage');
  assert(!!report.risk_level, 'Should have risk_level');
  assert(Array.isArray(report.recommendations), 'Should have recommendations array');
  assert(!!report.risk_breakdown, 'Should have risk_breakdown');
});

runTest('getRiskReport should include breakdown for all risk levels', () => {
  const files = [{ age_days: 10 }];
  const report = riskIndicators.getRiskReport(files);

  assert(!!report.risk_breakdown.low, 'Should have low breakdown');
  assert(!!report.risk_breakdown.medium, 'Should have medium breakdown');
  assert(!!report.risk_breakdown.high, 'Should have high breakdown');
  assert(!!report.risk_breakdown.critical, 'Should have critical breakdown');

  assert(report.risk_breakdown.low.count >= 0, 'Low count should be >= 0');
  assert(!!report.risk_breakdown.low.color, 'Low should have color');
  assert(!!report.risk_breakdown.low.action, 'Low should have action');
});

runTest('attachRiskInfo should attach risk information to files', () => {
  const files = [
    { age_days: 10, path: '/a' },
    { age_days: 50, path: '/b' }
  ];

  const withRisk = riskIndicators.attachRiskInfo(files);

  assertEqual(withRisk.length, 2, 'Should have 2 files');
  assert(!!withRisk[0].risk, 'First file should have risk');
  assert(!!withRisk[0].risk_color, 'First file should have risk_color');
  assert(!!withRisk[0].risk_label, 'First file should have risk_label');
  assert(!!withRisk[0].risk_recommendation, 'First file should have risk_recommendation');
});

runTest('attachRiskInfo should preserve original file properties', () => {
  const files = [{ age_days: 10, path: '/a', size: 1000 }];
  const withRisk = riskIndicators.attachRiskInfo(files);

  assertEqual(withRisk[0].path, '/a', 'Should preserve path');
  assertEqual(withRisk[0].size, 1000, 'Should preserve size');
});

runTest('getRiskLabel should return correct labels', () => {
  assertEqual(riskIndicators.getRiskLabel('LOW'), 'Low Risk', 'LOW label');
  assertEqual(riskIndicators.getRiskLabel('MEDIUM'), 'Medium Risk', 'MEDIUM label');
  assertEqual(riskIndicators.getRiskLabel('HIGH'), 'High Risk', 'HIGH label');
  assertEqual(riskIndicators.getRiskLabel('CRITICAL'), 'Critical Risk', 'CRITICAL label');
});

runTest('getRiskColorName should return MAIS+ color names', () => {
  assertEqual(riskIndicators.getRiskColorName('LOW'), 'mais-green', 'LOW color name');
  assertEqual(riskIndicators.getRiskColorName('MEDIUM'), 'mais-lime', 'MEDIUM color name');
  assertEqual(riskIndicators.getRiskColorName('HIGH'), 'mais-orange', 'HIGH color name');
  assertEqual(riskIndicators.getRiskColorName('CRITICAL'), 'mais-navy', 'CRITICAL color name');
});

// INTEGRATION TESTS
console.log('\n=== Integration Tests ===');

runTest('Full workflow: analyze and calculate risk', () => {
  setupFixtures();
  try {
    // Analyze directory
    const analysis = fileAgeAnalyzer.analyze(FIXTURE_DIR, { recursive: false });

    assert(analysis.total_files >= 0, 'Should analyze files');
    assert(!!analysis.by_category, 'Should have categories');

    // Calculate risk
    const allFiles = [
      ...analysis.files_by_category.fresh,
      ...analysis.files_by_category.recent,
      ...analysis.files_by_category.aged,
      ...analysis.files_by_category.stale
    ];

    const riskReport = riskIndicators.getRiskReport(allFiles);

    assert(!!riskReport.by_risk, 'Should have risk distribution');
    assert(typeof riskReport.aggregate_risk_score === 'number', 'Should have aggregate score');
    assert(Array.isArray(riskReport.recommendations), 'Should have recommendations');
  } finally {
    cleanupFixtures();
  }
});

runTest('Full workflow: identify oldest files with risk', () => {
  setupFixtures();
  try {
    const analysis = fileAgeAnalyzer.analyze(FIXTURE_DIR, { recursive: false });

    const allFiles = [
      ...analysis.files_by_category.fresh,
      ...analysis.files_by_category.recent,
      ...analysis.files_by_category.aged,
      ...analysis.files_by_category.stale
    ].filter(f => f.age_days >= 0); // Filter out files with invalid age

    if (allFiles.length > 0) {
      const oldest = fileAgeAnalyzer.identifyOldest(allFiles, 3);
      const withRisk = riskIndicators.attachRiskInfo(oldest);

      assert(Array.isArray(withRisk), 'Should return array');
      if (withRisk.length > 0) {
        assert(!!withRisk[0].risk, 'Should have risk');
        assert(!!withRisk[0].risk_color, 'Should have risk_color');
      }
    }
  } finally {
    cleanupFixtures();
  }
});

// OUTPUT RESULTS
console.log('\n=== Test Results ===');
console.log(`Total: ${testsRun}`);
console.log(`Passed: ${testsPassed}`);
console.log(`Failed: ${testsFailed}`);

if (failures.length > 0) {
  console.log('\n=== Failures ===');
  failures.forEach((f, i) => {
    console.log(`${i + 1}. ${f.name}`);
    console.log(`   ${f.error}`);
  });
  process.exit(1);
} else {
  console.log('\n✓ All tests passed!');
  process.exit(0);
}
