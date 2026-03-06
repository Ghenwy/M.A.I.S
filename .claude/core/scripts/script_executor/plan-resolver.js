#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * MAIS+ Framework - Plan Resolver Script
 *
 * Deterministic plan detection and validation for mais_executor E0.
 * Auto-detects latest implementation plan and validates structure.
 *
 * @created 2026-02-20
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');

// Import shared utilities
const { resolveInput, validateJson, fileExists } = require('../shared/resolver-base');
const { readJson } = require('../shared/file-utils');
const { getProjectRoot } = require('../shared/project-root');
const { calculateMinimumSubphases, getMinimumSubphasesRuleText } = require('../shared/minimum-subphases');

// Project root detection (using centralized resolver)
const PROJECT_ROOT = getProjectRoot();

/**
 * @owner mais_ops_docs_one
 * Detect latest implementation plan from framework directories
 * @param {Object} options - Detection options
 * @param {string} [options.projectId] - Filter by project ID
 * @returns {Object} Detection result
 */
function detectLatestPlan(options = {}) {
  const { projectId } = options;
  const searchDirs = [
    '.claude/Framework/commands/mais_plan_creator',
    '.claude/Framework/commands/mais_plan_creator_atdd'
  ];

  const candidates = [];

  for (const dir of searchDirs) {
    const fullPath = path.join(PROJECT_ROOT, dir);

    if (!fs.existsSync(fullPath)) {
      continue;
    }

    const subdirs = fs.readdirSync(fullPath, { withFileTypes: true })
      .filter(d => d.isDirectory());

    for (const subdir of subdirs) {
      // Check for traditional plan
      const planPath = path.join(fullPath, subdir.name, 'implementation_plan.json');
      const planAtddPath = path.join(fullPath, subdir.name, 'implementation_plan_atdd.json');

      const targetPath = fs.existsSync(planAtddPath) ? planAtddPath :
                         fs.existsSync(planPath) ? planPath : null;

      if (targetPath) {
        // Filter by projectId if specified
        if (projectId && !subdir.name.includes(projectId)) {
          continue;
        }

        try {
          const stat = fs.statSync(targetPath);
          candidates.push({
            plan_path: path.relative(PROJECT_ROOT, targetPath).replace(/\\/g, '/'),
            directory: subdir.name,
            mtime: stat.mtime.getTime(),
            mtime_iso: stat.mtime.toISOString()
          });
        } catch (e) {
          // Skip unreadable files
        }
      }
    }
  }

  if (candidates.length === 0) {
    return {
      success: false,
      error: 'PLAN-NOT-FOUND',
      message: 'No implementation plans found',
      searched: searchDirs
    };
  }

  // Sort by modification time (descending)
  candidates.sort((a, b) => b.mtime - a.mtime);

  const latest = candidates[0];

  // Detect plan type
  let planType = 'TRADITIONAL';
  if (latest.plan_path.includes('_atdd.json')) {
    planType = 'ATDD';
  }

  return {
    success: true,
    plan_path: latest.plan_path,
    plan_type: planType,
    directory: latest.directory,
    detected_at: new Date().toISOString(),
    candidates_count: candidates.length
  };
}

function validatePlanMetadata(planContent) {
  const errors = [];
  if (!planContent.metadata) {
    errors.push('Missing: metadata');
    return errors;
  }

  if (!planContent.metadata.project_id) {
    errors.push('Missing: metadata.project_id');
  } else {
    const pattern = /^[a-z]+-[a-z0-9-]+-[0-9]{4}$/;
    if (!pattern.test(planContent.metadata.project_id)) {
      errors.push(`Invalid project_id pattern: ${planContent.metadata.project_id}`);
    }
  }
  return errors;
}

function validatePlanPhases(planContent) {
  const errors = [];
  if (!planContent.phases || !Array.isArray(planContent.phases)) {
    errors.push('Missing or invalid: phases array');
    return errors;
  }

  let totalSubphases = 0;
  for (const phase of planContent.phases) {
    if (phase.subphases && Array.isArray(phase.subphases)) {
      totalSubphases += phase.subphases.length;
    }
  }

  const minimumSubphases = calculateMinimumSubphases(totalSubphases, { capToTotal: false });
  if (totalSubphases < minimumSubphases) {
    errors.push(`Insufficient subphases: ${totalSubphases} (minimum ${minimumSubphases}, rule: ${getMinimumSubphasesRuleText()})`);
  }
  return errors;
}

/**
 * @owner mais_ops_docs_one
 * Validate plan structure using shared utilities
 */
function validatePlan(planPath) {
  const fullPath = path.isAbsolute(planPath)
    ? planPath
    : path.join(PROJECT_ROOT, planPath);

  if (!fileExists(fullPath)) {
    return {
      valid: false,
      error: 'PLAN-FILE-NOT-FOUND',
      message: `Plan file not found: ${planPath}`
    };
  }

  let planContent;
  try {
    planContent = readJson(fullPath);
  } catch (e) {
    return {
      valid: false,
      error: 'PLAN-INVALID-JSON',
      message: `Cannot parse plan JSON: ${e.message}`
    };
  }

  const metaErrors = validatePlanMetadata(planContent);
  const phaseErrors = validatePlanPhases(planContent);
  const errors = [...metaErrors, ...phaseErrors];

  let planType = 'TRADITIONAL';
  if (planContent.metadata && planContent.metadata.methodology === 'ATDD') {
    planType = 'ATDD';
  }

  if (errors.length > 0) {
    return {
      valid: false,
      error: 'PLAN-VALIDATION-FAILED',
      errors: errors,
      plan_type: planType
    };
  }

  return {
    valid: true,
    plan_path: planPath,
    plan_type: planType,
    project_id: planContent.metadata.project_id,
    subphases_count: countSubphases(planContent),
    has_acceptance_criteria: !!(planContent.acceptance_criteria && planContent.acceptance_criteria.length > 0),
    has_dependency_graph: !!(planContent.dependency_graph),
    validated_at: new Date().toISOString()
  };
}

/**
 * @owner mais_ops_docs_one
 * Count total subphases in plan
 * @param {Object} plan - Plan content
 * @returns {number} Total subphases
 */
function countSubphases(plan) {
  let count = 0;
  if (plan.phases && Array.isArray(plan.phases)) {
    for (const phase of plan.phases) {
      if (phase.subphases && Array.isArray(phase.subphases)) {
        count += phase.subphases.length;
      }
    }
  }
  return count;
}

/**
 * @owner mais_ops_docs_one
 * Resolve plan - detect or use specified path
 * @param {Object} options - Resolution options
 * @returns {Object} Resolution result with validation
 */
function resolvePlan(options = {}) {
  const { planPath, projectId, validate = true } = options;

  let targetPath = planPath;
  let detectionResult = null;

  // Auto-detect if no path specified
  if (!targetPath) {
    detectionResult = detectLatestPlan({ projectId });
    if (!detectionResult.success) {
      return detectionResult;
    }
    targetPath = detectionResult.plan_path;
  }

  // Validate if requested
  if (validate) {
    const validationResult = validatePlan(targetPath);
    return {
      ...validationResult,
      detection: detectionResult
    };
  }

  return {
    valid: true,
    plan_path: targetPath,
    detection: detectionResult
  };
}

// CLI Interface
function printUsage() {
  console.log(`
MAIS+ Plan Resolver - Deterministic plan detection and validation

Usage:
  node plan-resolver.js --detect [--project-id <id>]
  node plan-resolver.js --validate --path <plan_path>
  node plan-resolver.js --resolve [--path <plan_path>] [--project-id <id>]

Commands:
  --detect        Auto-detect latest implementation plan
  --validate      Validate specified plan structure
  --resolve       Detect and validate (combined)

Options:
  --path          Path to plan file (for validate/resolve)
  --project-id    Filter by project ID (for detect/resolve)
  --no-validate   Skip validation (for resolve)
  --output json   Output as JSON (default)
  --output text   Output as human-readable text

Exit Codes:
  0 - Success
  1 - Error (see error code in output)
`);
}

function parseArgs(args) {
  const result = {
    command: null,
    path: null,
    projectId: null,
    validate: true,
    output: 'json'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    switch (arg) {
      case '--detect':
        result.command = 'detect';
        break;
      case '--validate':
        result.command = 'validate';
        break;
      case '--resolve':
        result.command = 'resolve';
        break;
      case '--path':
        result.path = args[++i];
        break;
      case '--project-id':
        result.projectId = args[++i];
        break;
      case '--no-validate':
        result.validate = false;
        break;
      case '--output':
        result.output = args[++i];
        break;
      case '--help':
      case '-h':
        result.command = 'help';
        break;
    }
  }

  return result;
}

// Main CLI
if (require.main === module) {
  const args = parseArgs(process.argv.slice(2));
  let result;

  switch (args.command) {
    case 'help':
      printUsage();
      process.exit(0);

    case 'detect':
      result = detectLatestPlan({ projectId: args.projectId });
      // Exit with 0 even if no plan found (valid result)
      if (!result.success && result.error === 'PLAN-NOT-FOUND') {
        break; // Keep result but exit 0
      }
      break;

    case 'validate':
      if (!args.path) {
        result = { success: false, error: 'MISSING_PATH', message: '--path required for validate' };
      } else {
        result = validatePlan(args.path);
      }
      break;

    case 'resolve':
      result = resolvePlan({
        planPath: args.path,
        projectId: args.projectId,
        validate: args.validate
      });
      break;

    default:
      // Default: resolve
      result = resolvePlan({
        planPath: args.path,
        projectId: args.projectId,
        validate: args.validate
      });
  }

  if (args.output === 'json') {
    console.log(JSON.stringify(result, null, 2));
  } else {
    if (result.success === false || result.valid === false) {
      console.log(`[ERROR] ${result.error || 'FAILED'}`);
      if (result.message) console.log(`  Message: ${result.message}`);
      if (result.errors) result.errors.forEach(e => console.log(`  - ${e}`));
    } else {
      console.log(`[OK] Plan resolved: ${result.plan_path}`);
      console.log(`  Type: ${result.plan_type}`);
      if (result.project_id) console.log(`  Project: ${result.project_id}`);
    }
  }

  // Special case: PLAN-NOT-FOUND is not an error for detect (it's a valid result)
  const isNotFoundError = result.error === 'PLAN-NOT-FOUND' && args.command === 'detect';
  process.exit((result.success === false || result.valid === false) && !isNotFoundError ? 1 : 0);
}

module.exports = {
  detectLatestPlan,
  validatePlan,
  resolvePlan,
  countSubphases
};
