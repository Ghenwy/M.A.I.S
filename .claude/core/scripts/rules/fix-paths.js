/**
 * @owner mais_tech_excell
 * INFRA-01: Universal Path Fix for CleanCode Profiles
 * Corrects header comments in YAML profiles from incorrect to canonical paths
 *
 * @version 1.0.0
 * Usage:
 *   node fix-paths.js --dry-run     # Preview changes
 *   node fix-paths.js --apply       # Apply changes
 */

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '../../../..');
const CLEANCODE_DIR = path.join(PROJECT_ROOT, '.claude/core/cleanCode');

// Incorrect path pattern in headers
const INCORRECT_PATTERN = '# .claude/CORE/cleanCodeRules/cleanCode/';
const CORRECT_PREFIX = '# .claude/core/cleanCode/';

// Incorrect agent_binding.read_index pattern
const INCORRECT_READ_INDEX = '.claude/CORE/cleanCodeRules/cleanCode/index.yaml';
const CORRECT_READ_INDEX = '.claude/core/cleanCode/index.yaml';

/**
 * Parse CLI arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  return {
    dryRun: args.includes('--dry-run'),
    apply: args.includes('--apply'),
    verbose: args.includes('--verbose') || args.includes('-v')
  };
}

/**
 * Get all YAML files in cleanCode directory
 */
function getYamlFiles() {
  return fs.readdirSync(CLEANCODE_DIR)
    .filter(f => f.endsWith('.yaml'))
    .map(f => ({
      filename: f,
      path: path.join(CLEANCODE_DIR, f)
    }));
}

/**
 * Fix header comment path in file content
 */
function fixHeaderPath(content, filename) {
  const lines = content.split('\n');
  const fixes = [];

  // Fix header comment (first line)
  if (lines[0] && lines[0].startsWith(INCORRECT_PATTERN)) {
    const oldLine = lines[0];
    lines[0] = CORRECT_PREFIX + filename;
    fixes.push({
      line: 1,
      type: 'header',
      old: oldLine,
      new: lines[0]
    });
  }

  return { content: lines.join('\n'), fixes };
}

/**
 * Fix agent_binding.read_index path in file content
 */
function fixReadIndexPath(content) {
  const fixes = [];

  // Check for incorrect read_index pattern
  if (content.includes(INCORRECT_READ_INDEX)) {
    const newContent = content.replace(
      new RegExp(escapeRegex(INCORRECT_READ_INDEX), 'g'),
      CORRECT_READ_INDEX
    );

    if (newContent !== content) {
      fixes.push({
        type: 'read_index',
        old: INCORRECT_READ_INDEX,
        new: CORRECT_READ_INDEX
      });
    }
    return { content: newContent, fixes };
  }

  return { content, fixes };
}

/**
 * Escape regex special characters
 */
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Main execution
 */
function main() {
  const opts = parseArgs();

  if (!opts.dryRun && !opts.apply) {
    console.log('Usage:');
    console.log('  node fix-paths.js --dry-run     Preview changes');
    console.log('  node fix-paths.js --apply       Apply changes');
    process.exit(1);
  }

  console.log(`=== INFRA-01: Universal Path Fix ===`);
  console.log(`Mode: ${opts.dryRun ? 'DRY RUN (no changes)' : 'APPLY (will modify files)'}`);
  console.log(`Directory: ${CLEANCODE_DIR}\n`);

  const files = getYamlFiles();
  const results = {
    total: files.length,
    fixed: 0,
    alreadyCorrect: 0,
    errors: 0
  };

  const allFixes = [];

  for (const file of files) {
    try {
      const content = fs.readFileSync(file.path, 'utf8');

      // Fix header path
      let result = fixHeaderPath(content, file.filename);

      // Fix read_index path
      const readIndexResult = fixReadIndexPath(result.content);
      result.content = readIndexResult.content;
      result.fixes.push(...readIndexResult.fixes);

      if (result.fixes.length > 0) {
        results.fixed++;
        allFixes.push({ file: file.filename, fixes: result.fixes });

        if (opts.verbose || opts.dryRun) {
          console.log(`\n[${file.filename}]`);
          for (const fix of result.fixes) {
            console.log(`  Line ${fix.line || 'N/A'} [${fix.type}]:`);
            console.log(`    - ${fix.old}`);
            console.log(`    + ${fix.new}`);
          }
        }

        if (opts.apply) {
          fs.writeFileSync(file.path, result.content, 'utf8');
        }
      } else {
        results.alreadyCorrect++;
      }
    } catch (err) {
      results.errors++;
      console.error(`ERROR reading ${file.filename}: ${err.message}`);
    }
  }

  console.log(`\n=== Summary ===`);
  console.log(`Total files scanned: ${results.total}`);
  console.log(`Files with fixes: ${results.fixed}`);
  console.log(`Already correct: ${results.alreadyCorrect}`);
  console.log(`Errors: ${results.errors}`);

  if (opts.dryRun && results.fixed > 0) {
    console.log(`\n[DRY RUN] Run with --apply to write changes.`);
  }

  if (opts.apply && results.fixed > 0) {
    console.log(`\n[APPLY] ${results.fixed} files modified.`);
  }

  // Return exit code
  process.exit(results.errors > 0 ? 1 : 0);
}

main();
