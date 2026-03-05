#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * MAIS+ Frontmatter Validator
 * Validates YAML frontmatter presence and schema in all .claude/rules/*.md files.
 *
 * Usage:
 *   node frontmatter-validator.js --output json|text --help
 *
 * Exit 0 = all valid | Exit 1 = violations found
 */

const path = require('path');
const fs = require('fs');
const { readFile, fileExists } = require('../../shared/file-utils');

const PROJECT_ROOT = path.resolve(__dirname, '../../../../../');
const RULES_DIR = path.join(PROJECT_ROOT, '.claude/rules');

const REQUIRED_FIELDS = ['id', 'domain', 'tier', 'enforcement', 'last_verified'];
const ID_PATTERN = /^RULE-[A-Z]+-[0-9]{3}$/;
const VALID_DOMAINS = ['security', 'frontend', 'backend', 'qa', 'ops', 'styles', 'tech', 'all'];
const VALID_TIERS = ['all', 'challenger', 'master', 'diamond', 'emerald'];
const VALID_ENFORCEMENT = ['automated', 'manual', 'behavioral'];

function printUsage() {
  console.log(`
MAIS+ Frontmatter Validator

Validates YAML frontmatter in all .claude/rules/*.md files.

Usage:
  node frontmatter-validator.js [OPTIONS]

Options:
  --output json|text   Output format (default: text)
  --help, -h           Show this help

Exit codes:
  0 = All files valid
  1 = Violations found
`);
}

function parseFrontmatter(content) {
  const lines = content.split('\n');
  if (lines[0].trim() !== '---') {
    return { found: false, fields: {} };
  }

  const endIdx = lines.slice(1).findIndex(l => l.trim() === '---');
  if (endIdx === -1) {
    return { found: false, fields: {} };
  }

  const frontmatterLines = lines.slice(1, endIdx + 1);
  const fields = {};

  for (const line of frontmatterLines) {
    const match = line.match(/^([a-z_]+):\s*(.+)$/);
    if (match) {
      fields[match[1]] = match[2].trim();
    }
  }

  return { found: true, fields };
}

function validateFile(filePath) {
  const errors = [];
  const fileName = path.basename(filePath);

  let content;
  try {
    content = readFile(filePath);
  } catch (e) {
    return { file: fileName, valid: false, errors: [`Cannot read file: ${e.message}`] };
  }

  const { found, fields } = parseFrontmatter(content);

  if (!found) {
    return { file: fileName, valid: false, errors: ['No YAML frontmatter found (missing --- delimiters)'] };
  }

  // Validate required fields
  for (const field of REQUIRED_FIELDS) {
    if (!fields[field]) {
      errors.push(`Missing required field: ${field}`);
    }
  }

  // Validate id format
  if (fields.id && !ID_PATTERN.test(fields.id)) {
    errors.push(`Invalid id format: "${fields.id}" (expected RULE-[A-Z]+-[0-9]{3})`);
  }

  // Validate domain
  if (fields.domain && !VALID_DOMAINS.includes(fields.domain)) {
    errors.push(`Invalid domain: "${fields.domain}" (valid: ${VALID_DOMAINS.join(', ')})`);
  }

  // Validate tier
  if (fields.tier && !VALID_TIERS.includes(fields.tier)) {
    errors.push(`Invalid tier: "${fields.tier}" (valid: ${VALID_TIERS.join(', ')})`);
  }

  // Validate enforcement
  if (fields.enforcement && !VALID_ENFORCEMENT.includes(fields.enforcement)) {
    errors.push(`Invalid enforcement: "${fields.enforcement}" (valid: ${VALID_ENFORCEMENT.join(', ')})`);
  }

  // Validate last_verified date format
  if (fields.last_verified && !/^\d{4}-\d{2}-\d{2}$/.test(fields.last_verified)) {
    errors.push(`Invalid last_verified format: "${fields.last_verified}" (expected YYYY-MM-DD)`);
  }

  return {
    file: fileName,
    valid: errors.length === 0,
    errors,
    fields
  };
}

function main() {
  const argv = process.argv.slice(2);

  if (argv.includes('--help') || argv.includes('-h')) {
    printUsage();
    process.exit(0);
  }

  let outputFormat = 'text';
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--output') outputFormat = argv[++i] || 'text';
  }

  if (!fileExists(RULES_DIR)) {
    console.error(`Rules directory not found: ${RULES_DIR}`);
    process.exit(1);
  }

  const mdFiles = fs.readdirSync(RULES_DIR)
    .filter(f => f.endsWith('.md'))
    .map(f => path.join(RULES_DIR, f));

  const results = mdFiles.map(validateFile);
  const allValid = results.every(r => r.valid);
  const totalFiles = results.length;
  const validCount = results.filter(r => r.valid).length;
  const invalidCount = totalFiles - validCount;

  const report = {
    valid: allValid,
    summary: {
      total: totalFiles,
      valid: validCount,
      invalid: invalidCount
    },
    files: results
  };

  if (outputFormat === 'json') {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`MAIS+ Frontmatter Validator`);
    console.log(`Files checked: ${totalFiles} | Valid: ${validCount} | Invalid: ${invalidCount}`);
    console.log('');
    for (const r of results) {
      if (r.valid) {
        console.log(`  OK  ${r.file}`);
      } else {
        console.log(`  FAIL ${r.file}`);
        for (const err of r.errors) {
          console.log(`       - ${err}`);
        }
      }
    }
    console.log('');
    console.log(`Gate: ${allValid ? 'PASS' : 'FAIL'}`);
  }

  process.exit(allValid ? 0 : 1);
}

if (require.main === module) {
  main();
}

module.exports = { validateFile, parseFrontmatter };
