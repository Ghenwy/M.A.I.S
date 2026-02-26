/**
 * Cascade v2.0 - Config Validator
 *
 * Validates cascade-config.js syntax and file paths.
 *
 * @created 2026-02-16
 * @author Montse MAIS+ Agent
 * @version 2.0
 */

const fs = require('fs');
const path = require('path');
const { CASCADE_CONFIG } = require('./cascade-config.js');

// Line count limits
const LINE_LIMITS = { sot: 200 };
const DEFAULT_LINE_LIMIT = 150;

/**
 * Find project root by walking up from __dirname looking for .claude/CLAUDE.md
 */
function findProjectRoot() {
  let dir = __dirname;
  for (let i = 0; i < 10; i++) {
    const candidate = path.join(dir, '.claude', 'CLAUDE.md');
    if (fs.existsSync(candidate)) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return process.cwd();
}

/**
 * Validate config structure and file existence
 */
function validateConfig(config) {
  const errors = [];
  const warnings = [];

  // Check modules structure
  if (!config.modules) {
    errors.push('Missing "modules" section');
  } else if (Object.keys(config.modules).length === 0) {
    errors.push('"modules" section is empty');
  } else {
    for (const [key, module] of Object.entries(config.modules)) {
      if (!module.path) {
        errors.push(`Module ${key}: missing "path"`);
      }
      if (!module.description) {
        warnings.push(`Module ${key}: missing "description"`);
      }
      if (!module.priority) {
        warnings.push(`Module ${key}: missing "priority"`);
      }
    }
  }

  // Check scenarios structure
  if (!config.scenarios) {
    errors.push('Missing "scenarios" section');
  } else if (Object.keys(config.scenarios).length === 0) {
    errors.push('"scenarios" section is empty');
  } else {
    for (const [key, scenario] of Object.entries(config.scenarios)) {
      if (!scenario.read || !Array.isArray(scenario.read)) {
        errors.push(`Scenario ${key}: missing or invalid "read" array`);
      } else if (scenario.read.length === 0) {
        warnings.push(`Scenario ${key}: "read" array is empty`);
      }

      // Check if referenced modules exist
      if (scenario.read) {
        for (const moduleKey of scenario.read) {
          if (config.modules && !config.modules[moduleKey]) {
            errors.push(`Scenario ${key}: references unknown module "${moduleKey}"`);
          }
        }
      }
    }
  }

  // Check file existence and line counts
  const projectRoot = findProjectRoot();
  if (config.modules) {
    for (const [key, module] of Object.entries(config.modules)) {
      if (module.path) {
        const fullPath = path.resolve(projectRoot, module.path);
        if (!fs.existsSync(fullPath)) {
          errors.push(`Module ${key}: file not found: ${module.path}`);
        } else if (module.path.endsWith('.md')) {
          const lines = fs.readFileSync(fullPath, 'utf8').split('\n').length;
          const limit = LINE_LIMITS[key] || DEFAULT_LINE_LIMIT;
          if (lines > limit) {
            warnings.push(`Module ${key}: ${lines} lines exceeds ${limit}-line limit`);
          }
        }
      }
    }
  }

  // Check cache config
  if (config.cache) {
    if (!config.cache.file) {
      warnings.push('Cache config: missing "file" path');
    }
    if (!config.cache.ttl_by_scenario || Object.keys(config.cache.ttl_by_scenario).length === 0) {
      warnings.push('Cache config: missing or empty "ttl_by_scenario"');
    }
  }

  return { errors, warnings };
}

/**
 * Validate and print results
 */
function validateAndReport(config) {
  console.log('========================================');
  console.log('  CASCADE v2.0 - Config Validator');
  console.log('========================================\n');

  const { errors, warnings } = validateConfig(config);

  // Report modules
  console.log('MODULES:');
  const moduleCount = config.modules ? Object.keys(config.modules).length : 0;
  console.log(`  Count: ${moduleCount}`);
  if (config.modules) {
    for (const [key, mod] of Object.entries(config.modules)) {
      const fullPath = path.resolve(findProjectRoot(), mod.path);
      const exists = fs.existsSync(fullPath);
      let lineInfo = '';
      if (exists && mod.path.endsWith('.md')) {
        const lines = fs.readFileSync(fullPath, 'utf8').split('\n').length;
        const limit = LINE_LIMITS[key] || DEFAULT_LINE_LIMIT;
        lineInfo = ` [${lines}/${limit} lines]`;
      }
      console.log(`  - ${key}: ${exists ? 'OK' : 'MISSING'} (${mod.path})${lineInfo}`);
    }
  }

  // Report scenarios
  console.log('\nSCENARIOS:');
  const scenarioCount = config.scenarios ? Object.keys(config.scenarios).length : 0;
  console.log(`  Count: ${scenarioCount}`);
  if (config.scenarios) {
    for (const [key, scenario] of Object.entries(config.scenarios)) {
      console.log(`  - ${key}: reads ${scenario.read?.length || 0} modules`);
    }
  }

  // Report cache
  console.log('\nCACHE:');
  if (config.cache) {
    console.log(`  File: ${config.cache.file || 'not set'}`);
    console.log(`  TTL scenarios: ${config.cache.ttl_by_scenario ? Object.keys(config.cache.ttl_by_scenario).length : 0}`);
  } else {
    console.log('  Not configured');
  }

  // Report results
  console.log('\n========================================');
  console.log('  VALIDATION RESULTS');
  console.log('========================================');

  if (errors.length === 0 && warnings.length === 0) {
    console.log('\nStatus: VALID\n');
    return true;
  }

  if (errors.length > 0) {
    console.log('\nERRORS:');
    errors.forEach(e => console.log(`  [X] ${e}`));
  }

  if (warnings.length > 0) {
    console.log('\nWARNINGS:');
    warnings.forEach(w => console.log(`  [!] ${w}`));
  }

  console.log(`\nStatus: ${errors.length > 0 ? 'INVALID' : 'VALID (with warnings)'}\n`);

  return errors.length === 0;
}

// CLI
if (require.main === module) {
  const valid = validateAndReport(CASCADE_CONFIG);
  process.exit(valid ? 0 : 1);
}

module.exports = { validateConfig, validateAndReport };
