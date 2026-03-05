#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ Complexity Analyzer v2.0
 * Deep analysis of PRD specs for plan generation
 *
 * CRITICAL: This determines phase/subphase structure - must be accurate
 */

const fs = require('fs');
const { readJson } = require('../shared/file-utils');

// Thresholds for complexity levels
const THRESHOLDS = {
  trivial: 10,
  minimal: 20,
  low: 40,
  medium: 60,
  high: 80
};

/**
 * @owner mais_tech_one
 * Load and validate PRD spec
 */
function loadSpec(specPath) {
  if (!fs.existsSync(specPath)) {
    throw new Error(`Spec not found: ${specPath}`);
  }

  const data = readJson(specPath);

  // Validate required fields for MAIS+ PRD spec
  const required = ['metadata', 'objective', 'useCases', 'architecture'];
  const missing = required.filter(f => !data[f]);

  if (missing.length > 0) {
    throw new Error(`Invalid spec - missing: ${missing.join(', ')}`);
  }

  // Verify it's a MAIS+ PRD spec
  if (!data.metadata?.project_id?.match(/^[a-z]+-[a-z0-9-]+-[0-9]{4}$/)) {
    throw new Error('Not a valid MAIS+ PRD spec (invalid project_id format)');
  }

  return data;
}

/**
 * @owner mais_tech_one
 * Use Case Complexity Analysis (30% weight)
 *
 * Factors:
 * - Number of use cases by priority
 * - Flow complexity (steps, branches, actors)
 * - Pre/post conditions presence
 */
function analyzeUseCases(spec) {
  let score = 0;
  const details = {};

  const core = spec.useCases?.CORE || [];
  const nice = spec.useCases?.NICE || [];
  const stretch = spec.useCases?.STRETCH || [];

  details.coreCount = core.length;
  details.niceCount = nice.length;
  details.stretchCount = stretch.length;

  // Base score by use case type
  score += core.length * 6;  // CORE is most important
  score += nice.length * 3;
  score += stretch.length * 1;

  // Flow complexity
  const allFlows = [...core, ...nice];
  const avgFlowLength = allFlows.length > 0
    ? allFlows.reduce((sum, uc) => sum + (uc.flow?.length || 0), 0) / allFlows.length
    : 0;

  details.avgFlowLength = Math.round(avgFlowLength * 10) / 10;

  // Long flows indicate complexity
  if (avgFlowLength > 6) score += 5;
  if (avgFlowLength > 10) score += 8;
  if (avgFlowLength > 15) score += 10;

  // Multiple actors indicate complexity
  const actors = new Set(allFlows.map(uc => uc.actor).filter(Boolean));
  details.uniqueActors = actors.size;
  if (actors.size > 2) score += actors.size * 2;

  // Pre/post conditions indicate thorough design (more work)
  const withPrecond = allFlows.filter(uc => uc.precond).length;
  const withPostcond = allFlows.filter(uc => uc.postcond).length;
  details.withPrecond = withPrecond;
  details.withPostcond = withPostcond;
  if (withPrecond + withPostcond > allFlows.length) score += 3;

  return { score: Math.min(score, 30), details };
}

/**
 * @owner mais_tech_one
 * Architecture Complexity Analysis (25% weight)
 *
 * Factors:
 * - Module count and relationships
 * - Pattern complexity
 * - API surface area
 */
function analyzeArchitecture(spec) {
  let score = 0;
  const details = {};

  const modules = spec.architecture?.modules || [];
  const pattern = spec.architecture?.pattern || {};
  const api = spec.contracts?.api || [];

  details.moduleCount = modules.length;
  details.apiEndpointCount = api.length;

  // Module complexity
  score += modules.length * 4;

  // Modules with dependencies
  const modulesWithDeps = modules.filter(m => m.dependencies?.length > 0).length;
  details.modulesWithDependencies = modulesWithDeps;
  if (modulesWithDeps > 3) score += 5;

  // Pattern complexity indicators
  const backendPattern = (pattern.backend || '').toLowerCase();

  if (backendPattern.includes('microservice')) {
    score += 12;
    details.microservices = true;
  }
  if (backendPattern.includes('serverless')) {
    score += 8;
    details.serverless = true;
  }
  if (backendPattern.includes('monolith')) {
    score += 2;
    details.monolith = true;
  }

  // State management complexity
  const statePattern = (pattern.state || '').toLowerCase();
  if (statePattern.includes('redux') || statePattern.includes('complex')) {
    score += 6;
    details.complexState = true;
  }
  if (statePattern.includes('context') || statePattern.includes('simple')) {
    score += 2;
  }

  // API surface
  score += Math.min(api.length, 20); // Cap at 20 points

  return { score: Math.min(score, 25), details };
}

/**
 * @owner mais_tech_one
 * Stack Complexity Analysis (20% weight)
 *
 * Factors:
 * - Number of technologies
 * - Multi-platform targets
 * - Technology interaction complexity
 */
function analyzeStack(spec) {
  let score = 0;
  const details = {};

  const stack = spec.metadata?.stack || [];
  const uniqueStacks = [...new Set(stack.map(s => s.toLowerCase()))];

  details.technologies = uniqueStacks;
  details.techCount = uniqueStacks.length;

  // Base score for technology count
  score += uniqueStacks.length * 3;

  // Categorize stacks
  const categories = {
    frontend: ['react', 'vue', 'angular', 'svelte', 'astro', 'html5', 'nextjs', 'nuxt'],
    backend: ['nodejs', 'python', 'java', 'go', 'rust', 'php', 'dotnet', 'ruby'],
    mobile: ['react-native', 'flutter', 'swift', 'kotlin', 'capacitor', 'ionic'],
    database: ['postgresql', 'mysql', 'mongodb', 'redis', 'sqlite', 'cassandra'],
    cloud: ['aws', 'azure', 'gcp', 'vercel', 'netlify', 'cloudflare']
  };

  const present = {};
  for (const [cat, techs] of Object.entries(categories)) {
    present[cat] = uniqueStacks.filter(t => techs.includes(t));
    if (present[cat].length > 0) details[`${cat}Stack`] = present[cat];
  }

  // Multi-category complexity
  const activeCategories = Object.values(present).filter(c => c.length > 0).length;
  details.activeCategories = activeCategories;

  if (activeCategories >= 4) score += 8;
  else if (activeCategories >= 3) score += 5;
  else if (activeCategories >= 2) score += 2;

  // Specific combinations that add complexity
  if (present.frontend.length > 0 && present.backend.length > 0) {
    score += 3;
    details.fullstack = true;
  }
  if (present.mobile.length > 0 && present.frontend.length > 0) {
    score += 5;
    details.multiPlatform = true;
  }
  if (present.database.length > 1) {
    score += 4;
    details.multiDatabase = true;
  }

  return { score: Math.min(score, 20), details };
}

/**
 * @owner mais_tech_one
 * Integration Complexity Analysis (15% weight)
 *
 * Factors:
 * - External services
 * - Authentication/authorization
 * - Real-time features
 * - Third-party APIs
 */
function analyzeIntegration(spec) {
  let score = 0;
  const details = {};

  const allText = JSON.stringify(spec).toLowerCase();

  // Authentication complexity
  const authIndicators = ['auth', 'oauth', 'jwt', 'session', 'login', 'password'];
  const authFound = authIndicators.filter(i => allText.includes(i)).length;
  if (authFound > 0) {
    score += Math.min(authFound * 2, 6);
    details.authentication = true;
  }

  // Real-time features
  if (allText.includes('websocket') || allText.includes('real-time') || allText.includes('socket')) {
    score += 5;
    details.realtime = true;
  }

  // External services detection
  const externalServices = [
    'stripe', 'paypal', 'braintree',           // Payments
    'twilio', 'sendgrid', 'mailgun',           // Communications
    'firebase', 'supabase',                    // BaaS
    's3', 'cloudfront', 'cdn',                 // Storage/CDN
    'elasticsearch', 'algolia',                // Search
    'redis', 'rabbitmq', 'kafka',              // Messaging
    'graphql',                                 // API style
    'openai', 'anthropic', 'claude'            // AI
  ];

  const foundServices = externalServices.filter(s => allText.includes(s));
  score += Math.min(foundServices.length * 2, 8);
  details.externalServices = foundServices;

  return { score: Math.min(score, 15), details };
}

/**
 * @owner mais_tech_one
 * Data Complexity Analysis (10% weight)
 *
 * Factors:
 * - Entity count
 * - Relationship complexity
 * - Migration needs
 * - Data volume indicators
 */
function analyzeData(spec) {
  let score = 0;
  const details = {};

  const entities = spec.contracts?.data || [];

  details.entityCount = entities.length;
  score += entities.length * 2;

  // Relationship complexity
  const withRelations = entities.filter(e => e.relations?.length > 0);
  const totalRelations = withRelations.reduce((sum, e) => sum + e.relations.length, 0);

  details.entitiesWithRelations = withRelations.length;
  details.totalRelations = totalRelations;

  if (totalRelations > 5) score += 4;
  else if (totalRelations > 2) score += 2;

  // Complex relationship types
  const allText = JSON.stringify(spec);
  if (allText.includes('many-to-many')) {
    score += 2;
    details.manyToMany = true;
  }

  // Migration/schema indicators
  if (allText.toLowerCase().includes('migration')) {
    score += 2;
    details.migrations = true;
  }

  return { score: Math.min(score, 10), details };
}

/**
 * @owner mais_tech_one
 * Determine plan structure based on complexity
 */
function determinePlanStructure(totalScore, spec) {
  const coreUseCases = spec.useCases?.CORE?.length || 0;
  const niceUseCases = spec.useCases?.NICE?.length || 0;

  let level, phases = {}, subphases, adjustments;

  // Determine level
  if (totalScore <= THRESHOLDS.trivial) {
    level = 'trivial';
  } else if (totalScore <= THRESHOLDS.minimal) {
    level = 'minimal';
  } else if (totalScore <= THRESHOLDS.low) {
    level = 'low';
  } else if (totalScore <= THRESHOLDS.medium) {
    level = 'medium';
  } else if (totalScore <= THRESHOLDS.high) {
    level = 'high';
  } else {
    level = 'maximum';
  }

  // Base phase definitions
  const basePhases = {
    SKELETON: { name: 'Skeleton', weight: 20, base: 2 },
    CORE: { name: 'Core', weight: 20, base: Math.max(2, coreUseCases) },
    NICE: { name: 'Nice To Have', weight: 15, base: Math.max(1, niceUseCases) },
    QA: { name: 'QA', weight: 10, base: 2 },
    PRERELEASE: { name: 'Pre-release', weight: 5, base: 1 },
    HARDENING: { name: 'Hardening', weight: 15, base: 1 },
    FINALQA: { name: 'Final QA', weight: 15, base: 2 }
  };

  // Adjust structure based on level
  adjustments = [];

  switch (level) {
    case 'trivial':
      // Minimal: Skeleton + Core (with QA merged)
      phases = {
        SKELETON: { ...basePhases.SKELETON, subphases: 2 },
        CORE: { ...basePhases.CORE, subphases: Math.max(2, coreUseCases), mergedQA: true }
      };
      adjustments.push('Reduced to 2 phases: Skeleton + Core+QA (trivial project)');
      adjustments.push('No Nice To Have, Hardening, or Pre-release needed');
      break;

    case 'minimal':
      // 4 phases: skip Nice, Hardening, PreRelease
      phases = {
        SKELETON: { ...basePhases.SKELETON, subphases: 2 },
        CORE: { ...basePhases.CORE, subphases: Math.max(2, coreUseCases) },
        QA: { ...basePhases.QA, subphases: 2 },
        FINALQA: { ...basePhases.FINALQA, subphases: 2 }
      };
      adjustments.push('Skipped: Nice To Have, Pre-release, Hardening (low complexity)');
      break;

    case 'low':
      // All 7 phases, minimal subphases
      for (const [id, phase] of Object.entries(basePhases)) {
        phases[id] = { ...phase, subphases: phase.base };
      }
      break;

    case 'medium':
      // All 7 phases, moderate subphases
      for (const [id, phase] of Object.entries(basePhases)) {
        phases[id] = { ...phase, subphases: Math.min(phase.base * 2, 10) };
      }
      break;

    case 'high':
      // All 7 phases, detailed subphases
      for (const [id, phase] of Object.entries(basePhases)) {
        phases[id] = { ...phase, subphases: Math.min(phase.base * 3, 12) };
      }
      break;

    case 'maximum':
      // All 7 phases, maximum detail
      for (const [id, phase] of Object.entries(basePhases)) {
        phases[id] = { ...phase, subphases: Math.min(phase.base * 4, 15) };
      }
      break;
  }

  // Calculate total subphases
  subphases = Object.values(phases).reduce((sum, p) => sum + p.subphases, 0);

  return { level, phases, subphases, adjustments };
}

/**
 * @owner mais_tech_one
 * Main analysis function
 */
function analyze(specPath, output = 'json') {
  // Load and validate
  const spec = loadSpec(specPath);

  // Analyze each dimension
  const useCase = analyzeUseCases(spec);
  const architecture = analyzeArchitecture(spec);
  const stack = analyzeStack(spec);
  const integration = analyzeIntegration(spec);
  const data = analyzeData(spec);

  // Calculate weighted total
  const totalScore = Math.round(
    useCase.score +
    architecture.score +
    stack.score +
    integration.score +
    data.score
  );

  // Get breakdown for plan structure
  const breakdown = {
    useCase: useCase.details,
    architecture: architecture.details,
    stack: stack.details,
    integration: integration.details,
    data: data.details
  };

  // Determine plan structure
  const planStructure = determinePlanStructure(totalScore, spec);

  const result = {
    project_id: spec.metadata.project_id,
    spec_path: specPath,
    spec_validated: true,
    complexity: {
      score: totalScore,
      level: planStructure.level,
      breakdown: {
        use_case: useCase.score,
        architecture: architecture.score,
        stack: stack.score,
        integration: integration.score,
        data: data.score
      },
      details: breakdown
    },
    plan_structure: {
      phase_count: Object.keys(planStructure.phases).length,
      total_subphases: planStructure.subphases,
      phases: planStructure.phases,
      adjustments: planStructure.adjustments
    },
    thresholds: THRESHOLDS
  };

  if (output === 'text') {
    console.log(`
========================================
MAIS+ Complexity Analyzer v2.0
========================================
Project: ${result.project_id}
Spec: VALIDATED

SCORE: ${totalScore}/100 (${planStructure.level.toUpperCase()})
----------------------------------------
Use Cases:     ${useCase.score}/30
Architecture:  ${architecture.score}/25
Stack:         ${stack.score}/20
Integration:   ${integration.score}/15
Data:          ${data.score}/10
----------------------------------------

PLAN STRUCTURE:
  Phases: ${Object.keys(planStructure.phases).length}
  Subphases: ${planStructure.subphases}

${Object.entries(planStructure.phases).map(([id, p]) =>
  `  ${p.name}: ${p.subphases} subphases (${p.weight}%)`
).join('\n')}

${planStructure.adjustments.length > 0 ?
  'ADJUSTMENTS:\n' + planStructure.adjustments.map(a => `  - ${a}`).join('\n') : ''}

========================================
`);
  } else {
    console.log(JSON.stringify(result, null, 2));
  }

  return result;
}

// CLI
const args = process.argv.slice(2);

if (args.includes('--help') || args.length === 0) {
  console.log(`
MAIS+ Complexity Analyzer v2.0

Usage:
  node complexity-analyzer.js --spec path/to/spec.json [--output json|text]

Critical for mais_plan_creator - determines phase/subphase structure.
`);
  process.exit(0);
}

const specIndex = args.indexOf('--spec');
const outputIndex = args.indexOf('--output');

if (specIndex === -1 || !args[specIndex + 1]) {
  console.error('ERROR: --spec path required');
  process.exit(1);
}

try {
  analyze(args[specIndex + 1], args[outputIndex + 1] || 'json');
} catch (e) {
  console.error(`ERROR: ${e.message}`);
  process.exit(1);
}
