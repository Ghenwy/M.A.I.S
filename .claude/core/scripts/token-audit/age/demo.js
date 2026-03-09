#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * demo.js - File Age Analyzer CLI Demo
 * v1.0.0
 *
 * Demonstrates CLI usage for file age analysis with risk indicators.
 */

const path = require('path');
const fileAgeAnalyzer = require('./file-age-analyzer');
const riskIndicators = require('./risk-indicators');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..');

// Demo 1: Analyze .claude/Framework directory
console.log('=== Demo 1: Analyze .claude/Framework ===\n');

const frameworkDir = path.join(PROJECT_ROOT, '.claude', 'Framework');
const analysis = fileAgeAnalyzer.analyze(frameworkDir, { recursive: true });

console.log(`Directory: ${analysis.directory}`);
console.log(`Total files: ${analysis.total_files}`);
console.log(`Total size: ${analysis.total_size_formatted}`);
console.log(`Average age: ${analysis.average_age.toFixed(1)} days\n`);

console.log('Files by category:');
console.log(`  Fresh (< 7d):    ${analysis.by_category.fresh}`);
console.log(`  Recent (7-30d):  ${analysis.by_category.recent}`);
console.log(`  Aged (30-90d):   ${analysis.by_category.aged}`);
console.log(`  Stale (> 90d):   ${analysis.by_category.stale}\n`);

// Demo 2: Get risk report
console.log('=== Demo 2: Risk Analysis ===\n');

const allFiles = [
  ...analysis.files_by_category.fresh,
  ...analysis.files_by_category.recent,
  ...analysis.files_by_category.aged,
  ...analysis.files_by_category.stale
].filter(f => f.age_days >= 0);

const riskReport = riskIndicators.getRiskReport(allFiles);

console.log('Risk distribution:');
console.log(`  Low:      ${riskReport.by_risk.low} (${riskReport.risk_breakdown.low.percentage})`);
console.log(`  Medium:   ${riskReport.by_risk.medium} (${riskReport.risk_breakdown.medium.percentage})`);
console.log(`  High:     ${riskReport.by_risk.high} (${riskReport.risk_breakdown.high.percentage})`);
console.log(`  Critical: ${riskReport.by_risk.critical} (${riskReport.risk_breakdown.critical.percentage})\n`);

console.log(`Aggregate risk score: ${riskReport.aggregate_risk_percentage}`);
console.log(`Risk level: ${riskReport.risk_level}\n`);

console.log('Recommendations:');
riskReport.recommendations.forEach(rec => console.log(`  - ${rec}`));
console.log('');

// Demo 3: Oldest files
console.log('=== Demo 3: 5 Oldest Files ===\n');

const oldest = fileAgeAnalyzer.identifyOldest(allFiles, 5);
const oldestWithRisk = riskIndicators.attachRiskInfo(oldest);

oldestWithRisk.forEach((file, i) => {
  const relativePath = path.relative(PROJECT_ROOT, file.path);
  console.log(`${i + 1}. ${relativePath}`);
  console.log(`   Age: ${file.age_days} days | Size: ${file.size_formatted}`);
  console.log(`   Risk: ${file.risk_label} (${file.risk_recommendation})\n`);
});

// Demo 4: Stale files (> 90 days)
console.log('=== Demo 4: Stale Files (> 90 days) ===\n');

const stale = fileAgeAnalyzer.identifyStale(allFiles, 90);
console.log(`Found ${stale.length} stale files\n`);

if (stale.length > 0) {
  const staleWithRisk = riskIndicators.attachRiskInfo(stale.slice(0, 5));
  staleWithRisk.forEach((file, i) => {
    const relativePath = path.relative(PROJECT_ROOT, file.path);
    console.log(`${i + 1}. ${relativePath}`);
    console.log(`   Age: ${file.age_days} days | Size: ${file.size_formatted}`);
    console.log(`   Risk: ${file.risk_label}\n`);
  });
}

// Demo 5: Statistics by extension
console.log('=== Demo 5: Statistics by Extension ===\n');

const statsByExt = fileAgeAnalyzer.getStatsByExtension(allFiles);
Object.entries(statsByExt)
  .sort((a, b) => b[1].count - a[1].count)
  .slice(0, 5)
  .forEach(([ext, stats]) => {
    console.log(`${ext || '(no extension)'}:`);
    console.log(`  Count: ${stats.count}`);
    console.log(`  Total size: ${stats.total_size_formatted}`);
    console.log(`  Average age: ${stats.avg_age.toFixed(1)} days\n`);
  });

console.log('=== Demo Complete ===');
