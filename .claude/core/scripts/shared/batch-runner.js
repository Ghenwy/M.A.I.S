/**
 * @owner mais_tech_excell
 * MAIS+ Batch Script Runner
 * Execute multiple scripts in parallel where safe
 *
 * Reduces friction by running independent scripts concurrently
 *
 * @version 1.0.0
 * @license MIT
 */

const { execSync, execFile } = require('child_process');
const path = require('path');

/**
 * @owner mais_tech_excell
 * Analyze dependencies between scripts
 * @param {string[]} scripts - Array of script paths
 * @returns {Object} Dependency analysis result
 */
function analyzeIndependence(scripts) {
  const analysis = {
    independent: [],
    sequential: [],
    dependencies: []
  };

  // For now, assume all scripts are independent unless explicitly marked
  // In a real implementation, this would parse script contents to detect
  // dependencies (e.g., output of script A used as input of script B)

  for (const script of scripts) {
    // Check if script has dependency markers
    const scriptName = path.basename(script);

    // Scripts that typically have dependencies
    const dependentPatterns = [
      'plan-marker',      // Depends on executor state
      'progress-init',    // May depend on plan
      'snapshot-creator'  // Depends on execution
    ];

    const hasDependency = dependentPatterns.some(p => scriptName.includes(p));

    if (hasDependency) {
      analysis.sequential.push(script);
    } else {
      analysis.independent.push(script);
    }
  }

  return analysis;
}

/**
 * @owner mais_tech_excell
 * Run a single script
 * @param {string} script - Script path to run
 * @param {number} timeout - Timeout in milliseconds
 * @returns {Object} Execution result
 */
function runScript(script, timeout = 30000) {
  const startTime = Date.now();
  const scriptName = path.basename(script);

  try {
    const output = execSync(`node "${script}"`, {
      encoding: 'utf8',
      timeout,
      cwd: process.cwd()
    });

    return {
      script,
      scriptName,
      success: true,
      output,
      duration: Date.now() - startTime
    };
  } catch (e) {
    return {
      script,
      scriptName,
      success: false,
      error: e.message,
      duration: Date.now() - startTime
    };
  }
}

/**
 * @owner mais_tech_excell
 * Run scripts sequentially
 * @param {string[]} scripts - Scripts to run
 * @param {number} timeout - Timeout per script
 * @returns {Object[]} Array of results
 */
function sequentialRun(scripts, timeout = 30000) {
  const results = [];

  for (const script of scripts) {
    const result = runScript(script, timeout);
    results.push(result);
  }

  return results;
}

/**
 * @owner mais_tech_excell
 * Run a single script asynchronously via child process
 * @param {string} script - Script path to run
 * @param {number} timeout - Timeout in milliseconds
 * @returns {Promise<Object>} Execution result
 */
function runScriptAsync(script, timeout = 30000) {
  const startTime = Date.now();
  const scriptName = path.basename(script);

  return new Promise((resolve) => {
    execFile('node', [script], {
      encoding: 'utf8',
      timeout,
      cwd: process.cwd()
    }, (err, stdout) => {
      if (err) {
        resolve({
          script,
          scriptName,
          success: false,
          error: err.message,
          duration: Date.now() - startTime
        });
      } else {
        resolve({
          script,
          scriptName,
          success: true,
          output: stdout,
          duration: Date.now() - startTime
        });
      }
    });
  });
}

/**
 * @owner mais_tech_excell
 * Run scripts in parallel batches (genuinely concurrent via child processes)
 * @param {string[]} scripts - Scripts to run
 * @param {number} timeout - Timeout per script
 * @returns {Promise<Object[]>} Array of results
 */
async function parallelRun(scripts, timeout = 30000) {
  const promises = scripts.map(script => runScriptAsync(script, timeout));
  return Promise.all(promises);
}

/**
 * @owner mais_tech_excell
 * Batch run with automatic dependency analysis
 * @param {string[]} scripts - Scripts to run
 * @param {Object} options - Options
 * @returns {Promise<Object[]>} Execution results
 */
async function batchRun(scripts, options = {}) {
  const {
    parallel = true,
    timeout = 30000
  } = options;

  if (!Array.isArray(scripts) || scripts.length === 0) {
    return [];
  }

  if (!parallel) {
    return sequentialRun(scripts, timeout);
  }

  // Analyze dependencies
  const analysis = analyzeIndependence(scripts);

  const allResults = [];

  // Run independent scripts in parallel
  if (analysis.independent.length > 0) {
    const parallelResults = await parallelRun(analysis.independent, timeout);
    allResults.push(...parallelResults);
  }

  // Run dependent scripts sequentially
  if (analysis.sequential.length > 0) {
    const sequentialResults = sequentialRun(analysis.sequential, timeout);
    allResults.push(...sequentialResults);
  }

  return allResults;
}

/**
 * @owner mais_tech_excell
 * Get summary of batch execution
 * @param {Object[]} results - Array of execution results
 * @returns {Object} Summary
 */
function getSummary(results) {
  const total = results.length;
  const successful = results.filter(r => r.success).length;
  const failed = total - successful;
  const totalDuration = results.reduce((sum, r) => sum + r.duration, 0);
  const avgDuration = total > 0 ? Math.round(totalDuration / total) : 0;

  return {
    total,
    successful,
    failed,
    successRate: total > 0 ? Math.round((successful / total) * 100) : 0,
    totalDuration,
    avgDuration
  };
}

/**
 * @owner mais_tech_excell
 * CLI entry point
 */
async function main() {
  const args = process.argv.slice(2);

  let scripts = [];
  let parallel = true;
  let timeout = 30000;
  let outputFormat = 'text';

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--scripts') {
      scripts = args[++i].split(',');
    } else if (args[i] === '--no-parallel') {
      parallel = false;
    } else if (args[i] === '--timeout') {
      timeout = parseInt(args[++i], 10);
    } else if (args[i] === '--output') {
      outputFormat = args[++i];
    }
  }

  if (scripts.length === 0) {
    console.error('Usage: node batch-runner.js --scripts <script1,script2,...> [--no-parallel] [--timeout MS] [--output text|json]');
    process.exit(1);
  }

  console.log(`Running ${scripts.length} scripts (parallel: ${parallel})...`);
  const startTime = Date.now();

  const results = await batchRun(scripts, { parallel, timeout });
  const summary = getSummary(results);
  const totalElapsed = Date.now() - startTime;

  if (outputFormat === 'json') {
    console.log(JSON.stringify({
      results,
      summary,
      totalElapsed
    }, null, 2));
  } else {
    console.log('\n=== BATCH EXECUTION RESULTS ===');
    console.log(`Total: ${summary.total}`);
    console.log(`Successful: ${summary.successful}`);
    console.log(`Failed: ${summary.failed}`);
    console.log(`Success Rate: ${summary.successRate}%`);
    console.log(`Total Duration: ${summary.totalDuration}ms`);
    console.log(`Average Duration: ${summary.avgDuration}ms`);
    console.log(`Wall Clock Time: ${totalElapsed}ms`);

    if (summary.failed > 0) {
      console.log('\nFailed Scripts:');
      results
        .filter(r => !r.success)
        .forEach(r => {
          console.log(`  - ${r.scriptName}`);
          console.log(`    ${r.error}`);
        });
    }
  }

  process.exit(summary.failed > 0 ? 1 : 0);
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  batchRun,
  sequentialRun,
  parallelRun,
  analyzeIndependence,
  runScript,
  getSummary
};
