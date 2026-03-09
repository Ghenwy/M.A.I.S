#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * example-integration.js - Token Trends Integration Example
 *
 * This script demonstrates how to integrate token usage tracking
 * with the existing token-audit system.
 *
 * Usage:
 *   node example-integration.js
 */

const { execSync } = require('child_process');
const { init, saveSnapshot, getTrends, getLatest } = require('./trends-store');
const { aggregate, calculateTrends, categorizeUsage } = require('./trends-aggregator');

/**
 * Run token audit and capture results
 */
function runAudit() {
  try {
    // Run the full audit
    const output = execSync(
      'node .claude/core/scripts/token-audit/token-audit.js full --output json',
      { encoding: 'utf8', cwd: process.cwd() }
    );

    return JSON.parse(output);
  } catch (error) {
    console.error('Audit failed:', error.message);
    return null;
  }
}

/**
 * Main workflow
 */
async function main() {
  console.log('=== Token Usage Trends Integration ===\n');

  // 1. Initialize database
  console.log('1. Initializing database...');
  await init();
  console.log('   Database ready\n');

  // 2. Run token audit
  console.log('2. Running token audit...');
  const auditResults = runAudit();

  if (!auditResults) {
    console.error('   Audit failed, exiting');
    process.exit(1);
  }

  console.log('   Audit complete\n');

  // 3. Aggregate results
  console.log('3. Aggregating results...');
  const aggregated = aggregate(auditResults);

  for (const [category, data] of Object.entries(aggregated)) {
    const id = await saveSnapshot(data);
    console.log(`   Saved ${category}: ${data.tokens} tokens (ID: ${id})`);
  }

  console.log();

  // 4. Get latest trends
  console.log('4. Latest snapshot:');
  const latest = await getLatest();

  for (const snapshot of latest) {
    const severity = categorizeUsage(snapshot.tokens);
    console.log(`   ${snapshot.category}:`);
    console.log(`     Tokens: ${snapshot.tokens}`);
    console.log(`     Severity: ${severity.category} (${severity.percent}% of limit)`);
    console.log(`     Action: ${severity.action}`);
  }

  console.log();

  // 5. Calculate 7-day trends
  console.log('5. 7-day trend analysis:');
  const historical = await getTrends('7d');
  const trends = calculateTrends(historical);

  for (const [category, trend] of Object.entries(trends)) {
    console.log(`   ${category}:`);
    console.log(`     Current: ${trend.current.toLocaleString()} tokens`);
    console.log(`     Previous: ${trend.previous.toLocaleString()} tokens`);
    console.log(`     Delta: ${trend.delta_percent > 0 ? '+' : ''}${trend.delta_percent}%`);
    console.log(`     Direction: ${trend.direction}`);
    console.log(`     Prediction: ${trend.trend}`);
  }

  console.log();

  // 6. Summary
  console.log('6. Summary:');
  console.log(`   Total snapshots: ${historical.length}`);
  console.log(`   Categories tracked: ${Object.keys(trends).length}`);
  console.log(`   Date range: Last 7 days`);

  console.log('\n=== Integration Complete ===\n');
  console.log('Database location: .claude/Framework/data/token-trends.db');
  console.log('View data: sqlite3 .claude/Framework/data/token-trends.db "SELECT * FROM token_usage ORDER BY timestamp DESC LIMIT 10"');
}

// Run if called directly
if (require.main === module) {
  main().catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
}

module.exports = { runAudit, main };
