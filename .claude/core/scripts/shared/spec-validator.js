/**
 * @owner mais_tech_excell
 * MAIS+ Spec Validator
 * Unified validation for PRD and Plan specs
 *
 * Eliminates ~40 lines of duplication in commands
 *
 * @version 1.0.0
 * @license MIT
 */

const { readJson, fileExists } = require('./file-utils');
const { calculateMinimumSubphases, getMinimumSubphasesRuleText } = require('./minimum-subphases');

/**
 * @owner mais_tech_excell
 * Scoring rules for PRD specs (extracted for CCN reduction)
 */
const PRD_SCORING_RULES = [
  { check: s => s.metadata?.project_id, points: 5 },
  { check: s => s.metadata?.scope, points: 5 },
  { check: s => s.metadata?.stack, points: 5 },
  { check: s => s.metadata?.version, points: 5 },
  { check: s => s.objective?.what, points: 5 },
  { check: s => s.objective?.why, points: 5 },
  { check: s => s.objective?.deliverables, points: 5 },
  { check: s => s.useCases?.CORE, points: 10 },
  { check: s => s.useCases?.NICE || s.useCases?.STRETCH, points: 10 },
  { check: s => s.architecture?.pattern, points: 10 },
  { check: s => s.architecture?.modules, points: 10 },
  { check: s => s.qa, points: 5 },
  { check: s => s.cleanCode, points: 5 },
  { check: s => s.constraints, points: 5 },
  { check: s => s.contracts, points: 10 },
];

/**
 * @owner mais_tech_excell
 * Scoring rules for Plan specs (extracted for CCN reduction)
 */
const PLAN_SCORING_RULES = [
  { check: s => s.metadata?.project_id, points: 5 },
  { check: s => s.phases?.length > 0, points: 10 },
  { check: s => s.phases?.length >= 4, points: 5 },
  { check: s => s.phases?.every(p => p.subphases?.length > 0), points: 10 },
  { check: s => s.dependency_graph?.execution_order, points: 10 },
  { check: s => s.dependency_graph?.parallel_groups, points: 10 },
];

/**
 * @owner mais_tech_excell
 * Calculate quality score for spec
 *
 * @param {Object} spec - Parsed spec object
 * @param {string} specType - Type of spec (prd or plan)
 * @returns {number} Score 0-100
 */
function calculateScore(spec, specType) {
  let score = 0;
  const maxScore = 100;

  // Apply rules based on type
  const rules = specType === 'prd' ? PRD_SCORING_RULES : PLAN_SCORING_RULES;
  for (const rule of rules) {
    if (rule.check(spec)) {
      score += rule.points;
    }
  }

  // Plan-specific subphase quality scoring
  if (specType === 'plan') {
    let totalSubphases = 0;
    let validSubphases = 0;
    for (const phase of spec.phases || []) {
      for (const sp of phase.subphases || []) {
        totalSubphases++;
        if (sp.id && sp.name && sp.objective && sp.tasks && sp.dod) {
          validSubphases++;
        }
      }
    }
    if (totalSubphases > 0) {
      score += Math.round((validSubphases / totalSubphases) * 20);
    }
  }

  return Math.min(score, maxScore);
}

/**
 * @owner mais_tech_excell
 * Validate PRD spec
 *
 * @param {Object} spec - Parsed PRD spec
 * @returns {Object} Validation result
 */
function validatePRD(spec) {
  const errors = [];
  const warnings = [];

  // Required fields
  if (!spec.metadata?.project_id) errors.push('Missing project_id');
  if (!spec.metadata?.scope) errors.push('Missing scope');
  if (!spec.metadata?.stack) errors.push('Missing stack');

  if (!spec.objective) errors.push('Missing objective');
  if (!spec.useCases) errors.push('Missing useCases');
  if (!spec.architecture) errors.push('Missing architecture');

  // Quality checks
  if (!spec.qa?.gates) warnings.push('No QA gates defined');
  if (!spec.cleanCode) warnings.push('No CleanCode rules specified');
  if (!spec.contracts) warnings.push('No contracts defined');

  // Use case validation
  if (spec.useCases && !spec.useCases.CORE) {
    warnings.push('No CORE use cases defined');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    score: calculateScore(spec, 'prd')
  };
}

/**
 * @owner mais_tech_excell
 * Validate plan structure and phases (extracted helper)
 */
function validatePlanStructure(spec, errors, warnings) {
  if (!spec.phases) {
    errors.push('Missing phases');
    return 0;
  }

  if (spec.phases.length < 4) {
    errors.push(`Only ${spec.phases.length} phases (minimum 4)`);
  }

  let totalSubphases = 0;
  for (const phase of spec.phases) {
    if (!phase.phase) errors.push(`Phase missing 'phase' field`);
    if (!phase.subphases) warnings.push(`Phase ${phase.phase || '?'} has no subphases`);
    totalSubphases += phase.subphases?.length || 0;
  }

  const minimumSubphases = calculateMinimumSubphases(totalSubphases, { capToTotal: false });
  if (totalSubphases < minimumSubphases) {
    errors.push(`Only ${totalSubphases} subphases (minimum ${minimumSubphases}, rule: ${getMinimumSubphasesRuleText()})`);
  }

  return totalSubphases;
}

/**
 * @owner mais_tech_excell
 * Validate subphases quality (extracted helper)
 */
function validatePlanSubphases(spec, errors, warnings) {
  for (const phase of spec.phases || []) {
    for (const sp of phase.subphases || []) {
      if (!sp.id) warnings.push(`Subphase missing id in ${phase.phase}`);
      if (!sp.assigned_agent) warnings.push(`Subphase ${sp.id || '?'} missing assigned_agent`);
      if (!sp.dod || sp.dod.length === 0) errors.push(`Subphase ${sp.id || '?'} has no DoD`);
    }
  }
}

/**
 * @owner mais_tech_excell
 * Validate Plan spec
 *
 * @param {Object} spec - Parsed Plan spec
 * @returns {Object} Validation result
 */
function validatePlan(spec) {
  const errors = [];
  const warnings = [];

  // Required fields
  if (!spec.metadata?.project_id) errors.push('Missing project_id');
  if (!spec.dependency_graph) errors.push('Missing dependency_graph');

  // Phase validation
  validatePlanStructure(spec, errors, warnings);

  // Dependency graph validation
  if (spec.dependency_graph) {
    if (!spec.dependency_graph.execution_order) errors.push('Missing execution_order');
    if (spec.dependency_graph.execution_order?.length === 0) warnings.push('Empty execution_order');
  }

  // Subphase validation
  validatePlanSubphases(spec, errors, warnings);

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    score: calculateScore(spec, 'plan')
  };
}

/**
 * @owner mais_tech_excell
 * Main validation function
 *
 * @param {string} specType - 'prd' | 'plan'
 * @param {string} specPath - Path to spec file
 * @returns {Object} Validation result
 */
async function validateSpec(specType, specPath) {
  if (!fileExists(specPath)) {
    return {
      valid: false,
      errors: [`File not found: ${specPath}`],
      warnings: [],
      score: 0
    };
  }

  try {
    const spec = readJson(specPath);

    if (specType === 'prd') {
      return validatePRD(spec);
    }

    if (specType === 'plan') {
      return validatePlan(spec);
    }

    return {
      valid: false,
      errors: [`Unknown spec type: ${specType}`],
      warnings: [],
      score: 0
    };
  } catch (e) {
    return {
      valid: false,
      errors: [`Failed to parse JSON: ${e.message}`],
      warnings: [],
      score: 0
    };
  }
}

/**
 * @owner mais_tech_excell
 * CLI entry point
 */
async function main() {
  const args = process.argv.slice(2);

  let specType = null;
  let specPath = null;
  let outputFormat = 'text';

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--spec') specType = args[++i];
    else if (args[i] === '--path') specPath = args[++i];
    else if (args[i] === '--output') outputFormat = args[++i];
  }

  if (!specType || !specPath) {
    console.error('Usage: node spec-validator.js --spec <prd|plan> --path <spec.json> [--output text|json]');
    process.exit(1);
  }

  const result = await validateSpec(specType, specPath);

  if (outputFormat === 'json') {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log('=== SPEC VALIDATION ===');
    console.log(`Type: ${specType.toUpperCase()}`);
    console.log(`Path: ${specPath}`);
    console.log(`Valid: ${result.valid ? 'YES' : 'NO'}`);
    console.log(`Score: ${result.score}/100`);

    if (result.errors.length > 0) {
      console.log('\nErrors:');
      result.errors.forEach(e => console.log(`  - ${e}`));
    }

    if (result.warnings.length > 0) {
      console.log('\nWarnings:');
      result.warnings.forEach(w => console.log(`  - ${w}`));
    }

    console.log(`\nStatus: ${result.valid ? 'PASS' : 'FAIL'}`);
  }

  process.exit(result.valid ? 0 : 1);
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  validateSpec,
  validatePRD,
  validatePlan,
  calculateScore
};
