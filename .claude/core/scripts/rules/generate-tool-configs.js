#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * ENFORCE-03: Tool Config Generator
 * Generates ESLint, Ruff, Biome configs from CleanCode profiles.
 *
 * @version 1.0.0
 * Usage:
 *   node generate-tool-configs.js --profile typescript --dry-run
 *   node generate-tool-configs.js --profile python --apply
 *   node generate-tool-configs.js --all --apply
 */

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const PROJECT_ROOT = process.cwd();
const CLEANCODE_DIR = path.join(PROJECT_ROOT, '.claude/core/cleanCode');

// Rule mappings: CleanCode anti_pattern ID -> Tool rule
const ESLINT_RULE_MAP = {
  // TypeScript/JavaScript
  'TS-ANY-001': '@typescript-eslint/no-explicit-any',
  'TS-EXPORT-001': 'import/export',
  'TS-INTERFACE-001': '@typescript-eslint/naming-convention',
  'JS-VAR-001': 'no-var',
  'JS-EQUALS-001': 'eqeqeq',
  'JS-CONSOLE-001': 'no-console',
  'JS-DEBUGGER-001': 'no-debugger',

  // React
  'RCT-HOOK-001': 'react-hooks/rules-of-hooks',
  'RCT-DEPS-001': 'react-hooks/exhaustive-deps',
  'RCT-KEY-001': 'react/jsx-key',
  'RCT-PROP-001': 'react/prop-types',
  'RCT-XSS-001': 'react/no-danger',

  // General
  'GEN-COMPLEXITY-001': 'complexity',
  'GEN-SIZE-001': 'max-lines',
  'GEN-ERRORS-001': 'no-empty',
  'GEN-MUTABILITY-001': 'no-var'
};

const RUFF_RULE_MAP = {
  'PY-TYPE-001': 'ANN',
  'PY-FUNCTION-001': 'PLR0913',
  'PY-IMPORT-001': 'I001',
  'PY-EXCEPT-001': 'E722',
  'PY-INJECT-001': 'S608',
  'GEN-COMPLEXITY-001': 'C901',
  'GEN-SIZE-001': 'PLR0915'
};

const BIOME_RULE_MAP = {
  'TS-ANY-001': 'noExplicitAny',
  'JS-VAR-001': 'noVar',
  'JS-EQUALS-001': 'noDoubleEquals',
  'JS-CONSOLE-001': 'noConsoleLog',
  'GEN-COMPLEXITY-001': 'noExcessiveComplexity',
  'GEN-ERRORS-001': 'noEmptyBlockStatements'
};

/**
 * Parse CLI arguments
 */
function parseArgs(argv) {
  const args = {
    profile: null,
    all: false,
    tool: null,
    dryRun: false,
    apply: false,
    verbose: false
  };

  for (let i = 2; i < argv.length; i++) {
    switch (argv[i]) {
      case '--profile': args.profile = argv[++i]; break;
      case '--all': args.all = true; break;
      case '--tool': args.tool = argv[++i]; break;
      case '--dry-run': args.dryRun = true; break;
      case '--apply': args.apply = true; break;
      case '--verbose': case '-v': args.verbose = true; break;
    }
  }
  return args;
}

/**
 * Load profile
 */
function loadProfile(profileName) {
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
 * Map anti-patterns to tool rules
 */
function mapRulesToTool(antiPatterns, ruleMap) {
  const rules = {};

  for (const ap of antiPatterns) {
    const toolRule = ruleMap[ap.id];
    if (toolRule) {
      const severity = ap.severity === 'critical' || ap.severity === 'high' ? 'error' :
                       ap.severity === 'medium' ? 'warn' : 'off';
      rules[toolRule] = severity;
    }
  }

  return rules;
}

/**
 * Generate ESLint config
 */
function generateESLintConfig(profile) {
  const antiPatterns = profile.anti_patterns || [];
  const rules = mapRulesToTool(antiPatterns, ESLINT_RULE_MAP);

  const config = {
    extends: ['eslint:recommended'],
    rules: rules
  };

  // Add TypeScript parser for TS profiles
  if (profile.stack?.language?.includes('TypeScript')) {
    config.parser = '@typescript-eslint/parser';
    config.parserOptions = { ecmaVersion: 2022, sourceType: 'module' };
    config.extends.push('plugin:@typescript-eslint/recommended');
  }

  // Add React plugin for React profiles
  if (profile.stack?.domain?.includes('react')) {
    config.plugins = ['react', 'react-hooks'];
    config.extends.push('plugin:react/recommended', 'plugin:react-hooks/recommended');
  }

  return config;
}

/**
 * Generate Ruff config (TOML format)
 */
function generateRuffConfig(profile) {
  const antiPatterns = profile.anti_patterns || [];
  const rules = mapRulesToTool(antiPatterns, RUFF_RULE_MAP);

  const select = Object.keys(rules).filter(r => rules[r] !== 'off');
  const ignore = Object.keys(rules).filter(r => rules[r] === 'off');

  let toml = `# Generated from CleanCode profile: ${profile.version}\n`;
  toml += `[tool.ruff]\n`;
  toml += `line-length = 100\n`;
  toml += `target-version = "py311"\n\n`;
  toml += `[tool.ruff.lint]\n`;
  toml += `select = ${JSON.stringify(select)}\n`;
  if (ignore.length > 0) {
    toml += `ignore = ${JSON.stringify(ignore)}\n`;
  }

  return toml;
}

/**
 * Generate Biome config
 */
function generateBiomeConfig(profile) {
  const antiPatterns = profile.anti_patterns || [];
  const rules = mapRulesToTool(antiPatterns, BIOME_RULE_MAP);

  const linterRules = {};
  for (const [rule, severity] of Object.entries(rules)) {
    linterRules[rule] = { level: severity === 'off' ? 'off' : severity };
  }

  const config = {
    '$schema': 'https://biomejs.dev/schemas/1.5.0/schema.json',
    organizeImports: { enabled: true },
    linter: {
      enabled: true,
      rules: {
        recommended: true,
        ...linterRules
      }
    }
  };

  return config;
}

/**
 * Determine which tool to use based on profile
 */
function inferToolForProfile(profile) {
  const lang = profile.stack?.language?.toLowerCase() || '';
  const domain = profile.stack?.domain?.toLowerCase() || '';

  if (lang.includes('python')) {
    return 'ruff';
  }
  if (lang.includes('typescript') || lang.includes('javascript')) {
    // Prefer Biome for simpler setups, ESLint for React
    if (domain.includes('react') || domain.includes('next') || domain.includes('vue')) {
      return 'eslint';
    }
    return 'biome';
  }

  return null;
}

/**
 * Main execution
 */
function main() {
  const args = parseArgs(process.argv);

  if (!args.profile && !args.all) {
    console.log('Usage:');
    console.log('  node generate-tool-configs.js --profile typescript --dry-run');
    console.log('  node generate-tool-configs.js --profile python --apply');
    console.log('  node generate-tool-configs.js --all --apply');
    process.exit(1);
  }

  console.log(`=== ENFORCE-03: Tool Config Generator ===`);
  console.log(`Mode: ${args.dryRun ? 'DRY RUN' : 'APPLY'}`);
  console.log(`Profile: ${args.profile || 'all'}\n`);

  const profilesToProcess = args.all
    ? fs.readdirSync(CLEANCODE_DIR).filter(f => f.endsWith('.yaml') && f !== 'index.yaml').map(f => f.replace('.yaml', ''))
    : [args.profile];

  const results = { generated: 0, skipped: 0, errors: 0 };

  for (const profileName of profilesToProcess) {
    const profile = loadProfile(profileName);
    if (!profile) {
      console.error(`Profile not found: ${profileName}`);
      results.errors++;
      continue;
    }

    const tool = args.tool || inferToolForProfile(profile);
    if (!tool) {
      if (args.verbose) console.log(`[${profileName}] No tool inferred, skipping`);
      results.skipped++;
      continue;
    }

    let config;
    let outputPath;
    let outputContent;

    switch (tool) {
      case 'eslint':
        config = generateESLintConfig(profile);
        outputPath = path.join(PROJECT_ROOT, '.eslintrc.json');
        outputContent = JSON.stringify(config, null, 2);
        break;
      case 'ruff':
        outputContent = generateRuffConfig(profile);
        outputPath = path.join(PROJECT_ROOT, 'ruff.toml');
        break;
      case 'biome':
        config = generateBiomeConfig(profile);
        outputPath = path.join(PROJECT_ROOT, 'biome.json');
        outputContent = JSON.stringify(config, null, 2);
        break;
      default:
        results.skipped++;
        continue;
    }

    if (args.verbose || args.dryRun) {
      console.log(`\n[${profileName}] -> ${tool}`);
      console.log(`  Output: ${outputPath}`);
      if (args.verbose) {
        console.log(`  Content preview:\n${outputContent.split('\n').slice(0, 10).join('\n')}...`);
      }
    }

    if (args.apply) {
      fs.writeFileSync(outputPath, outputContent, 'utf8');
      console.log(`  [GENERATED] ${outputPath}`);
    }

    results.generated++;
  }

  console.log(`\n=== Summary ===`);
  console.log(`Generated: ${results.generated}`);
  console.log(`Skipped: ${results.skipped}`);
  console.log(`Errors: ${results.errors}`);

  if (args.dryRun && results.generated > 0) {
    console.log(`\n[DRY RUN] Run with --apply to write configs.`);
  }

  process.exit(results.errors > 0 ? 1 : 0);
}

main();
