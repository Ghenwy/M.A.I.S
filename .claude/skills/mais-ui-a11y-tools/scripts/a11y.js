#!/usr/bin/env node
/**
 * MAIS+ a11y checks with measurable output.
 *
 *   a11y.js contrast --fg <color> --bg <color> [--level AA|AAA] [--large]
 *   a11y.js rtl <dir>
 *   a11y.js focus <dir>
 *
 * stdout carries one JSON document. Exit 0 = OK, 1 = findings, 2 = usage error.
 * Colors come only from the arguments: nothing is inferred or defaulted.
 */

const fs = require('fs');
const path = require('path');

const EXIT_OK = 0;
const EXIT_FINDINGS = 1;
const EXIT_USAGE = 2;

const IGNORED_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'coverage']);
const STYLE_EXTENSIONS = new Set(['.css', '.scss', '.svelte', '.vue']);

const CONTRAST_THRESHOLDS = {
  AA: { normal: 4.5, large: 3 },
  AAA: { normal: 7, large: 4.5 }
};

const RTL_RULES = [
  { id: 'margin-physical', regex: /\bmargin-(left|right)\s*:/, use: 'margin-inline-start / margin-inline-end' },
  { id: 'padding-physical', regex: /\bpadding-(left|right)\s*:/, use: 'padding-inline-start / padding-inline-end' },
  { id: 'border-physical', regex: /\bborder-(left|right)(-(width|style|color))?\s*:/, use: 'border-inline-start / border-inline-end' },
  { id: 'inset-physical', regex: /(^|[;{\s])(left|right)\s*:/, use: 'inset-inline-start / inset-inline-end' },
  { id: 'float-physical', regex: /\bfloat\s*:\s*(left|right)\b/, use: 'float: inline-start / inline-end' },
  { id: 'text-align-physical', regex: /\btext-align\s*:\s*(left|right)\b/, use: 'text-align: start / end' }
];

const OUTLINE_REMOVED = /\boutline(-width)?\s*:\s*(none|0)(px)?\s*(!important)?\s*(;|$|})/;
const FOCUS_VISIBLE = /:focus-visible/;

class UsageError extends Error {}

function parseHex(value) {
  const digits = value.slice(1);
  const isShort = /^[0-9a-fA-F]{3}$/.test(digits);
  const isLong = /^[0-9a-fA-F]{6}$/.test(digits);
  if (!isShort && !isLong) {
    throw new UsageError(`Unsupported color "${value}": use #rgb, #rrggbb or rgb(r, g, b). Colors with alpha cannot be measured without the backdrop.`);
  }
  const expanded = isShort ? digits.split('').map(char => char + char).join('') : digits;
  const r = parseInt(expanded.slice(0, 2), 16);
  const g = parseInt(expanded.slice(2, 4), 16);
  const b = parseInt(expanded.slice(4, 6), 16);
  return { r, g, b };
}

function parseRgb(value) {
  const match = value.match(/^rgb\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*\)$/);
  if (!match) {
    throw new UsageError(`Unsupported color "${value}": use #rgb, #rrggbb or rgb(r, g, b).`);
  }
  const channels = match.slice(1, 4).map(Number);
  const outOfRange = channels.some(channel => channel > 255);
  if (outOfRange) {
    throw new UsageError(`Color "${value}" has a channel above 255.`);
  }
  return { r: channels[0], g: channels[1], b: channels[2] };
}

function parseColor(value) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new UsageError('Missing color value.');
  }
  const trimmed = value.trim();
  if (trimmed.startsWith('#')) {
    return parseHex(trimmed);
  }
  return parseRgb(trimmed);
}

function linearize(channel) {
  const srgb = channel / 255;
  if (srgb <= 0.03928) {
    return srgb / 12.92;
  }
  return Math.pow((srgb + 0.055) / 1.055, 2.4);
}

function relativeLuminance(color) {
  const red = linearize(color.r);
  const green = linearize(color.g);
  const blue = linearize(color.b);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastRatio(foreground, background) {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return (lighter + 0.05) / (darker + 0.05);
}

function checkContrast(options) {
  const level = options.level || 'AA';
  const thresholds = CONTRAST_THRESHOLDS[level];
  if (!thresholds) {
    throw new UsageError(`Unknown level "${level}": use AA or AAA.`);
  }
  const foreground = parseColor(options.fg);
  const background = parseColor(options.bg);
  const exactRatio = contrastRatio(foreground, background);
  // Truncate, never round up: 4.499 must not be reported as 4.5.
  const ratio = Math.floor(exactRatio * 100) / 100;
  const size = options.large ? 'large' : 'normal';
  const required = thresholds[size];
  const pass = exactRatio >= required;
  return { check: 'contrast', fg: options.fg, bg: options.bg, ratio, level, size, required, pass };
}

function listStyleFiles(root) {
  const found = [];
  const pending = [root];
  while (pending.length > 0) {
    const current = pending.pop();
    const entries = fs.readdirSync(current, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        if (!IGNORED_DIRS.has(entry.name)) {
          pending.push(fullPath);
        }
        continue;
      }
      const extension = path.extname(entry.name);
      if (entry.isFile() && STYLE_EXTENSIONS.has(extension)) {
        found.push(fullPath);
      }
    }
  }
  return found.sort();
}

function resolveRoot(dir) {
  if (!dir) {
    throw new UsageError('Missing directory argument.');
  }
  const root = path.resolve(dir);
  const exists = fs.existsSync(root);
  if (!exists || !fs.statSync(root).isDirectory()) {
    throw new UsageError(`Not a directory: ${dir}`);
  }
  return root;
}

function scanRtl(dir) {
  const root = resolveRoot(dir);
  const files = listStyleFiles(root);
  const findings = [];
  for (const file of files) {
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    lines.forEach((line, index) => {
      for (const rule of RTL_RULES) {
        if (rule.regex.test(line)) {
          const relative = path.relative(root, file);
          const snippet = line.trim().slice(0, 120);
          findings.push({ file: relative, line: index + 1, rule: rule.id, snippet, use: rule.use });
        }
      }
    });
  }
  return { check: 'rtl', root: dir, filesScanned: files.length, total: findings.length, pass: findings.length === 0, findings };
}

function scanFocus(dir) {
  const root = resolveRoot(dir);
  const files = listStyleFiles(root);
  const findings = [];
  let filesWithFocusVisible = 0;
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const hasFocusVisible = FOCUS_VISIBLE.test(content);
    if (hasFocusVisible) {
      filesWithFocusVisible += 1;
      continue;
    }
    const lines = content.split('\n');
    lines.forEach((line, index) => {
      if (OUTLINE_REMOVED.test(line)) {
        const relative = path.relative(root, file);
        const snippet = line.trim().slice(0, 120);
        findings.push({ file: relative, line: index + 1, rule: 'outline-removed-without-focus-visible', snippet });
      }
    });
  }
  return {
    check: 'focus',
    root: dir,
    filesScanned: files.length,
    filesWithFocusVisible,
    total: findings.length,
    pass: findings.length === 0,
    findings
  };
}

function parseFlags(argv) {
  const flags = { positional: [] };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === '--large') {
      flags.large = true;
    } else if (token === '--fg' || token === '--bg' || token === '--level') {
      const name = token.slice(2);
      flags[name] = argv[index + 1];
      index += 1;
    } else {
      flags.positional.push(token);
    }
  }
  return flags;
}

function run(argv) {
  const command = argv[0];
  const flags = parseFlags(argv.slice(1));
  if (command === 'contrast') {
    return checkContrast(flags);
  }
  if (command === 'rtl') {
    return scanRtl(flags.positional[0]);
  }
  if (command === 'focus') {
    return scanFocus(flags.positional[0]);
  }
  throw new UsageError('Usage: a11y.js contrast --fg <color> --bg <color> [--level AA|AAA] [--large] | rtl <dir> | focus <dir>');
}

function main() {
  try {
    const result = run(process.argv.slice(2));
    const payload = JSON.stringify(result, null, 2);
    process.stdout.write(payload + '\n');
    process.exitCode = result.pass ? EXIT_OK : EXIT_FINDINGS;
  } catch (error) {
    if (error instanceof UsageError) {
      process.stderr.write(`[ERROR] ${error.message}\n`);
      process.exitCode = EXIT_USAGE;
      return;
    }
    throw error;
  }
}

if (require.main === module) {
  main();
}

module.exports = { parseColor, contrastRatio, checkContrast, scanRtl, scanFocus, UsageError };
