/**
 * @owner mais_tech_excell
 * AUDIT-03: Generate profiles-summary.json
 * Creates machine-readable summary of all CleanCode profiles for dashboard/CLI
 *
 * @version 1.0.0
 * Usage:
 *   node profiles-summary.js                    # Generate summary
 *   node profiles-summary.js --output json      # Output as JSON (default)
 *   node profiles-summary.js --output markdown  # Output as markdown table
 */

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const PROJECT_ROOT = path.resolve(__dirname, '../../../..');
const CLEANCODE_DIR = path.join(PROJECT_ROOT, '.claude/core/cleanCode');
const OUTPUT_PATH = path.join(CLEANCODE_DIR, 'profiles-summary.json');

/**
 * Parse CLI arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const outputArg = args.find(a => a.startsWith('--output='));
  return {
    output: outputArg ? outputArg.split('=')[1] : 'json',
    verbose: args.includes('--verbose') || args.includes('-v')
  };
}

/**
 * Calculate completeness score for a profile
 */
function calculateCompleteness(profile) {
  let score = 0;
  const maxScore = 100;

  // Core fields (40 points)
  if (profile.version) score += 10;
  if (profile.stack) score += 10;
  if (profile.policy) score += 10;
  if (profile.relation_to_general) score += 10;

  // Anti-patterns (25 points)
  if (profile.anti_patterns && profile.anti_patterns.length > 0) {
    score += 15;
    // Extra points for detection patterns
    const withPatterns = profile.anti_patterns.filter(ap => ap.detect && (ap.detect.patterns || ap.detect.heuristics));
    score += Math.min(10, withPatterns.length * 2);
  }

  // Detection mechanisms (15 points)
  if (profile.metric_detectors) score += 10;
  if (profile.parsing_rules) score += 5;

  // Operational (20 points)
  if (profile.agent_binding) score += 10;
  if (profile.metadata && profile.metadata.last_verified) score += 5;
  if (profile.scan && profile.scan.include) score += 5;

  return Math.min(maxScore, score);
}

/**
 * Extract tier from version string
 */
function extractTier(version) {
  if (!version) return 'unknown';
  const match = version.match(/v(\d+)/i);
  return match ? `v${match[1]}` : 'unknown';
}

/**
 * Generate profile summary
 */
function generateSummary(profileName, profileData, fileInfo) {
  const antiPatterns = profileData.anti_patterns || [];

  return {
    id: profileName,
    version: profileData.version || 'unknown',
    tier: extractTier(profileData.version),
    stack: profileData.stack || null,
    completeness_score: calculateCompleteness(profileData),
    anti_patterns_count: antiPatterns.length,
    last_verified: profileData.metadata?.last_verified || null,
    load_order: profileData.relation_to_general?.load_order || ['general', profileName],
    gates_inherit: profileData.relation_to_general?.gates_inherit !== false,
    has_detection_patterns: antiPatterns.some(ap => ap.detect?.patterns?.length > 0),
    has_heuristics: antiPatterns.some(ap => ap.detect?.heuristics?.length > 0),
    agent_binding: profileData.agent_binding ? {
      read_index: profileData.agent_binding.read_index || null,
      enforce_gates: profileData.agent_binding.enforce_gates || false
    } : null
  };
}

/**
 * Output as markdown table
 */
function outputMarkdown(summary) {
  console.log('# CleanCode Profiles Summary\n');
  console.log(`Generated: ${summary.generated}\n`);
  console.log('| Profile | Version | Tier | Completeness | Anti-Patterns | Last Verified |');
  console.log('|---------|---------|------|--------------|---------------|---------------|');

  for (const p of summary.profiles) {
    console.log(`| ${p.id} | ${p.version} | ${p.tier} | ${p.completeness_score}% | ${p.anti_patterns_count} | ${p.last_verified || 'N/A'} |`);
  }

  console.log(`\n**Total Profiles:** ${summary.total_profiles}`);
  console.log(`**Avg Completeness:** ${summary.avg_completeness}%`);
}

/**
 * Main execution
 */
function main() {
  const opts = parseArgs();

  console.log(`=== AUDIT-03: Generate profiles-summary.json ===\n`);

  // Load index
  const indexPath = path.join(CLEANCODE_DIR, 'index.yaml');
  let index;
  try {
    index = yaml.load(fs.readFileSync(indexPath, 'utf8'));
  } catch (err) {
    console.error(`ERROR: Failed to load index.yaml: ${err.message}`);
    process.exit(1);
  }

  const profiles = [];

  for (const [name, info] of Object.entries(index.stacks)) {
    const profilePath = path.join(CLEANCODE_DIR, info.file);

    try {
      const content = fs.readFileSync(profilePath, 'utf8');
      const profileData = yaml.load(content);
      const summary = generateSummary(name, profileData, info);
      profiles.push(summary);

      if (opts.verbose) {
        console.log(`[${name}] Completeness: ${summary.completeness_score}%, Anti-patterns: ${summary.anti_patterns_count}`);
      }
    } catch (err) {
      console.error(`ERROR loading ${name}: ${err.message}`);
    }
  }

  // Sort by completeness (descending)
  profiles.sort((a, b) => b.completeness_score - a.completeness_score);

  const output = {
    generated: new Date().toISOString().split('T')[0],
    framework_version: '10.3.2',
    total_profiles: profiles.length,
    avg_completeness: Math.round(profiles.reduce((sum, p) => sum + p.completeness_score, 0) / profiles.length),
    profiles
  };

  if (opts.output === 'markdown') {
    outputMarkdown(output);
  } else {
    // Write JSON
    fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2), 'utf8');
    console.log(`Generated: ${OUTPUT_PATH}`);
    console.log(`Total profiles: ${output.total_profiles}`);
    console.log(`Avg completeness: ${output.avg_completeness}%`);

    // Show top/bottom
    console.log(`\nTop 5 (completeness):`);
    profiles.slice(0, 5).forEach(p => console.log(`  ${p.id}: ${p.completeness_score}%`));

    console.log(`\nBottom 5 (completeness):`);
    profiles.slice(-5).reverse().forEach(p => console.log(`  ${p.id}: ${p.completeness_score}%`));
  }

  process.exit(0);
}

main();
