#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * TOON Sync Script for MAIS+ Framework
 *
 * Usage:
 *   node toon-sync.js              # Sync all eligible files
 *   node toon-sync.js --check      # Only check, don't write
 *   node toon-sync.js --stats      # Show statistics
 *   node toon-sync.js --verbose    # Show all details
 */

const { encode, decode } = require('@toon-format/toon');
const fs = require('fs');
const path = require('path');
const { glob } = require('glob');

const PROJECT_ROOT = process.cwd();

// Files to EXCLUDE from TOON conversion (everything else gets converted)
const EXCLUDE_PATTERNS = [
  // User-edited config files
  /settings.*\.json$/i,
  // Certificates (small, fixed structure)
  /CERT-.*\.json$/i,
  // Templates (not loaded into context)
  /.*\.template\.json$/i,
  // Static index files (small, loaded once)
  /\/index\/.*\.json$/i,
  // Stack compatibility matrix (config reference)
  /stack-compatibility-matrix\.json$/i,
  // Third-party state files
  /zhipuai_state\.json$/i,
  // Package files (external tools)
  /package\.json$/i,
  /package-lock\.json$/i,
  /tsconfig.*\.json$/i,
  // Git/IDE files
  /\.git\/.*\.json$/i,
  /\.vscode\/.*\.json$/i,
  /\.idea\/.*\.json$/i
];

// All JSON patterns to scan (everything in .claude/)
const SCAN_PATTERNS = [
  '.claude/**/*.json'
];

/**
 * @owner mais_tech_excell
 * Check if file should be excluded
 */
function shouldExclude(filePath) {
  return EXCLUDE_PATTERNS.some(pattern => pattern.test(filePath));
}

/**
 * @owner mais_tech_excell
 * Estimate token count (rough: 4 chars per token)
 */
function estimateTokens(str) {
  return Math.ceil(str.length / 4);
}

/**
 * @owner mais_tech_excell
 * Convert a single JSON file to TOON
 */
function convertFile(jsonPath, options = {}) {
  const toonPath = jsonPath.replace('.json', '.toon');

  // Check if conversion is needed
  if (fs.existsSync(toonPath)) {
    const jsonStat = fs.statSync(jsonPath);
    const toonStat = fs.statSync(toonPath);

    // TOON is fresh, skip unless forced
    if (toonStat.mtime >= jsonStat.mtime && !options.force) {
      return { status: 'skipped', reason: 'fresh', jsonPath };
    }
  }

  try {
    // Read and parse JSON
    const jsonContent = fs.readFileSync(jsonPath, 'utf8');
    const jsonData = JSON.parse(jsonContent);

    // Encode to TOON
    const toonContent = encode(jsonData);

    // Calculate savings
    const jsonTokens = estimateTokens(jsonContent);
    const toonTokens = estimateTokens(toonContent);
    const savings = Math.round((1 - toonTokens / jsonTokens) * 100);

    // Only convert if savings > 15%
    if (savings < 15) {
      return { status: 'skipped', reason: 'low_savings', jsonPath, savings };
    }

    if (options.check) {
      return { status: 'would_convert', jsonPath, toonPath, savings, jsonTokens, toonTokens };
    }

    // Write TOON file
    fs.writeFileSync(toonPath, toonContent);

    return {
      status: 'converted',
      jsonPath,
      toonPath,
      jsonTokens,
      toonTokens,
      savings
    };
  } catch (error) {
    return { status: 'error', jsonPath, error: error.message };
  }
}

/**
 * @owner mais_tech_excell
 * Sync all eligible files
 */
async function syncAll(options = {}) {
  const results = {
    converted: [],
    skipped: [],
    excluded: [],
    errors: [],
    stats: { total: 0, tokensBefore: 0, tokensAfter: 0 }
  };

  for (const pattern of SCAN_PATTERNS) {
    const files = await glob(pattern, { cwd: PROJECT_ROOT });

    for (const file of files) {
      const fullPath = path.resolve(PROJECT_ROOT, file);

      // Check exclusions first
      if (shouldExclude(file)) {
        results.excluded.push(file);
        continue;
      }

      results.stats.total++;
      const result = convertFile(fullPath, options);

      if (result.status === 'converted' || result.status === 'would_convert') {
        results.converted.push(result);
        results.stats.tokensBefore += result.jsonTokens || 0;
        results.stats.tokensAfter += result.toonTokens || 0;
      } else if (result.status === 'skipped') {
        results.skipped.push(result);
      } else {
        results.errors.push(result);
      }
    }
  }

  return results;
}

/**
 * @owner mais_tech_excell
 * Print results
 */
function printResults(results, options = {}) {
  if (results.converted.length > 0) {
    console.log('\n✅ Converted:');
    for (const r of results.converted) {
      console.log(`   ${r.jsonPath} → ${r.savings}% savings (${r.jsonTokens} → ${r.toonTokens} tokens)`);
    }
  }

  if (results.skipped.length > 0 && options.verbose) {
    console.log('\n⏭️ Skipped:');
    for (const r of results.skipped) {
      console.log(`   ${r.jsonPath} (${r.reason}${r.savings ? `: ${r.savings}%` : ''})`);
    }
  }

  if (results.excluded.length > 0 && options.verbose) {
    console.log('\n🚫 Excluded:');
    for (const f of results.excluded) {
      console.log(`   ${f}`);
    }
  }

  if (results.errors.length > 0) {
    console.log('\n❌ Errors:');
    for (const r of results.errors) {
      console.log(`   ${r.jsonPath}: ${r.error}`);
    }
  }

  console.log('\n📊 Summary:');
  console.log(`   Total processed: ${results.stats.total}`);
  console.log(`   Converted: ${results.converted.length}`);
  console.log(`   Skipped: ${results.skipped.length}`);
  console.log(`   Excluded: ${results.excluded.length}`);
  console.log(`   Errors: ${results.errors.length}`);

  if (results.stats.tokensBefore > 0) {
    const saved = results.stats.tokensBefore - results.stats.tokensAfter;
    const pct = Math.round((saved / results.stats.tokensBefore) * 100);
    console.log(`   Tokens: ${results.stats.tokensBefore} → ${results.stats.tokensAfter} (${pct}% saved = ${saved} tokens)`);
  }
}

// CLI
const args = process.argv.slice(2);
const options = {
  check: args.includes('--check'),
  force: args.includes('--force'),
  stats: args.includes('--stats'),
  verbose: args.includes('--verbose')
};

async function main() {
  console.log('🔄 MAIS+ TOON Sync');
  console.log('==================\n');

  console.log('Scanning:', SCAN_PATTERNS);
  console.log('Project root:', PROJECT_ROOT, '\n');

  const results = await syncAll(options);
  printResults(results, options);

  // Exit code
  process.exit(results.errors.length > 0 ? 1 : 0);
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
