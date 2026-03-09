#!/usr/bin/env node
'use strict';
/**
 * Example: Integrating Parallel Scanner with token-audit
 *
 * This example shows how to use the parallel scanner to accelerate
 * the token-audit operations.
 */

const { parallelScan } = require('./parallel-scanner');
const path = require('path');

/**
 * Example 1: Basic scan with defaults
 */
async function example1_basicScan() {
  console.log('\n=== Example 1: Basic Scan ===');

  const projectRoot = process.cwd(); // Assume running from project root
  const claudeDir = path.join(projectRoot, '.claude');

  const results = await parallelScan(claudeDir);

  console.log(`Scanned ${results.summary.total} files`);
  console.log(`Total tokens: ${results.summary.totalTokens.toLocaleString()}`);
  console.log(`Duration: ${results.metadata.duration}ms`);
  console.log(`Workers: ${results.metadata.workerCount}`);
}

/**
 * Example 2: Scan with custom options
 */
async function example2_customScan() {
  console.log('\n=== Example 2: Custom Scan ===');

  const projectRoot = process.cwd(); // Assume running from project root

  const results = await parallelScan(path.join(projectRoot, '.claude'), {
    workers: 8,
    timeout: 45000,
    exclude: ['node_modules/**', 'dist/**', 'build/**', '.git/**'],
    projectRoot: projectRoot
  });

  console.log(`Files: ${results.summary.total}`);
  console.log(`Tokens: ${results.summary.totalTokens.toLocaleString()}`);
  console.log(`Size: ${(results.summary.totalSize / 1024).toFixed(2)} KB`);
  console.log(`Duration: ${results.metadata.duration}ms`);
  console.log(`Load balance: ${results.metadata.distribution.imbalanceRatio.toFixed(2)} (lower is better)`);
}

/**
 * Example 3: Scan and categorize by age
 */
async function example3_ageAnalysis() {
  console.log('\n=== Example 3: Age Analysis ===');

  const projectRoot = process.cwd(); // Assume running from project root

  const results = await parallelScan(path.join(projectRoot, '.claude', 'skills'), {
    projectRoot
  });

  const ageCategories = {
    fresh: 0,      // < 7 days
    recent: 0,     // 7-30 days
    aged: 0,       // 30-90 days
    stale: 0       // > 90 days
  };

  for (const file of results.files) {
    if (file.age_days < 0) continue;

    if (file.age_days <= 7) ageCategories.fresh++;
    else if (file.age_days <= 30) ageCategories.recent++;
    else if (file.age_days <= 90) ageCategories.aged++;
    else ageCategories.stale++;
  }

  console.log('File age distribution:');
  console.log(`  Fresh (< 7d):    ${ageCategories.fresh}`);
  console.log(`  Recent (7-30d):  ${ageCategories.recent}`);
  console.log(`  Aged (30-90d):  ${ageCategories.aged}`);
  console.log(`  Stale (> 90d):   ${ageCategories.stale}`);
}

/**
 * Example 4: Find largest files
 */
async function example4_largestFiles() {
  console.log('\n=== Example 4: Largest Files ===');

  const projectRoot = process.cwd(); // Assume running from project root

  const results = await parallelScan(path.join(projectRoot, '.claude'), {
    projectRoot
  });

  // Sort by size descending
  const largest = results.files
    .filter(f => !f.error)
    .sort((a, b) => b.size_bytes - a.size_bytes)
    .slice(0, 10);

  console.log('Top 10 largest files:');
  for (const file of largest) {
    const sizeKB = (file.size_bytes / 1024).toFixed(2);
    console.log(`  ${sizeKB.padStart(8)} KB - ${file.path} (${file.tokens} tokens)`);
  }
}

/**
 * Example 5: Compare sequential vs parallel
 */
async function example5_performanceComparison() {
  console.log('\n=== Example 5: Performance Comparison ===');

  const projectRoot = process.cwd(); // Assume running from project root
  const scriptsDir = path.join(projectRoot, '.claude', 'core', 'scripts');

  // Sequential scan
  const fs = require('fs');
  const sequentialStart = Date.now();

  let sequentialTokens = 0;
  let sequentialFiles = 0;

  function scanDir(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        scanDir(fullPath);
      } else if (entry.isFile() && fullPath.match(/\.(js|ts|md|json)$/)) {
        const content = fs.readFileSync(fullPath, 'utf8');
        sequentialTokens += Math.ceil(content.length / 4);
        sequentialFiles++;
      }
    }
  }

  scanDir(scriptsDir);
  const sequentialTime = Date.now() - sequentialStart;

  // Parallel scan
  const parallelStart = Date.now();
  const parallelResults = await parallelScan(scriptsDir, {
    workers: 4,
    projectRoot
  });
  const parallelTime = Date.now() - parallelStart;

  const speedup = sequentialTime / parallelTime;

  console.log(`Sequential: ${sequentialTime}ms, ${sequentialFiles} files, ${sequentialTokens} tokens`);
  console.log(`Parallel:   ${parallelTime}ms, ${parallelResults.summary.total} files, ${parallelResults.summary.totalTokens} tokens`);
  console.log(`Speedup:    ${speedup.toFixed(1)}x`);
}

/**
 * Example 6: Integration with token-audit commands
 */
async function example6_tokenAuditIntegration() {
  console.log('\n=== Example 6: Token Audit Integration ===');

  const projectRoot = process.cwd(); // Assume running from project root

  // Simulate cascade analysis
  const cascadePatterns = [
    '.claude/CLAUDE.md',
    '.claude/agents/CLAUDE.md',
    '.claude/commands/CLAUDE.md',
    '.claude/core/CLAUDE.md',
    '.claude/Framework/CLAUDE.md',
    '.claude/Memory/CLAUDE.md',
    '.claude/skills/CLAUDE.md',
    '.claude/templates/CLAUDE.md',
    '.claude/rules/CLAUDE.md'
  ];

  const results = await parallelScan(path.join(projectRoot, '.claude'), {
    workers: 4,
    timeout: 30000,
    projectRoot
  });

  // Find cascade files
  const cascadeFiles = results.files.filter(f =>
    cascadePatterns.some(pattern => f.path.endsWith(pattern))
  );

  let cascadeTokens = 0;
  for (const file of cascadeFiles) {
    cascadeTokens += file.tokens;
  }

  console.log('Cascade Analysis:');
  console.log(`  Files found: ${cascadeFiles.length}/${cascadePatterns.length}`);
  console.log(`  Total tokens: ${cascadeTokens.toLocaleString()}`);

  if (cascadeTokens > 15000) {
    console.log('  Status: WARNING - Exceeds 15K tokens');
  } else if (cascadeTokens > 10000) {
    console.log('  Status: INFO - Above 10K tokens');
  } else {
    console.log('  Status: OK - Within limits');
  }
}

/**
 * Run all examples
 */
async function runExamples() {
  try {
    await example1_basicScan();
    await example2_customScan();
    await example3_ageAnalysis();
    await example4_largestFiles();
    await example5_performanceComparison();
    await example6_tokenAuditIntegration();

    console.log('\n=== All examples completed successfully ===');
  } catch (error) {
    console.error('Example failed:', error.message);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  runExamples();
}

module.exports = {
  example1_basicScan,
  example2_customScan,
  example3_ageAnalysis,
  example4_largestFiles,
  example5_performanceComparison,
  example6_tokenAuditIntegration
};
