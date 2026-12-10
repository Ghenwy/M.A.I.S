#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * Memory Health Check Command - MAIS+ Framework
 * Validates all 3 Memory files: schema, size, corruption, duplicates
 *
 * MR5 from 10x Analysis session-1
 *
 * Usage:
 *   node memory-check.js           # Full health check
 *   node memory-check.js --fix     # Suggest fixes
 *   node memory-check.js --ci      # CI mode (exit 1 on fail)
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('../shared/file-utils');
const {
  listAgentMemoryEntries,
  listFrameworkMemoryEntries,
  listMaisPatterns
} = require('../shared/memory-normalizers');

const PROJECT_ROOT = process.cwd();
const MEMORY_DIR = path.join(PROJECT_ROOT, '.claude', 'Memory');

const MEMORY_FILES = ['frameworkMemory.json', 'maisMemory.json', 'agentMemory.json'];

const LIMITS = {
  maxFileSize: 5 * 1024 * 1024, // 5MB
  maxEntries: 10000,
  minEntries: 0,
  maxDuplicateRatio: 0.1 // 10%
};

function listEntries(filename, data) {
  if (filename === 'agentMemory.json') {
    return listAgentMemoryEntries(data);
  }
  if (filename === 'frameworkMemory.json') {
    return listFrameworkMemoryEntries(data);
  }
  const patterns = listMaisPatterns(data);
  return [...patterns.positive, ...patterns.negative];
}

function checkHealth() {
  const report = {
    timestamp: new Date().toISOString(),
    status: 'healthy',
    files: {},
    issues: [],
    suggestions: []
  };

  for (const filename of MEMORY_FILES) {
    const filePath = path.join(MEMORY_DIR, filename);
    const fileReport = {
      exists: false,
      valid: false,
      size: 0,
      entries: 0,
      issues: [],
      suggestions: []
    };

    // Check existence
    if (!fs.existsSync(filePath)) {
      fileReport.issues.push('File not found');
      report.issues.push(`${filename}: File not found`);
      report.status = 'unhealthy';
      report.files[filename] = fileReport;
      continue;
    }

    fileReport.exists = true;

    // Check size
    const stats = fs.statSync(filePath);
    fileReport.size = stats.size;

    if (stats.size > LIMITS.maxFileSize) {
      fileReport.issues.push(`File too large: ${(stats.size / 1024 / 1024).toFixed(2)}MB > ${LIMITS.maxFileSize / 1024 / 1024}MB`);
      fileReport.suggestions.push('Consider archiving old entries');
    }

    // Check JSON validity
    let data;
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      JSON.parse(content);
      // readJson unwraps the versioned envelope the writers produce
      data = readJson(filePath);
      fileReport.valid = true;
    } catch (error) {
      fileReport.issues.push(`JSON parse error: ${error.message}`);
      fileReport.suggestions.push('Run: node -e "JSON.parse(require(\'fs\').readFileSync(\'path\'))" to debug');
const logger = require('../../utils/logger');
      report.issues.push(`${filename}: Invalid JSON`);
      report.status = 'unhealthy';
      report.files[filename] = fileReport;
      continue;
    }

    // Count entries
    const entries = listEntries(filename, data);

    fileReport.entries = entries.length;

    if (entries.length > LIMITS.maxEntries) {
      fileReport.issues.push(`Too many entries: ${entries.length} > ${LIMITS.maxEntries}`);
      fileReport.suggestions.push('Archive old entries to reduce size');
    }

    // Check for duplicates
    const ids = entries.map(e => e.id).filter(Boolean);
    const uniqueIds = new Set(ids);
    const duplicateRatio = ids.length > 0 ? (ids.length - uniqueIds.size) / ids.length : 0;

    if (duplicateRatio > LIMITS.maxDuplicateRatio) {
      fileReport.issues.push(`High duplicate ratio: ${(duplicateRatio * 100).toFixed(1)}%`);
      fileReport.suggestions.push('Remove duplicate entries by ID');
    }

    // Check entry integrity
    let malformed = 0;
    for (const entry of entries.slice(0, 100)) { // Check first 100
      if (typeof entry !== 'object' || entry === null) {
        malformed++;
        continue;
      }
      // Basic required fields check
      if (!entry.id && !entry.timestamp) {
        malformed++;
      }
    }

    if (malformed > 0) {
      fileReport.issues.push(`${malformed} malformed entries in sample`);
      fileReport.suggestions.push('Review and fix malformed entries');
    }

    // Update overall status
    if (fileReport.issues.length > 0) {
      report.status = report.status === 'healthy' ? 'degraded' : report.status;
    }

    report.files[filename] = fileReport;
  }

  // Summary
  const allValid = Object.values(report.files).every(f => f.valid);
  const totalIssues = Object.values(report.files).reduce((sum, f) => sum + f.issues.length, 0);

  report.summary = {
    filesChecked: MEMORY_FILES.length,
    validFiles: Object.values(report.files).filter(f => f.valid).length,
    totalIssues,
    allValid
  };

  return report;
}

function formatOutput(report, showFixes) {
  const lines = [
    '=== MEMORY HEALTH CHECK ===',
    `Status: ${report.status.toUpperCase()}`,
    `Timestamp: ${report.timestamp}`,
    ''
  ];

  for (const [filename, file] of Object.entries(report.files)) {
    const status = file.valid ? '[OK]' : file.exists ? '[WARN]' : '[MISSING]';
    lines.push(`${status} ${filename}`);
    lines.push(`    Size: ${(file.size / 1024).toFixed(2)}KB | Entries: ${file.entries}`);

    if (file.issues.length > 0) {
      for (const issue of file.issues) {
        lines.push(`    Issue: ${issue}`);
      }
    }

    if (showFixes && file.suggestions.length > 0) {
      for (const suggestion of file.suggestions) {
        lines.push(`    Fix: ${suggestion}`);
      }
    }

    lines.push('');
  }

  lines.push('--- Summary ---');
  lines.push(`Files: ${report.summary.validFiles}/${report.summary.filesChecked} valid`);
  lines.push(`Issues: ${report.summary.totalIssues}`);
  lines.push(`Status: ${report.status.toUpperCase()}`);

  return lines.join('\n');
}

function main() {
  const args = process.argv.slice(2);
  const showFixes = args.includes('--fix');
  const ciMode = args.includes('--ci');

  const report = checkHealth();

  // stdout is this CLI's result: one JSON document, or the text report
  if (args.includes('--json')) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  } else {
    process.stdout.write(`${formatOutput(report, showFixes)}\n`);
  }

  // CI mode: exit with error code if unhealthy
  if (ciMode) {
    process.exit(report.status === 'healthy' ? 0 : 1);
  }
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    logger.error('[ERROR]', error.message);
    process.exit(1);
  }
}
