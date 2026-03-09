/**
 * @owner mais_tech_excell
 * ENRICH-01: Add last_verified Field to Profiles
 * Adds last_verified date and extends framework-health alerting for stale profiles
 *
 * @version 1.0.0
 * Usage:
 *   node enrich-profiles.js --dry-run           # Preview changes
 *   node enrich-profiles.js --apply             # Add last_verified to all profiles
 *   node enrich-profiles.js --apply --date YYYY-MM-DD  # Custom date
 */

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const PROJECT_ROOT = path.resolve(__dirname, '../../../..');
const CLEANCODE_DIR = path.join(PROJECT_ROOT, '.claude/core/cleanCode');

/**
 * Parse CLI arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const dateArg = args.find(a => a.startsWith('--date='));
  return {
    dryRun: args.includes('--dry-run'),
    apply: args.includes('--apply'),
    verbose: args.includes('--verbose') || args.includes('-v'),
    date: dateArg ? dateArg.split('=')[1] : new Date().toISOString().split('T')[0]
  };
}

/**
 * Add last_verified field to YAML content
 */
function addLastVerified(content, date) {
  const lines = content.split('\n');
  const inserts = [];

  // Find where to insert (after version line, or after stack line)
  let insertIdx = -1;

  // Look for existing metadata section
  const metadataIdx = lines.findIndex(l => l.match(/^metadata:/));
  if (metadataIdx !== -1) {
    // Check if last_verified already exists in metadata
    const metadataEnd = lines.findIndex((l, i) => i > metadataIdx && !l.startsWith('  ') && !l.startsWith('#'));
    const lastVerifiedIdx = lines.findIndex((l, i) => i > metadataIdx && i < (metadataEnd === -1 ? lines.length : metadataEnd) && l.includes('last_verified:'));

    if (lastVerifiedIdx !== -1) {
      return { content, modified: false, reason: 'already_exists' };
    }

    // Insert after metadata: line
    insertIdx = metadataIdx + 1;
    inserts.push({ idx: insertIdx, line: `  last_verified: "${date}"` });
  } else {
    // No metadata section, find version line and insert after stack or version
    const versionIdx = lines.findIndex(l => l.match(/^version:/));
    const stackIdx = lines.findIndex(l => l.match(/^stack:/));

    if (stackIdx !== -1) {
      insertIdx = stackIdx + 1;
      // Insert metadata section with last_verified
      inserts.push({ idx: insertIdx, line: '' });
      inserts.push({ idx: insertIdx + 1, line: 'metadata:' });
      inserts.push({ idx: insertIdx + 2, line: `  last_verified: "${date}"` });
    } else if (versionIdx !== -1) {
      insertIdx = versionIdx + 1;
      inserts.push({ idx: insertIdx, line: '' });
      inserts.push({ idx: insertIdx + 1, line: 'metadata:' });
      inserts.push({ idx: insertIdx + 2, line: `  last_verified: "${date}"` });
    }
  }

  if (inserts.length === 0) {
    return { content, modified: false, reason: 'no_insertion_point' };
  }

  // Sort inserts by index (descending) and insert
  inserts.sort((a, b) => b.idx - a.idx);
  for (const insert of inserts) {
    lines.splice(insert.idx, 0, insert.line);
  }

  return { content: lines.join('\n'), modified: true, reason: 'added' };
}

/**
 * Main execution
 */
function main() {
  const opts = parseArgs();

  if (!opts.dryRun && !opts.apply) {
    console.log('Usage:');
    console.log('  node enrich-profiles.js --dry-run           Preview changes');
    console.log('  node enrich-profiles.js --apply             Add last_verified');
    console.log('  node enrich-profiles.js --apply --date YYYY-MM-DD  Custom date');
    process.exit(1);
  }

  console.log(`=== ENRICH-01: Add last_verified Field ===`);
  console.log(`Date: ${opts.date}`);
  console.log(`Mode: ${opts.dryRun ? 'DRY RUN' : 'APPLY'}\n`);

  // Get all YAML files (excluding index.yaml)
  const files = fs.readdirSync(CLEANCODE_DIR)
    .filter(f => f.endsWith('.yaml') && f !== 'index.yaml');

  const results = {
    total: files.length,
    added: 0,
    alreadyExists: 0,
    errors: 0,
    skipped: 0
  };

  for (const file of files) {
    const filePath = path.join(CLEANCODE_DIR, file);
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const result = addLastVerified(content, opts.date);

      if (result.modified) {
        results.added++;

        if (opts.verbose || opts.dryRun) {
          console.log(`[${file}] Would add last_verified: "${opts.date}"`);
        }

        if (opts.apply) {
          fs.writeFileSync(filePath, result.content, 'utf8');
          if (opts.verbose) {
            console.log(`  [APPLIED] Added to ${file}`);
          }
        }
      } else if (result.reason === 'already_exists') {
        results.alreadyExists++;
        if (opts.verbose) {
          console.log(`[${file}] Already has last_verified`);
        }
      } else {
        results.skipped++;
        if (opts.verbose) {
          console.log(`[${file}] Skipped: ${result.reason}`);
        }
      }
    } catch (err) {
      results.errors++;
      console.error(`ERROR: ${file}: ${err.message}`);
    }
  }

  console.log(`\n=== Summary ===`);
  console.log(`Total profiles: ${results.total}`);
  console.log(`Added last_verified: ${results.added}`);
  console.log(`Already exists: ${results.alreadyExists}`);
  console.log(`Skipped: ${results.skipped}`);
  console.log(`Errors: ${results.errors}`);

  if (opts.dryRun && results.added > 0) {
    console.log(`\n[DRY RUN] Run with --apply to write changes.`);
  }

  if (opts.apply) {
    console.log(`\n[APPLY] ${results.added} profiles updated with last_verified: "${opts.date}"`);
  }

  process.exit(results.errors > 0 ? 1 : 0);
}

main();
