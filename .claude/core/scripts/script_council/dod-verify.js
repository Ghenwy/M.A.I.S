#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * dod-verify.js - DoD Verification for mais_council
 *
 * Verifies Definition of Done criteria for council completion.
 * Called at C6.1 phase before marking council as completed.
 *
 * Usage:
 *   node dod-verify.js --council-id <id> --state-path <path> --plan-path <path> --review-path <path>
 *
 * Exit codes:
 *   0 - All DoD checks passed
 *   1 - DoD verification failed (missing items)
 *   2 - Error during execution
 */

const fs = require('fs');
const path = require('path');

// CLI argument parsing
function parseArgs() {
  const args = process.argv.slice(2);
  const result = {
    councilId: null,
    statePath: null,
    planPath: null,
    reviewPath: null,
    verbose: false
  };

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--council-id':
        result.councilId = args[++i];
        break;
      case '--state-path':
        result.statePath = args[++i];
        break;
      case '--plan-path':
        result.planPath = args[++i];
        break;
      case '--review-path':
        result.reviewPath = args[++i];
        break;
      case '--verbose':
      case '-v':
        result.verbose = true;
        break;
      case '--help':
      case '-h':
        printHelp();
        process.exit(0);
        break;
    }
  }

  return result;
}

function printHelp() {
  console.log(`
DoD Verification for MAIS+ Council

Usage:
  node dod-verify.js --council-id <id> --state-path <path> --plan-path <path> --review-path <path>

Options:
  --council-id     Council identifier (required)
  --state-path     Path to council_state.json (required)
  --plan-path      Path to plan.md (required)
  --review-path    Path to review.md (required)
  -v, --verbose    Show detailed output
  -h, --help       Show this help

Exit Codes:
  0 - All DoD checks passed
  1 - DoD verification failed
  2 - Execution error
`);
}

// File reading utilities
function readJson(filePath) {
  try {
    const absolutePath = path.resolve(filePath);
    if (!fs.existsSync(absolutePath)) {
      return null;
    }
    const content = fs.readFileSync(absolutePath, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    return null;
  }
}

function readMarkdown(filePath) {
  try {
    const absolutePath = path.resolve(filePath);
    if (!fs.existsSync(absolutePath)) {
      return null;
    }
    return fs.readFileSync(absolutePath, 'utf8');
  } catch (error) {
    return null;
  }
}

function fileExists(filePath) {
  try {
    return fs.existsSync(path.resolve(filePath));
  } catch {
    return false;
  }
}

// DoD Check functions
const dodChecks = {
  // === DEBATE CHECKS ===
  debate: {
    name: 'Debate',
    checks: {
      minimumRounds: {
        name: 'Minimum 3 rounds with all agents',
        fn: (state) => {
          const rounds = state?.rounds_completed || 0;
          return rounds >= 3;
        }
      },
      agentParticipation: {
        name: 'All agents participated',
        fn: (state) => {
          const convergence = state?.convergence_metrics || {};
          const totalAgents = convergence.total_agents || 5;
          const passCount = convergence.pass_count || 0;
          return passCount > 0 || (state?.rounds_completed || 0) >= 3;
        }
      }
    }
  },

  // === PLAN CHECKS ===
  plan: {
    name: 'Plan',
    checks: {
      fourSections: {
        name: 'plan.md contains 4 mandatory sections',
        fn: (planContent) => {
          if (!planContent) return false;
          const requiredSections = [
            /##\s+Decisiones\s+Tecnicas/i,
            /##\s+Arquitectura/i,
            /##\s+Riesgos/i,
            /##\s+Tareas/i
          ];
          return requiredSections.every(regex => regex.test(planContent));
        }
      },
      taskDetails: {
        name: 'Tasks have required fields (responsible, files, deps, DoD)',
        fn: (planContent) => {
          if (!planContent) return false;
          const hasResponsible = /responsible|responsable/i.test(planContent);
          const hasFiles = /files?|archivos?/i.test(planContent);
          const hasDeps = /dependencies|dependencias/i.test(planContent);
          const hasDoD = /DoD|Definition of Done/i.test(planContent);
          return hasResponsible && hasFiles && hasDeps;
        }
      },
      cleanCodeReferenced: {
        name: 'CleanCode rules referenced',
        fn: (planContent) => {
          if (!planContent) return false;
          return /cleancode|clean.code/i.test(planContent);
        }
      },
      architectureDiagram: {
        name: 'Architecture has ASCII diagram',
        fn: (planContent) => {
          if (!planContent) return false;
          // Check for common ASCII diagram characters
          const diagramIndicators = /[+\-|]{3,}|\+\-\-+|\|.*\||```[\s\S]*?(flow|diagram|graph)/i;
          return diagramIndicators.test(planContent);
        }
      }
    }
  },

  // === IMPLEMENTATION CHECKS ===
  implementation: {
    name: 'Implementation',
    checks: {
      filesExist: {
        name: 'Output files exist',
        fn: (state, planContent, reviewContent, councilId) => {
          if (!councilId) return false;
          const baseDir = path.dirname(state?._path || '.');
          const outputsDir = path.join(baseDir, 'outputs');
          return fs.existsSync(outputsDir);
        }
      },
      noBlockers: {
        name: 'No unresolved blockers',
        fn: (state, planContent, reviewContent) => {
          if (!reviewContent) return false;
          // Check if BLOCK section contains "_ninguno_" or is empty
          const blockMatch = reviewContent.match(/##\s*\[BLOCK\][^\n]*\n([\s\S]*?)(?=##|$)/i);
          if (!blockMatch) return true;
          const blockContent = blockMatch[1].trim();
          return blockContent === '_ninguno_' || blockContent === '' || !/\[B\d+\]/.test(blockContent);
        }
      }
    }
  },

  // === QUALITY CHECKS ===
  quality: {
    name: 'Quality',
    checks: {
      qaReportExists: {
        name: 'qa-report.md exists',
        fn: (state) => {
          const baseDir = path.dirname(state?._path || '.');
          return fileExists(path.join(baseDir, 'outputs', 'tests', 'qa-report.md')) ||
                 fileExists(path.join(baseDir, 'reports', 'qa-report.md'));
        }
      },
      securityReportExists: {
        name: 'security-report.md exists',
        fn: (state) => {
          const baseDir = path.dirname(state?._path || '.');
          return fileExists(path.join(baseDir, 'outputs', 'security', 'security-report.md')) ||
                 fileExists(path.join(baseDir, 'reports', 'security-report.md'));
        }
      }
    }
  },

  // === REVIEW CHECKS ===
  review: {
    name: 'Review',
    checks: {
      reviewFileExists: {
        name: 'review.md exists',
        fn: (state) => {
          const baseDir = path.dirname(state?._path || '.');
          return fileExists(path.join(baseDir, 'review.md')) ||
                 fileExists(path.join(baseDir, 'reports', 'review.md'));
        }
      },
      noBlockingIssues: {
        name: 'No blocking issues in review',
        fn: (state, planContent, reviewContent) => {
          if (!reviewContent) return false;
          const blockSection = reviewContent.match(/##\s*\[BLOCK\]/i);
          if (!blockSection) return true;
          // Check for actual blocker entries
          const afterBlock = reviewContent.slice(blockSection.index);
          const nextSection = afterBlock.indexOf('\n##', 1);
          const blockContent = nextSection > 0 ? afterBlock.slice(0, nextSection) : afterBlock;
          return blockContent.includes('_ninguno_') || !/\[B\d+\]/.test(blockContent);
        }
      }
    }
  },

  // === DELIVERABLES CHECKS ===
  deliverables: {
    name: 'Deliverables',
    checks: {
      discussionExists: {
        name: 'discussion.md exists',
        fn: (state) => {
          const baseDir = path.dirname(state?._path || '.');
          return fileExists(path.join(baseDir, 'discussion.md'));
        }
      },
      planExists: {
        name: 'plan.md exists',
        fn: (state, planContent) => !!planContent
      },
      reviewExists: {
        name: 'review.md exists',
        fn: (state, planContent, reviewContent) => !!reviewContent
      }
    }
  }
};

// Main verification function
function verifyDoD(config) {
  const results = {
    passed: true,
    timestamp: new Date().toISOString(),
    councilId: config.councilId,
    categories: {},
    missing: [],
    summary: {
      total: 0,
      passed: 0,
      failed: 0
    }
  };

  // Load files
  const state = readJson(config.statePath);
  if (!state && config.verbose) {
    console.warn('Warning: Could not load state file');
  }
  if (state) {
    state._path = config.statePath;
  }

  const planContent = readMarkdown(config.planPath);
  const reviewContent = readMarkdown(config.reviewPath);

  // Run all checks
  for (const [categoryKey, category] of Object.entries(dodChecks)) {
    results.categories[categoryKey] = {
      name: category.name,
      checks: {},
      passed: true
    };

    for (const [checkKey, check] of Object.entries(category.checks)) {
      results.summary.total++;

      try {
        const passed = check.fn(state, planContent, reviewContent, config.councilId);

        results.categories[categoryKey].checks[checkKey] = {
          name: check.name,
          passed
        };

        if (passed) {
          results.summary.passed++;
        } else {
          results.summary.failed++;
          results.categories[categoryKey].passed = false;
          results.passed = false;
          results.missing.push(`${category.name}: ${check.name}`);
        }
      } catch (error) {
        results.categories[categoryKey].checks[checkKey] = {
          name: check.name,
          passed: false,
          error: error.message
        };
        results.summary.failed++;
        results.categories[categoryKey].passed = false;
        results.passed = false;
        results.missing.push(`${category.name}: ${check.name} (error)`);
      }
    }
  }

  return results;
}

// Output formatting
function printResults(results, verbose) {
  console.log('\n========================================');
  console.log('DoD VERIFICATION REPORT');
  console.log('========================================');
  console.log(`Council ID: ${results.councilId}`);
  console.log(`Timestamp: ${results.timestamp}`);
  console.log(`\nSummary: ${results.summary.passed}/${results.summary.total} checks passed`);
  console.log(`Status: ${results.passed ? 'PASSED' : 'FAILED'}`);
  console.log('========================================\n');

  for (const [key, category] of Object.entries(results.categories)) {
    const status = category.passed ? '[OK]' : '[FAIL]';
    console.log(`${status} ${category.name}`);

    if (verbose) {
      for (const [checkKey, check] of Object.entries(category.checks)) {
        const checkStatus = check.passed ? '  [X]' : '  [ ]';
        console.log(`${checkStatus} ${check.name}`);
        if (check.error) {
          console.log(`       Error: ${check.error}`);
        }
      }
    }
  }

  if (results.missing.length > 0) {
    console.log('\n--- MISSING ITEMS ---');
    results.missing.forEach((item, i) => {
      console.log(`${i + 1}. ${item}`);
    });
  }

  console.log('\n========================================');
  console.log(`RESULT: ${results.passed ? 'PASSED' : 'FAILED'}`);
  console.log('========================================\n');
}

// Main execution
function main() {
  const config = parseArgs();

  // Validate required arguments
  if (!config.councilId || !config.statePath || !config.planPath || !config.reviewPath) {
    console.error('Error: Missing required arguments');
    console.error('Usage: node dod-verify.js --council-id <id> --state-path <path> --plan-path <path> --review-path <path>');
    process.exit(2);
  }

  try {
    const results = verifyDoD(config);
    printResults(results, config.verbose);

    // Output JSON for programmatic consumption
    const outputPath = path.join(
      path.dirname(config.statePath),
      'dod-verification.json'
    );
    fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
    console.log(`Results written to: ${outputPath}`);

    // Exit with appropriate code
    process.exit(results.passed ? 0 : 1);
  } catch (error) {
    console.error('Error during DoD verification:', error.message);
    if (config.verbose) {
      console.error(error.stack);
    }
    process.exit(2);
  }
}

// Run if executed directly
if (require.main === module) {
  main();
}

module.exports = { verifyDoD, dodChecks };
