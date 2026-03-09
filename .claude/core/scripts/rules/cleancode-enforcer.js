#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * ENFORCE-01: CleanCode Enforcer - Multi-language regex enforcement
 * Extends cleancode-gate.js with anti-pattern detection, load order resolution,
 * quick mode, and standardized validation matrix output.
 *
 * @version 1.0.0
 * Usage:
 *   node cleancode-enforcer.js --profile typescript --all --output json
 *   node cleancode-enforcer.js --profile react --file src/Button.tsx --quick
 *   node cleancode-enforcer.js --auto --output json
 */

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const PROJECT_ROOT = process.cwd();
const CLEANCODE_DIR = path.join(PROJECT_ROOT, '.claude/core/cleanCode');
const FRAMEWORK_LOGS = path.join(PROJECT_ROOT, '.claude/Framework/logs');

// Import yaml-loader if available
let yamlLoader;
try {
  yamlLoader = require('../shared/yaml-loader');
} catch (e) {
  yamlLoader = null;
}

/**
 * Parse CLI arguments
 */
function parseArgs(argv) {
  const args = {
    profile: null,
    auto: false,
    all: false,
    file: null,
    target: null,
    output: 'json',
    quick: false,
    verbose: false,
    help: false
  };

  for (let i = 2; i < argv.length; i++) {
    switch (argv[i]) {
      case '--profile': args.profile = argv[++i]; break;
      case '--auto': args.auto = true; break;
      case '--all': args.all = true; break;
      case '--file': args.file = argv[++i]; break;
      case '--target': args.target = argv[++i]; break;
      case '--output': args.output = argv[++i] || 'json'; break;
      case '--quick': args.quick = true; break;
      case '--verbose': case '-v': args.verbose = true; break;
      case '--help': case '-h': args.help = true; break;
    }
  }
  return args;
}

/**
 * Load profile using yaml-loader or fallback
 */
function loadProfile(profileName) {
  if (yamlLoader) {
    return yamlLoader.loadProfile(profileName);
  }

  const profilePath = path.join(CLEANCODE_DIR, `${profileName}.yaml`);
  if (!fs.existsSync(profilePath)) {
    return null;
  }

  try {
    const content = fs.readFileSync(profilePath, 'utf8');
    return yaml.load(content);
  } catch (e) {
    console.error(`Failed to load profile ${profileName}: ${e.message}`);
    return null;
  }
}

/**
 * Get load order for a profile (resolves inheritance)
 */
function getLoadOrder(profileName, profile) {
  if (profile && profile.relation_to_general && profile.relation_to_general.load_order) {
    return profile.relation_to_general.load_order;
  }
  return ['general', profileName];
}

/**
 * Collect all anti-patterns from load order
 */
function collectAntiPatterns(loadOrder) {
  const allPatterns = [];

  for (const profileName of loadOrder) {
    const profile = loadProfile(profileName);
    if (profile && profile.anti_patterns) {
      for (const ap of profile.anti_patterns) {
        allPatterns.push({
          ...ap,
          sourceProfile: profileName
        });
      }
    }
  }

  return allPatterns;
}

/**
 * Get quick check patterns (security_critical_rules or first 3 patterns)
 */
function getQuickPatterns(loadOrder, profile) {
  // If profile has security_critical_rules defined, use those
  if (profile && profile.security_critical_rules) {
    const allPatterns = collectAntiPatterns(loadOrder);
    return allPatterns.filter(ap =>
      profile.security_critical_rules.includes(ap.id)
    );
  }

  // Otherwise, return first 3 anti-patterns from each profile in load order
  const quickPatterns = [];
  for (const profileName of loadOrder) {
    const p = loadProfile(profileName);
    if (p && p.anti_patterns && p.anti_patterns.length > 0) {
      quickPatterns.push(...p.anti_patterns.slice(0, 3).map(ap => ({
        ...ap,
        sourceProfile: profileName
      })));
    }
  }
  return quickPatterns;
}

/**
 * Detect violations in a file using regex patterns
 */
function detectViolations(filePath, patterns) {
  const violations = [];
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');

  for (const pattern of patterns) {
    if (!pattern.detect || !pattern.detect.patterns) {
      // Skip patterns without regex (heuristics need different handling)
      continue;
    }

    for (const regexStr of pattern.detect.patterns) {
      try {
        const regex = new RegExp(regexStr, 'gm');
        let match;

        while ((match = regex.exec(content)) !== null) {
          // Find line number
          const beforeMatch = content.substring(0, match.index);
          const lineNum = (beforeMatch.match(/\n/g) || []).length + 1;

          violations.push({
            rule_id: pattern.id,
            rule_name: pattern.name,
            file: path.relative(PROJECT_ROOT, filePath),
            line: lineNum,
            severity: pattern.severity?.toUpperCase() || 'MEDIUM',
            message: `${pattern.name} detected`,
            remediation: pattern.remediation || null,
            sourceProfile: pattern.sourceProfile
          });
        }
      } catch (e) {
        // Invalid regex, skip
        if (process.env.DEBUG) {
          console.error(`Invalid regex in ${pattern.id}: ${regexStr}`);
        }
      }
    }
  }

  return violations;
}

/**
 * Generate validation matrix (standardized output)
 */
function generateValidationMatrix(profile, filesScanned, violations, options) {
  const bySeverity = {
    CRITICAL: violations.filter(v => v.severity === 'CRITICAL').length,
    HIGH: violations.filter(v => v.severity === 'HIGH').length,
    MEDIUM: violations.filter(v => v.severity === 'MEDIUM').length,
    LOW: violations.filter(v => v.severity === 'LOW').length
  };

  const byRule = {};
  for (const v of violations) {
    byRule[v.rule_id] = (byRule[v.rule_id] || 0) + 1;
  }

  return {
    profile: profile,
    mode: options.quick ? 'quick' : 'full',
    timestamp: new Date().toISOString(),
    files_scanned: filesScanned.length,
    files_with_violations: [...new Set(violations.map(v => v.file))].length,
    violations: violations,
    summary: {
      total: violations.length,
      by_severity: bySeverity,
      by_rule: byRule
    },
    status: violations.filter(v => v.severity === 'CRITICAL').length > 0 ? 'FAIL' : 'PASS'
  };
}

/**
 * Collect files to scan based on options
 */
function collectFiles(args, profile) {
  const files = [];
  const scanConfig = profile?.scan || {};

  const includePatterns = scanConfig.include || ['**/*.{js,ts}'];
  const excludePatterns = scanConfig.exclude || ['**/node_modules/**'];

  if (args.file) {
    // Single file mode
    if (fs.existsSync(args.file)) {
      files.push(path.resolve(args.file));
    }
    return files;
  }

  if (args.target) {
    // Target directory mode
    const targetPath = path.resolve(args.target);
    if (fs.existsSync(targetPath)) {
      files.push(...collectJsFiles(targetPath, excludePatterns));
    }
    return files;
  }

  if (args.all) {
    // All files in project (respecting scan config)
    files.push(...collectJsFiles(PROJECT_ROOT, excludePatterns));
  }

  return files;
}

/**
 * Recursively collect JS/TS files
 */
function collectJsFiles(dir, excludePatterns) {
  const results = [];
  if (!fs.existsSync(dir)) return results;

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relativePath = path.relative(PROJECT_ROOT, fullPath);

    // Check exclude patterns
    const shouldExclude = excludePatterns.some(pattern => {
      if (pattern.includes('*')) {
        const regex = new RegExp(pattern.replace(/\*\*/g, '.*').replace(/\*/g, '[^/]*'));
        return regex.test(relativePath);
      }
      return relativePath.includes(pattern);
    });

    if (shouldExclude) continue;

    if (entry.isDirectory()) {
      results.push(...collectJsFiles(fullPath, excludePatterns));
    } else if (entry.isFile() && /\.(js|ts|tsx|jsx|mjs|cjs)$/.test(entry.name)) {
      results.push(fullPath);
    }
  }

  return results;
}

/**
 * Main execution
 */
function main() {
  const args = parseArgs(process.argv);

  if (args.help) {
    console.log(`
CleanCode Enforcer v1.0.0

Usage:
  node cleancode-enforcer.js --profile <name> --all --output json
  node cleancode-enforcer.js --profile <name> --file <path> --quick
  node cleancode-enforcer.js --auto --output json

Options:
  --profile <name>  CleanCode profile (typescript, react, python, etc.)
  --auto            Auto-detect stack from project manifests
  --all             Scan all project files
  --file <path>     Scan single file
  --target <dir>    Scan target directory
  --output json|text  Output format (default: json)
  --quick           Quick mode (security critical rules only)
  --verbose         Verbose output
  --help            Show this help
`);
    process.exit(0);
  }

  // Determine profile
  let profileName = args.profile || 'general';
  let profile = loadProfile(profileName);

  if (!profile) {
    console.error(`Profile not found: ${profileName}`);
    process.exit(1);
  }

  // Get load order and collect patterns
  const loadOrder = getLoadOrder(profileName, profile);
  const patterns = args.quick
    ? getQuickPatterns(loadOrder, profile)
    : collectAntiPatterns(loadOrder);

  if (args.verbose) {
    console.log(`Profile: ${profileName}`);
    console.log(`Load order: ${loadOrder.join(' -> ')}`);
    console.log(`Patterns: ${patterns.length} (${args.quick ? 'quick' : 'full'})`);
  }

  // Collect files
  const files = collectFiles(args, profile);

  if (files.length === 0) {
    console.error('No files to scan. Use --all, --file, or --target.');
    process.exit(1);
  }

  if (args.verbose) {
    console.log(`Files to scan: ${files.length}`);
  }

  // Detect violations
  const allViolations = [];
  for (const file of files) {
    const violations = detectViolations(file, patterns);
    allViolations.push(...violations);
  }

  // Generate output
  const matrix = generateValidationMatrix(profileName, files, allViolations, args);

  if (args.output === 'json') {
    console.log(JSON.stringify(matrix, null, 2));
  } else {
    console.log(`\n=== CleanCode Enforcer Report ===`);
    console.log(`Profile: ${matrix.profile}`);
    console.log(`Mode: ${matrix.mode}`);
    console.log(`Files scanned: ${matrix.files_scanned}`);
    console.log(`Violations: ${matrix.summary.total}`);
    console.log(`  CRITICAL: ${matrix.summary.by_severity.CRITICAL}`);
    console.log(`  HIGH: ${matrix.summary.by_severity.HIGH}`);
    console.log(`  MEDIUM: ${matrix.summary.by_severity.MEDIUM}`);
    console.log(`  LOW: ${matrix.summary.by_severity.LOW}`);
    console.log(`Status: ${matrix.status}`);

    if (allViolations.length > 0 && args.verbose) {
      console.log(`\nTop 10 violations:`);
      allViolations.slice(0, 10).forEach(v => {
        console.log(`  [${v.severity}] ${v.rule_id}: ${v.file}:${v.line}`);
      });
    }
  }

  process.exit(matrix.status === 'FAIL' ? 1 : 0);
}

main();
