#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * AUDIT-02: Profile Completeness + Consistency Validator
 * Validates all CleanCode profiles for completeness score and consistency.
 *
 * @version 1.0.0
 * Usage:
 *   node profile-validator.js                    # Validate all profiles
 *   node profile-validator.js --check all        # Full validation
 *   node profile-validator.js --output json      # JSON output
 */

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const PROJECT_ROOT = process.cwd();
const CLEANCODE_DIR = path.join(PROJECT_ROOT, '.claude/core/cleanCode');

/**
 * Parse CLI arguments
 */
function parseArgs(argv) {
  const args = { check: 'all', output: 'text', verbose: false };
  for (let i = 2; i < argv.length; i++) {
    switch (argv[i]) {
      case '--check': args.check = argv[++i] || 'all'; break;
      case '--output': args.output = argv[++i] || 'text'; break;
      case '--verbose': case '-v': args.verbose = true; break;
    }
  }
  return args;
}

/**
 * Calculate completeness score for a profile
 */
function checkCompleteness(profile) {
  const result = { score: 0, maxScore: 100, details: [] };

  // Core fields (40 points)
  if (profile.version) { result.score += 10; result.details.push('+10: version'); }
  else { result.details.push('MISSING: version (-10)'); }

  if (profile.stack) { result.score += 10; result.details.push('+10: stack'); }
  else { result.details.push('MISSING: stack (-10)'); }

  if (profile.policy) { result.score += 10; result.details.push('+10: policy'); }
  else { result.details.push('MISSING: policy (-10)'); }

  if (profile.relation_to_general) { result.score += 10; result.details.push('+10: relation_to_general'); }
  else { result.details.push('MISSING: relation_to_general (-10)'); }

  // Anti-patterns (25 points)
  if (profile.anti_patterns && profile.anti_patterns.length > 0) {
    result.score += 15;
    result.details.push(`+15: anti_patterns (${profile.anti_patterns.length})`);

    // Extra for detection patterns
    const withPatterns = profile.anti_patterns.filter(ap => ap.detect && (ap.detect.patterns || ap.detect.heuristics));
    if (withPatterns.length > 0) {
      result.score += Math.min(10, withPatterns.length * 2);
      result.details.push(`+${Math.min(10, withPatterns.length * 2)}: detection patterns`);
    }
  } else {
    result.details.push('MISSING: anti_patterns (-25)');
  }

  // Detection mechanisms (15 points)
  if (profile.metric_detectors) { result.score += 10; result.details.push('+10: metric_detectors'); }
  else { result.details.push('MISSING: metric_detectors (-10)'); }

  if (profile.parsing_rules) { result.score += 5; result.details.push('+5: parsing_rules'); }

  // Operational (20 points)
  if (profile.agent_binding) { result.score += 10; result.details.push('+10: agent_binding'); }
  else { result.details.push('MISSING: agent_binding (-10)'); }

  if (profile.metadata && profile.metadata.last_verified) { result.score += 5; result.details.push('+5: last_verified'); }
  else { result.details.push('MISSING: last_verified (-5)'); }

  if (profile.scan && profile.scan.include) { result.score += 5; result.details.push('+5: scan config'); }

  return result;
}

/**
 * Check consistency across profiles
 */
function checkConsistency(profiles) {
  const issues = [];

  // Check for load_order conflicts
  const loadOrderMap = {};
  for (const p of profiles) {
    if (p.data.relation_to_general && p.data.relation_to_general.load_order) {
      loadOrderMap[p.name] = p.data.relation_to_general.load_order;
    }
  }

  // Check for circular dependencies
  for (const [name, order] of Object.entries(loadOrderMap)) {
    if (order.includes(name) && order.indexOf(name) !== order.length - 1) {
      issues.push({ type: 'circular', profile: name, message: `${name} appears in its own load_order before end` });
    }
  }

  // Check for missing dependencies
  const allProfileNames = new Set(profiles.map(p => p.name));
  for (const [name, order] of Object.entries(loadOrderMap)) {
    for (const dep of order) {
      if (!allProfileNames.has(dep) && dep !== 'general') {
        issues.push({ type: 'missing_dep', profile: name, message: `${name} depends on non-existent profile: ${dep}` });
      }
    }
  }

  return issues;
}

/**
 * Check threshold consistency
 */
function checkThresholdConsistency(profiles) {
  const issues = [];
  const baseline = { ccn: 15, function_loc: 125, module_loc: 650, nesting: 5 };

  for (const p of profiles) {
    if (!p.data.policy || !p.data.policy.gates) continue;

    const gates = p.data.policy.gates;

    // Check CCN threshold
    if (gates.complexity_limit && gates.complexity_limit !== baseline.ccn) {
      const hasOverride = p.data.relation_to_general && p.data.relation_to_general.gates_inherit === false;
      if (!hasOverride) {
        issues.push({
          type: 'ccn_mismatch',
          profile: p.name,
          value: gates.complexity_limit,
          baseline: baseline.ccn,
          message: `${p.name} has CCN=${gates.complexity_limit}, baseline is ${baseline.ccn}`
        });
      }
    }
  }

  return issues;
}

/**
 * Load all profiles
 */
function loadAllProfiles() {
  const profiles = [];
  const files = fs.readdirSync(CLEANCODE_DIR).filter(f => f.endsWith('.yaml') && f !== 'index.yaml');

  for (const file of files) {
    const profilePath = path.join(CLEANCODE_DIR, file);
    try {
      const content = fs.readFileSync(profilePath, 'utf8');
      const data = yaml.load(content);
      profiles.push({
        name: file.replace('.yaml', ''),
        file,
        data
      });
    } catch (e) {
      profiles.push({
        name: file.replace('.yaml', ''),
        file,
        error: e.message
      });
    }
  }

  return profiles;
}

/**
 * Main execution
 */
function main() {
  const args = parseArgs(process.argv);

  // Only print header in text mode
  if (args.output !== 'json') {
    console.log(`=== AUDIT-02: Profile Validator ===`);
    console.log(`Mode: ${args.check}`);
    console.log(`Output: ${args.output}\n`);
  }

  const profiles = loadAllProfiles();
  const results = {
    timestamp: new Date().toISOString(),
    total: profiles.length,
    valid: 0,
    errors: 0,
    profiles: [],
    consistencyIssues: [],
    thresholdIssues: []
  };

  // Check each profile
  for (const p of profiles) {
    if (p.error) {
      results.errors++;
      results.profiles.push({
        name: p.name,
        error: p.error,
        completeness: 0
      });
      continue;
    }

    const completeness = checkCompleteness(p.data);
    results.valid++;
    results.profiles.push({
      name: p.name,
      completeness: completeness.score,
      details: args.verbose ? completeness.details : undefined
    });

    if (args.verbose) {
      console.log(`\n[${p.name}] Completeness: ${completeness.score}%`);
      completeness.details.forEach(d => console.log(`  ${d}`));
    }
  }

  // Run consistency checks
  const validProfiles = profiles.filter(p => !p.error);
  results.consistencyIssues = checkConsistency(validProfiles);
  results.thresholdIssues = checkThresholdConsistency(validProfiles);

  // Output
  if (args.output === 'json') {
    console.log(JSON.stringify(results, null, 2));
  } else {
    console.log(`\n=== Summary ===`);
    console.log(`Total profiles: ${results.total}`);
    console.log(`Valid: ${results.valid}`);
    console.log(`Errors: ${results.errors}`);
    console.log(`Avg completeness: ${Math.round(results.profiles.reduce((s, p) => s + p.completeness, 0) / results.profiles.length)}%`);
    console.log(`Consistency issues: ${results.consistencyIssues.length}`);
    console.log(`Threshold issues: ${results.thresholdIssues.length}`);

    // Top/bottom
    const sorted = [...results.profiles].filter(p => !p.error).sort((a, b) => b.completeness - a.completeness);
    console.log(`\nTop 5 completeness:`);
    sorted.slice(0, 5).forEach(p => console.log(`  ${p.name}: ${p.completeness}%`));

    console.log(`\nBottom 5 completeness:`);
    sorted.slice(-5).reverse().forEach(p => console.log(`  ${p.name}: ${p.completeness}%`));

    if (results.consistencyIssues.length > 0) {
      console.log(`\nConsistency issues:`);
      results.consistencyIssues.forEach(i => console.log(`  [${i.type}] ${i.message}`));
    }

    if (results.thresholdIssues.length > 0) {
      console.log(`\nThreshold issues:`);
      results.thresholdIssues.forEach(i => console.log(`  [${i.type}] ${i.message}`));
    }
  }

  process.exit(results.errors > 0 ? 1 : 0);
}

main();
