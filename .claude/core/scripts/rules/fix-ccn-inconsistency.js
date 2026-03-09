/**
 * @owner mais_tech_excell
 * INFRA-03: CCN Inconsistency Fix
 * Detects and fixes CCN threshold inconsistencies between profiles and general.yaml
 *
 * @version 1.0.0
 * Usage:
 *   node fix-ccn-inconsistency.js --dry-run     # Preview inconsistencies
 *   node fix-ccn-inconsistency.js --apply       # Add gate_override flags
 */

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '../../../..');
const CLEANCODE_DIR = path.join(PROJECT_ROOT, '.claude/core/cleanCode');
const GENERAL_YAML = path.join(CLEANCODE_DIR, 'general.yaml');

// Baseline CCN from general.yaml
const BASELINE_CCN = 15;

/**
 * Parse CLI arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  return {
    dryRun: args.includes('--dry-run'),
    apply: args.includes('--apply'),
    verbose: args.includes('--verbose') || args.includes('-v'),
    ccn: parseInt(args.find(a => a.startsWith('--ccn='))?.split('=')[1]) || BASELINE_CCN
  };
}

/**
 * Extract CCN threshold from profile content
 */
function extractCCNThreshold(content) {
  // Check for explicit complexity_limit in gates
  const gatesMatch = content.match(/complexity_limit:\s*(\d+)/);
  if (gatesMatch) {
    return parseInt(gatesMatch[1]);
  }

  // Check comments mentioning CCN
  const ccnCommentMatch = content.match(/CCN\s*<=?\s*(\d+)/i);
  if (ccnCommentMatch) {
    return parseInt(ccnCommentMatch[1]);
  }

  return null;
}

/**
 * Check if profile has gate_override
 */
function hasGateOverride(content) {
  return content.includes('gate_override:') || content.includes('gates_inherit: false');
}

/**
 * Add gate_override comment to profile
 */
function addGateOverride(content, filename, ccnValue, reason) {
  const lines = content.split('\n');

  // Find the policy section
  const policyIdx = lines.findIndex(l => l.match(/^policy:/));
  if (policyIdx === -1) {
    return { content, modified: false };
  }

  // Find gates section within policy
  const gatesIdx = lines.findIndex((l, i) => i > policyIdx && l.match(/^\s+gates:/));
  if (gatesIdx === -1) {
    return { content, modified: false };
  }

  // Check if already has complexity_limit in gates
  const nextLineIdx = gatesIdx + 1;
  const hasComplexityLimit = lines.slice(gatesIdx, gatesIdx + 10)
    .some(l => l.includes('complexity_limit:'));

  if (hasComplexityLimit) {
    // Already has explicit limit, add comment above
    const indent = '    ';
    const commentLine = `${indent}# CCN threshold: ${ccnValue} (differs from general.yaml baseline of ${BASELINE_CCN})`;
    lines.splice(gatesIdx + 1, 0, commentLine);
    return { content: lines.join('\n'), modified: true };
  }

  // Add gate_override comment
  const indent = '    ';
  const comment = `${indent}# gate_override: CCN=${ccnValue} differs from baseline (${BASELINE_CCN}) - ${reason}`;
  lines.splice(gatesIdx + 1, 0, comment);
  return { content: lines.join('\n'), modified: true };
}

/**
 * Main execution
 */
function main() {
  const opts = parseArgs();

  if (!opts.dryRun && !opts.apply) {
    console.log('Usage:');
    console.log('  node fix-ccn-inconsistency.js --dry-run     Preview inconsistencies');
    console.log('  node fix-ccn-inconsistency.js --apply       Add gate_override comments');
    console.log('  Options:');
    console.log('    --ccn=N    Set baseline CCN (default: 15)');
    process.exit(1);
  }

  console.log(`=== INFRA-03: CCN Inconsistency Fix ===`);
  console.log(`Baseline CCN: ${opts.ccn}`);
  console.log(`Mode: ${opts.dryRun ? 'DRY RUN' : 'APPLY'}\n`);

  // Get all YAML files
  const files = fs.readdirSync(CLEANCODE_DIR)
    .filter(f => f.endsWith('.yaml') && f !== 'index.yaml');

  const results = {
    total: files.length,
    inconsistent: 0,
    consistent: 0,
    fixed: 0,
    errors: 0
  };

  const inconsistencies = [];

  for (const file of files) {
    const filePath = path.join(CLEANCODE_DIR, file);
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const ccn = extractCCNThreshold(content);
      const hasOverride = hasGateOverride(content);

      if (ccn !== null && ccn !== opts.ccn) {
        results.inconsistent++;
        inconsistencies.push({
          file,
          ccn,
          baseline: opts.ccn,
          hasOverride,
          diff: ccn - opts.ccn
        });

        if (opts.verbose || opts.dryRun) {
          console.log(`[${file}] CCN=${ccn} (baseline: ${opts.ccn}, diff: ${ccn - opts.ccn > 0 ? '+' : ''}${ccn - opts.ccn})`);
          if (!hasOverride) {
            console.log(`  -> Missing gate_override documentation`);
          }
        }

        if (opts.apply && !hasOverride) {
          const result = addGateOverride(content, file, ccn, 'profile-specific threshold');
          if (result.modified) {
            fs.writeFileSync(filePath, result.content, 'utf8');
            results.fixed++;
            console.log(`  [FIXED] Added gate_override comment to ${file}`);
          }
        }
      } else {
        results.consistent++;
      }
    } catch (err) {
      results.errors++;
      console.error(`ERROR: ${file}: ${err.message}`);
    }
  }

  console.log(`\n=== Summary ===`);
  console.log(`Total profiles: ${results.total}`);
  console.log(`Consistent with baseline: ${results.consistent}`);
  console.log(`Inconsistent (different CCN): ${results.inconsistent}`);
  console.log(`Fixed (added gate_override): ${results.fixed}`);
  console.log(`Errors: ${results.errors}`);

  if (inconsistencies.length > 0) {
    console.log(`\n=== Inconsistencies Detail ===`);
    inconsistencies.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
    for (const inc of inconsistencies) {
      console.log(`  ${inc.file}: CCN=${inc.ccn} (baseline: ${inc.baseline}) ${inc.hasOverride ? '[documented]' : '[needs gate_override]'}`);
    }
  }

  process.exit(results.errors > 0 ? 1 : 0);
}

main();
