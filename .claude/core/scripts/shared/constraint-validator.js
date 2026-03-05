#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * MAIS+ Framework - Constraint Validator
 *
 * Detects mutually exclusive constraints in PRD specs.
 * F-014 Fix: Prevents contradictory configurations.
 *
 * @created 2026-02-23
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');

// Project root detection
const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');

/**
 * @owner mais_tech_excell
 * Constraint conflict matrix
 * Keys are constraint names, values are arrays of incompatible constraints
 */
const CONFLICT_MATRIX = {
  // Deployment constraints
  'zero_server': {
    name: 'Zero Server (file:// protocol)',
    conflicts: ['es_modules', 'server_side_rendering', 'api_calls', 'websockets'],
    reason: 'file:// protocol cannot use ES modules dynamically, SSR, API calls, or WebSockets'
  },
  'es_modules': {
    name: 'ES Modules (type="module")',
    conflicts: ['zero_server', 'synchronous_scripts'],
    reason: 'ES modules require HTTP server for proper CORS and module resolution'
  },
  'server_side_rendering': {
    name: 'Server-Side Rendering',
    conflicts: ['zero_server', 'static_only'],
    reason: 'SSR requires a server runtime environment'
  },

  // Authentication constraints
  'no_backend': {
    name: 'No Backend',
    conflicts: ['user_authentication', 'database', 'api_endpoints', 'session_management'],
    reason: 'User auth, database, and APIs require backend infrastructure'
  },
  'user_authentication': {
    name: 'User Authentication',
    conflicts: ['no_backend'],
    reason: 'Authentication requires backend services'
  },

  // Data constraints
  'offline_first': {
    name: 'Offline First',
    conflicts: ['real_time_sync', 'cloud_storage_only'],
    reason: 'Offline-first conflicts with real-time sync and cloud-only storage'
  },
  'real_time_sync': {
    name: 'Real-Time Sync',
    conflicts: ['offline_first'],
    reason: 'Real-time sync requires persistent connectivity'
  },

  // Performance constraints
  'minimal_bundle': {
    name: 'Minimal Bundle (<50KB)',
    conflicts: ['heavy_frameworks', 'full_featured_ui'],
    reason: 'Minimal bundle incompatible with heavy frameworks or full-featured UI'
  },
  'heavy_frameworks': {
    name: 'Heavy Frameworks (React+Redux+Router)',
    conflicts: ['minimal_bundle'],
    reason: 'Heavy frameworks increase bundle size significantly'
  },

  // Security constraints
  'public_access': {
    name: 'Public Access (no auth required)',
    conflicts: ['private_data', 'user_roles', 'audit_logging'],
    reason: 'Public access incompatible with private data and role-based access'
  },
  'private_data': {
    name: 'Private/Sensitive Data',
    conflicts: ['public_access', 'no_encryption'],
    reason: 'Private data requires authentication and encryption'
  },

  // Browser constraints
  'legacy_browser_support': {
    name: 'Legacy Browser Support (IE11)',
    conflicts: ['modern_js_features', 'es_modules', 'web_components'],
    reason: 'Legacy browsers do not support modern JS features'
  },
  'modern_js_features': {
    name: 'Modern JS (ES2020+)',
    conflicts: ['legacy_browser_support'],
    reason: 'Modern JS not supported in legacy browsers'
  }
};

/**
 * @owner mais_tech_excell
 * Detect constraints from PRD spec
 * @param {Object} prdSpec - PRD specification object
 * @returns {Array<string>} Detected constraint keys
 */
function detectConstraints(prdSpec) {
  const constraints = [];
  const specStr = JSON.stringify(prdSpec).toLowerCase();

  // Deployment detection
  if (specStr.includes('zero server') || specStr.includes('file://') ||
      specStr.includes('no server') || specStr.includes('static hosting')) {
    constraints.push('zero_server');
  }
  if (specStr.includes('es modules') || specStr.includes('type="module"') ||
      specStr.includes('esm') || specStr.includes('import/export')) {
    constraints.push('es_modules');
  }
  if (specStr.includes('ssr') || specStr.includes('server-side render') ||
      specStr.includes('server side render')) {
    constraints.push('server_side_rendering');
  }

  // Backend detection
  if (specStr.includes('no backend') || specStr.includes('frontend only') ||
      specStr.includes('client-only')) {
    constraints.push('no_backend');
  }
  if (specStr.includes('authentication') || specStr.includes('auth') ||
      specStr.includes('login') || specStr.includes('user account')) {
    constraints.push('user_authentication');
  }

  // Data detection
  if (specStr.includes('offline') || specStr.includes('offline-first') ||
      specStr.includes('work offline')) {
    constraints.push('offline_first');
  }
  if (specStr.includes('real-time') || specStr.includes('realtime') ||
      specStr.includes('live sync') || specStr.includes('websocket')) {
    constraints.push('real_time_sync');
  }

  // Performance detection
  if (specStr.includes('minimal bundle') || specStr.includes('small bundle') ||
      specStr.includes('<50kb') || specStr.includes('lightweight')) {
    constraints.push('minimal_bundle');
  }
  if (specStr.includes('react') && specStr.includes('redux') ||
      specStr.includes('full framework') || specStr.includes('enterprise ui')) {
    constraints.push('heavy_frameworks');
  }

  // Security detection
  if (specStr.includes('public') && !specStr.includes('private') ||
      specStr.includes('no auth') || specStr.includes('anonymous access')) {
    constraints.push('public_access');
  }
  if (specStr.includes('private data') || specStr.includes('sensitive') ||
      specStr.includes('personal information') || specStr.includes('gdpr')) {
    constraints.push('private_data');
  }

  // Browser detection
  if (specStr.includes('ie11') || specStr.includes('internet explorer') ||
      specStr.includes('legacy browser')) {
    constraints.push('legacy_browser_support');
  }
  if (specStr.includes('es2020') || specStr.includes('es2021') ||
      specStr.includes('modern javascript') || specStr.includes('optional chaining')) {
    constraints.push('modern_js_features');
  }

  return [...new Set(constraints)]; // Dedupe
}

/**
 * @owner mais_tech_excell
 * Find conflicts between constraints
 * @param {Array<string>} constraints - Detected constraint keys
 * @returns {Array<Object>} Conflict objects
 */
function findConflicts(constraints) {
  const conflicts = [];

  for (const constraint of constraints) {
    const definition = CONFLICT_MATRIX[constraint];
    if (!definition) continue;

    for (const conflictingConstraint of definition.conflicts) {
      if (constraints.includes(conflictingConstraint)) {
        const conflictDef = CONFLICT_MATRIX[conflictingConstraint];

        // Avoid duplicate pairs
        const existingConflict = conflicts.find(c =>
          (c.constraint1 === constraint && c.constraint2 === conflictingConstraint) ||
          (c.constraint1 === conflictingConstraint && c.constraint2 === constraint)
        );

        if (!existingConflict) {
          conflicts.push({
            constraint1: constraint,
            constraint1_name: definition.name,
            constraint2: conflictingConstraint,
            constraint2_name: conflictDef ? conflictDef.name : conflictingConstraint,
            reason: definition.reason,
            severity: 'high',
            suggestion: `Choose either "${definition.name}" or "${conflictDef ? conflictDef.name : conflictingConstraint}"`
          });
        }
      }
    }
  }

  return conflicts;
}

/**
 * @owner mais_tech_excell
 * Validate PRD spec for constraint conflicts
 * @param {Object} prdSpec - PRD specification object
 * @returns {Object} Validation result
 */
function validateConstraints(prdSpec) {
  const constraints = detectConstraints(prdSpec);
  const conflicts = findConflicts(constraints);

  return {
    valid: conflicts.length === 0,
    constraints_detected: constraints,
    constraints_count: constraints.length,
    conflicts: conflicts,
    conflicts_count: conflicts.length,
    severity: conflicts.length > 0 ? 'fail' : 'pass',
    recommendation: conflicts.length > 0
      ? 'Resolve constraint conflicts before proceeding'
      : 'No constraint conflicts detected'
  };
}

/**
 * @owner mais_tech_excell
 * Validate PRD file from path
 * @param {string} specPath - Path to PRD spec JSON
 * @returns {Object} Validation result with file info
 */
function validateFromFile(specPath) {
  const fullPath = path.isAbsolute(specPath)
    ? specPath
    : path.join(PROJECT_ROOT, specPath);

  if (!fs.existsSync(fullPath)) {
    return {
      success: false,
      error: 'FILE_NOT_FOUND',
      message: `PRD spec not found: ${specPath}`
    };
  }

  try {
    const content = fs.readFileSync(fullPath, 'utf8');
    const prdSpec = JSON.parse(content);
    const validation = validateConstraints(prdSpec);

    return {
      success: true,
      file: path.relative(PROJECT_ROOT, fullPath),
      ...validation,
      validated_at: new Date().toISOString()
    };
  } catch (e) {
    return {
      success: false,
      error: 'PARSE_ERROR',
      message: `Failed to parse PRD spec: ${e.message}`
    };
  }
}

// CLI Interface
function printUsage() {
  console.log(`
MAIS+ Constraint Validator - Detect PRD contradictions

Usage:
  node constraint-validator.js --spec <path> [--output json]
  node constraint-validator.js --detect <json_string>
  node constraint-validator.js --list-constraints

Commands:
  --spec              Validate PRD spec from file path
  --detect            Detect constraints from JSON string
  --list-constraints  List all known constraint definitions

Options:
  --output            Output format: json (default) or text

Exit Codes:
  0 - No conflicts found
  1 - Conflicts found
  2 - Error
`);
}

function listConstraints() {
  console.log('\nKnown Constraint Definitions:\n');
  for (const [key, def] of Object.entries(CONFLICT_MATRIX)) {
    console.log(`  ${key}:`);
    console.log(`    Name: ${def.name}`);
    console.log(`    Conflicts with: ${def.conflicts.join(', ')}`);
    console.log(`    Reason: ${def.reason}`);
    console.log('');
  }
}

function parseArgs(args) {
  const result = {
    command: null,
    specPath: null,
    jsonString: null,
    output: 'json'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    switch (arg) {
      case '--spec':
        result.command = 'validate';
        result.specPath = args[++i];
        break;
      case '--detect':
        result.command = 'detect';
        result.jsonString = args[++i];
        break;
      case '--list-constraints':
        result.command = 'list';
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

    case 'list':
      listConstraints();
      process.exit(0);

    case 'detect':
      if (!args.jsonString) {
        result = { success: false, error: 'MISSING_JSON', message: 'JSON string required for --detect' };
      } else {
        try {
          const spec = JSON.parse(args.jsonString);
          result = {
            success: true,
            ...validateConstraints(spec)
          };
        } catch (e) {
          result = { success: false, error: 'PARSE_ERROR', message: e.message };
        }
      }
      break;

    case 'validate':
    default:
      if (!args.specPath) {
        result = { success: false, error: 'MISSING_SPEC', message: '--spec path required' };
      } else {
        result = validateFromFile(args.specPath);
      }
  }

  if (args.output === 'json') {
    console.log(JSON.stringify(result, null, 2));
  } else {
    if (result.success === false) {
      console.log(`[ERROR] ${result.error}`);
      if (result.message) console.log(`  Message: ${result.message}`);
    } else if (result.valid === false) {
      console.log(`[FAIL] ${result.conflicts_count} constraint conflicts found:`);
      for (const c of result.conflicts) {
        console.log(`  - ${c.constraint1_name} vs ${c.constraint2_name}`);
        console.log(`    Reason: ${c.reason}`);
        console.log(`    Suggestion: ${c.suggestion}`);
      }
    } else {
      console.log(`[PASS] No constraint conflicts detected`);
      console.log(`  Constraints analyzed: ${result.constraints_count}`);
    }
  }

  process.exit(result.success === false ? 2 : (result.valid === false ? 1 : 0));
}

module.exports = {
  validateConstraints,
  validateFromFile,
  detectConstraints,
  findConflicts,
  CONFLICT_MATRIX
};
