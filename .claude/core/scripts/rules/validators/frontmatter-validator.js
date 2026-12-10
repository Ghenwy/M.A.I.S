#!/usr/bin/env node
'use strict';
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
const { parseFrontmatter: parseFrontmatterShared } = require('../../shared/frontmatter-parser');
const {
  emitGateResult,
  emitGateFailure,
  GATE_RESULT_SCHEMA,
  GATE_RESULT_VERSION
} = require('../../shared/gate-emitter');

const PROJECT_ROOT = path.resolve(__dirname, '../../../../../');
const RULES_DIR = path.join(PROJECT_ROOT, '.claude/rules');
const GATE_ID = 'rules-frontmatter';
const TARGET_SCOPE = '.claude/rules/*.md';

// `description` is the only field anything reads (Claude Code shows it when it
// loads the rule). id, domain, tier, enforcement and last_verified are optional
// metadata: no script consumes them, so they are only checked when present.
const REQUIRED_FIELDS = ['description'];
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
  const { frontmatter } = parseFrontmatterShared(content);
  if (!frontmatter) {
    return { found: false, fields: {} };
  }
  return { found: true, fields: frontmatter };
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

function buildGateReport(results) {
  const totalFiles = results.length;
  const validCount = results.filter(r => r.valid).length;
  const invalidCount = totalFiles - validCount;
  const allValid = invalidCount === 0;
  const invalidFiles = results.filter(r => !r.valid);

  return {
    gate_id: GATE_ID,
    status: allValid ? 'PASS' : 'FAIL',
    exit_code: allValid ? 0 : 1,
    valid: allValid,
    summary: {
      total: totalFiles,
      valid: validCount,
      invalid: invalidCount,
      message: allValid
        ? `All ${totalFiles} rules files passed frontmatter validation`
        : `${invalidCount} of ${totalFiles} rules file(s) failed frontmatter validation`,
      totals: {
        total_files: totalFiles,
        valid_files: validCount,
        invalid_files: invalidCount
      }
    },
    files: results,
    evidence: {
      generated_at: new Date().toISOString(),
      producer: 'frontmatter-validator',
      target_scope: TARGET_SCOPE,
      files_scanned: totalFiles,
      violations_count: invalidCount
    },
    schema: GATE_RESULT_SCHEMA,
    version: GATE_RESULT_VERSION,
    text_lines: invalidFiles.flatMap(file => [
      `File: ${file.file}`,
      ...(file.errors || []).map(err => `  - ${err}`)
    ])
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
    emitGateFailure({
      gateId: GATE_ID,
      format: outputFormat,
      exitCode: 1,
      message: `Rules directory not found: ${RULES_DIR}`,
      producer: 'frontmatter-validator',
      targetScope: TARGET_SCOPE,
      legacy: {
        valid: false,
        summary: {
          total: 0,
          valid: 0,
          invalid: 0,
          message: `Rules directory not found: ${RULES_DIR}`,
          totals: {
            total_files: 0,
            valid_files: 0,
            invalid_files: 0
          }
        },
        files: []
      }
    });
    process.exit(1);
  }

  try {
    const mdFiles = fs.readdirSync(RULES_DIR)
      .filter(f => f.endsWith('.md'))
      .map(f => path.join(RULES_DIR, f));

    const results = mdFiles.map(validateFile);
    const report = buildGateReport(results);
    emitGateResult(report, { format: outputFormat });
    process.exit(report.exit_code);
  } catch (error) {
    emitGateFailure({
      gateId: GATE_ID,
      format: outputFormat,
      exitCode: 1,
      message: 'Frontmatter validator failed before producing a valid report',
      errorMessage: error.message,
      errorDetails: {
        stack: error.stack
      },
      producer: 'frontmatter-validator',
      targetScope: TARGET_SCOPE,
      legacy: {
        valid: false,
        summary: {
          total: 0,
          valid: 0,
          invalid: 0,
          message: 'Frontmatter validator failed before producing a valid report',
          totals: {
            total_files: 0,
            valid_files: 0,
            invalid_files: 0
          }
        },
        files: []
      }
    });
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { validateFile, parseFrontmatter };
