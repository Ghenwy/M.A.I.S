/**
 * @owner mais_tech_excell
 * MAIS+ Compatibility Bridge
 * Validates and transforms data between PRD -> Plan -> Executor
 *
 * Eliminates validation duplication and provides early error detection
 *
 * @version 1.0.0
 * @license MIT
 */

const { readJson, fileExists } = require('./file-utils');
const { calculateMinimumSubphases, getMinimumSubphasesRuleText } = require('./minimum-subphases');

/**
 * @owner mais_tech_excell
 * Calculate compatibility score between source and target
 *
 * @param {string} source - Source type ('prd' | 'plan')
 * @param {string} target - Target type ('plan' | 'executor')
 * @param {Object} data - Source data
 * @returns {number} Score 0-100
 */
function calculateCompatibilityScore(source, target, data) {
  let score = 0;
  let maxScore = 0;

  // PRD -> Plan validation
  if (source === 'prd' && target === 'plan') {
    maxScore = 100;

    // Metadata (30 points)
    if (data.metadata) {
      if (data.metadata.project_id) score += 10;
      if (data.metadata.scope) score += 10;
      if (data.metadata.stack) score += 10;
    }

    // Content (50 points)
    if (data.useCases && data.useCases.CORE) score += 20;
    if (data.architecture) {
      if (data.architecture.pattern) score += 15;
      if (data.architecture.modules) score += 15;
    }

    // QA & Constraints (20 points)
    if (data.qa || data.constraints || data.cleanCode) score += 20;

    return Math.min(score, maxScore);
  }

  // Plan -> Executor validation
  if (source === 'plan' && target === 'executor') {
    maxScore = 100;

    // Metadata (20 points)
    if (data.metadata && data.metadata.project_id) score += 20;

    // Phases (40 points)
    if (data.phases && Array.isArray(data.phases)) {
      score += 10; // Has phases

      if (data.phases.length >= 4) score += 10; // Minimum phases

      let totalSubphases = 0;
      for (const phase of data.phases) {
        totalSubphases += (phase.subphases || []).length;
      }

      const minimumSubphases = calculateMinimumSubphases(totalSubphases, { capToTotal: false });
      if (totalSubphases >= minimumSubphases) score += 20; // Dynamic minimum threshold
    }

    // Dependency Graph (30 points)
    if (data.dependency_graph) {
      if (data.dependency_graph.execution_order) score += 20;
      if (data.dependency_graph.parallel_groups) score += 10;
    }

    // Subphase Quality (10 points)
    let validSubphases = 0;
    let totalSubphases = 0;
    for (const phase of data.phases || []) {
      for (const sp of phase.subphases || []) {
        totalSubphases++;
        if (sp.id && sp.name && sp.objective && sp.assigned_agent && sp.dod) {
          validSubphases++;
        }
      }
    }
    if (totalSubphases > 0) {
      score += Math.round((validSubphases / totalSubphases) * 10);
    }

    return Math.min(score, maxScore);
  }

  return 0;
}

/**
 * @owner mais_tech_excell
 * Validate PRD compatibility with Plan Creator
 *
 * @param {string} prdPath - Path to PRD spec file
 * @returns {Object} Validation result
 */
function validatePRDtoPlan(prdPath) {
  if (!fileExists(prdPath)) {
    return {
      valid: false,
      errors: ['PRD file not found'],
      warnings: [],
      score: 0,
      required_for: ['plan_creator']
    };
  }

  let prdData;
  try {
    prdData = readJson(prdPath);
  } catch (e) {
    return {
      valid: false,
      errors: [`Failed to parse PRD: ${e.message}`],
      warnings: [],
      score: 0,
      required_for: ['plan_creator']
    };
  }

  const errors = [];
  const warnings = [];

  // Required fields
  if (!prdData.metadata?.project_id) errors.push('Missing: project_id');
  if (!prdData.metadata?.scope) errors.push('Missing: scope');
  if (!prdData.metadata?.stack) errors.push('Missing: stack');

  if (!prdData.useCases) errors.push('Missing: useCases');
  else if (!prdData.useCases.CORE) warnings.push('No CORE use cases defined');

  if (!prdData.architecture) errors.push('Missing: architecture');
  else {
    if (!prdData.architecture.pattern) warnings.push('No architecture pattern specified');
    if (!prdData.architecture.modules) warnings.push('No architecture modules specified');
  }

  // Optional but recommended
  if (!prdData.qa?.gates) warnings.push('No QA gates defined (will use defaults)');
  if (!prdData.contracts) warnings.push('No contracts defined');

  const score = calculateCompatibilityScore('prd', 'plan', prdData);

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    score,
    required_for: ['plan_creator'],
    compatible: score >= 80
  };
}

/**
 * @owner mais_tech_excell
 * Validate Plan compatibility with Executor
 *
 * @param {string} planPath - Path to Plan file
 * @returns {Object} Validation result
 */
function validatePlanToExecutor(planPath) {
  if (!fileExists(planPath)) {
    return {
      valid: false,
      errors: ['Plan file not found'],
      warnings: [],
      score: 0,
      required_for: ['executor', 'dev_team']
    };
  }

  let planData;
  try {
    planData = readJson(planPath);
  } catch (e) {
    return {
      valid: false,
      errors: [`Failed to parse Plan: ${e.message}`],
      warnings: [],
      score: 0,
      required_for: ['executor', 'dev_team']
    };
  }

  const errors = [];
  const warnings = [];

  // Required fields
  if (!planData.metadata?.project_id) errors.push('Missing: project_id');
  if (!planData.phases) errors.push('Missing: phases');
  if (!planData.dependency_graph) errors.push('Missing: dependency_graph');

  // Phase validation
  if (planData.phases) {
    if (planData.phases.length < 4) errors.push(`Only ${planData.phases.length} phases (minimum 4)`);

    let totalSubphases = 0;
    for (const phase of planData.phases) {
      totalSubphases += (phase.subphases || []).length;
    }

    const minimumSubphases = calculateMinimumSubphases(totalSubphases, { capToTotal: false });
    if (totalSubphases < minimumSubphases) {
      errors.push(`Only ${totalSubphases} subphases (minimum ${minimumSubphases}, rule: ${getMinimumSubphasesRuleText()})`);
    }
  }

  // Dependency graph validation
  if (planData.dependency_graph) {
    if (!planData.dependency_graph.execution_order) errors.push('Missing: execution_order');
    else if (planData.dependency_graph.execution_order.length === 0) warnings.push('Empty execution_order');
  } else {
    warnings.push('No dependency graph (executor will fail)');
  }

  // Agent assignment validation
  for (const phase of planData.phases || []) {
    for (const sp of phase.subphases || []) {
      if (!sp.assigned_agent) {
        warnings.push(`Subphase ${sp.id || '?'} missing assigned_agent`);
      }
    }
  }

  const score = calculateCompatibilityScore('plan', 'executor', planData);

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    score,
    required_for: ['executor', 'dev_team'],
    compatible: score >= 75
  };
}

/**
 * @owner mais_tech_excell
 * Main validation function
 *
 * @param {string} source - 'prd' | 'plan'
 * @param {string} target - 'plan' | 'executor'
 * @param {string} dataPath - Path to source data
 * @returns {Object} Validation result
 */
async function validateCompatibility(source, target, dataPath) {
  if (source === 'prd' && target === 'plan') {
    return validatePRDtoPlan(dataPath);
  }

  if (source === 'plan' && target === 'executor') {
    return validatePlanToExecutor(dataPath);
  }

  return {
    valid: false,
    errors: [`Unknown transformation: ${source} -> ${target}`],
    warnings: [],
    score: 0,
    compatible: false
  };
}

/**
 * @owner mais_tech_excell
 * CLI entry point
 */
async function main() {
  const args = process.argv.slice(2);

  let source = null;
  let target = null;
  let dataPath = null;
  let outputFormat = 'text';

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--source') source = args[++i];
    else if (args[i] === '--target') target = args[++i];
    else if (args[i] === '--path') dataPath = args[++i];
    else if (args[i] === '--output') outputFormat = args[++i];
  }

  if (!source || !target || !dataPath) {
    console.error('Usage: node compatibility-bridge.js --source <prd|plan> --target <plan|executor> --path <spec.json> [--output text|json]');
    process.exit(1);
  }

  const result = await validateCompatibility(source, target, dataPath);

  if (outputFormat === 'json') {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log('=== COMPATIBILITY VALIDATION ===');
    console.log(`Source: ${source.toUpperCase()}`);
    console.log(`Target: ${target.toUpperCase()}`);
    console.log(`Path: ${dataPath}`);
    console.log(`Valid: ${result.valid ? 'YES' : 'NO'}`);
    console.log(`Compatible: ${result.compatible ? 'YES' : 'NO'}`);
    console.log(`Score: ${result.score}/100`);

    if (result.errors.length > 0) {
      console.log('\nErrors:');
      result.errors.forEach(e => console.log(`  - ${e}`));
    }

    if (result.warnings.length > 0) {
      console.log('\nWarnings:');
      result.warnings.forEach(w => console.log(`  - ${w}`));
    }

    if (result.required_for) {
      console.log(`\nRequired for: ${result.required_for.join(', ')}`);
    }

    console.log(`\nStatus: ${result.compatible ? 'COMPATIBLE' : 'NOT COMPATIBLE'}`);
  }

  process.exit(result.valid ? 0 : 1);
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  validateCompatibility,
  validatePRDtoPlan,
  validatePlanToExecutor,
  calculateCompatibilityScore
};
