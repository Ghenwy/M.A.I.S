#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ Stack Compatibility Checker v1.0
 * Valida compatibilidad de stack tecnologico usando matriz de reglas
 *
 * Usage:
 *   node stack-compatibility.js --stack "react,nodejs,postgresql"
 *   node stack-compatibility.js --stack "react,vue" --output json
 *
 * Exit codes:
 *   0: Valid stack (may have warnings)
 *   1: Invalid stack (conflicts found)
 *   2: Parameter error
 */

const fs = require('fs');
const path = require('path');

const MATRIX_PATH = path.join(__dirname, '../../../templates/schemas/specs/stack-compatibility-matrix.json');

/**
 * @owner mais_tech_one
 * Load compatibility matrix
 */
function loadMatrix() {
  try {
    const data = fs.readFileSync(MATRIX_PATH, 'utf8');
    return JSON.parse(data);
  } catch (e) {
    console.error('ERROR: Cannot load stack-compatibility-matrix.json');
    console.error('Path:', MATRIX_PATH);
    process.exit(2);
  }
}

/**
 * @owner mais_tech_one
 * Normalize stack name
 */
function normalizeStack(stack) {
  return stack.toLowerCase()
    // Specific replacements FIRST (before removing dots)
    .replace('node.js', 'nodejs')
    .replace('react.js', 'react')
    .replace('next.js', 'nextjs')
    .replace('reactnative', 'react-native')
    // Then remove hyphens and spaces
    .replace(/[-\s]/g, '')
    // Then handle remaining patterns
    .replace(/^node$/, 'nodejs')
    .replace(/^next$/, 'nextjs')
    .replace('postgres', 'postgresql');
}

/**
 * @owner mais_tech_one
 * Categorize stack entries
 */
function categorizeStacks(stacks, categories) {
  const categorized = {};
  for (const [category, members] of Object.entries(categories)) {
    const normalizedMembers = members.map(m => normalizeStack(m));
    const found = stacks.filter(s => normalizedMembers.includes(normalizeStack(s)));
    if (found.length > 0) {
      categorized[category] = found;
    }
  }
  return categorized;
}

/**
 * @owner mais_tech_one
 * Validate stack combination
 */
function validateStack(stackInput, matrix) {
  const stacks = stackInput.split(',').map(s => s.trim()).filter(Boolean);
  const normalized = stacks.map(normalizeStack);

  const result = {
    valid: true,
    errors: [],
    warnings: [],
    suggestions: [],
    confidence: 1.0,
    stacks: stacks,
    normalized: normalized,
    categories: {}
  };

  // Categorize
  result.categories = categorizeStacks(stacks, matrix.categories);

  // Check category conflicts
  for (const conflict of matrix.rules.conflicts) {
    const conflictStacks = conflict.stacks.map(normalizeStack);
    const found = normalized.filter(s => conflictStacks.includes(s));

    if (found.length > conflict.max_allowed) {
      const msg = conflict.message.replace('{conflicting}', found.join(', '));
      if (conflict.severity === 'error') {
        result.errors.push({ type: conflict.type, message: msg, stacks: found });
        result.valid = false;
      } else {
        result.warnings.push({ type: conflict.type, message: msg, stacks: found });
      }
    }
  }

  // Check pairwise conflicts
  for (const stack of normalized) {
    const compat = matrix.compatibility_matrix[stack];
    if (compat) {
      for (const other of normalized) {
        if (other !== stack && compat.conflicts?.includes(other)) {
          result.errors.push({
            type: 'pairwise_conflict',
            message: `${stack} conflicts with ${other}`,
            stacks: [stack, other]
          });
          result.valid = false;
        }
      }
    }
  }

  // Generate recommendations
  const frontend = normalized.find(s => matrix.categories.frontend?.includes(s));
  const backend = normalized.find(s => matrix.categories.backend?.includes(s));

  if (frontend && backend) {
    for (const pair of matrix.rules.recommendations[0].pairs) {
      if (normalizeStack(pair.frontend) === frontend && normalizeStack(pair.backend) === backend) {
        result.suggestions.push({
          type: 'fullstack_pairing',
          message: `Good pairing: ${pair.notes}`,
          confidence: pair.confidence
        });
        result.confidence = Math.min(result.confidence, pair.confidence);
        break;
      }
    }
  }

  // Suggest enhancements
  for (const enhancement of matrix.rules.enhancements) {
    for (const rule of enhancement.rules) {
      const hasAll = rule.with.every(w => normalized.includes(normalizeStack(w)));
      if (hasAll) {
        const missing = rule.suggest.filter(s => !normalized.includes(normalizeStack(s)));
        if (missing.length > 0) {
          result.suggestions.push({
            type: enhancement.type,
            message: `Consider adding: ${missing.join(', ')}`,
            suggestions: missing,
            confidence: rule.confidence
          });
        }
      }
    }
  }

  return result;
}

/**
 * @owner mais_tech_one
 * Format output as text
 */
function formatText(r) {
  const lines = [
    'MAIS+ Stack Compatibility Check',
    '================================',
    `Stack: ${r.stacks.join(', ')}`,
    `Status: ${r.valid ? 'VALID' : 'INVALID'}`,
    `Confidence: ${(r.confidence * 100).toFixed(0)}%`,
    ''
  ];

  if (r.errors.length > 0) {
    lines.push('ERRORS:');
    r.errors.forEach(e => lines.push(`  [X] ${e.message}`));
    lines.push('');
  }

  if (r.warnings.length > 0) {
    lines.push('WARNINGS:');
    r.warnings.forEach(w => lines.push(`  [!] ${w.message}`));
    lines.push('');
  }

  if (r.suggestions.length > 0) {
    lines.push('SUGGESTIONS:');
    r.suggestions.forEach(s => lines.push(`  [*] ${s.message}`));
    lines.push('');
  }

  return lines.join('\n');
}

/**
 * @owner mais_tech_one
 * Main CLI handler
 */
function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log(`
MAIS+ Stack Compatibility Checker v1.0

USAGE:
  node stack-compatibility.js --stack "react,nodejs,postgresql" [OPTIONS]

OPTIONS:
  --stack <STACK>    Comma-separated list of technologies (required)
  --output <FORMAT>  text (default), json
  --help, -h         Show this help

EXAMPLES:
  node stack-compatibility.js --stack "react,nodejs,postgresql"
  node stack-compatibility.js --stack "react,vue" --output json
  node stack-compatibility.js --stack "react-native,flutter"

EXIT CODES:
  0: Valid stack (may have warnings)
  1: Invalid stack (conflicts found)
  2: Parameter error
`);
    process.exit(0);
  }

  const stackIndex = args.indexOf('--stack');
  const outputIndex = args.indexOf('--output');

  if (stackIndex === -1 || !args[stackIndex + 1]) {
    console.error('ERROR: --stack is required');
    process.exit(2);
  }

  const stackInput = args[stackIndex + 1];
  const output = outputIndex !== -1 && args[outputIndex + 1] ? args[outputIndex + 1] : 'text';

  const matrix = loadMatrix();
  const result = validateStack(stackInput, matrix);

  if (output === 'json') {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(formatText(result));
  }

  process.exit(result.valid ? 0 : 1);
}

if (require.main === module) {
  main();
}

module.exports = {
  validateStack,
  loadMatrix,
  normalizeStack
};
