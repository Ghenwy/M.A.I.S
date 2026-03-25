#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_one
 * MAIS+ PRD Detector v1.0
 * Auto-detects the most recent PRD spec for plan creation
 *
 * Usage:
 *   node prd-detector.js
 *   node prd-detector.js --path explicit/path/to/spec.json
 *   node prd-detector.js --project-id web-auth-0001
 *   node prd-detector.js --output json
 *
 * Exit codes:
 *   0: Success
 *   1: No PRD found / Invalid spec
 */

const fs = require('fs');
const path = require('path');

// Import shared utilities
const { readJson, fileExists } = require('../shared/file-utils');
const logger = require('../../utils/logger');

const PRD_DIR = path.resolve(__dirname, '../../../Framework/commands/mais_prd_gen');
const PROJECT_ID_PATTERN = /^[a-z]+-[a-z0-9-]+-[0-9]{4}$/;

/**
 * @owner mais_tech_one
 * Get all PRD specs in the directory using shared utilities
 */
function getPrdSpecs() {
  if (!fileExists(PRD_DIR)) {
    return [];
  }

  const files = fs.readdirSync(PRD_DIR)
    .filter(f => f.endsWith('.json') && !f.startsWith('.'))
    .map(f => ({
      path: path.join(PRD_DIR, f),
      file: f,
      mtime: fs.statSync(path.join(PRD_DIR, f)).mtime.getTime()
    }))
    .sort((a, b) => b.mtime - a.mtime); // Most recent first

  return files;
}

/**
 * @owner mais_tech_one
 * Validate a PRD spec has required fields using shared utilities
 */
function validateSpec(specPath) {
  try {
    const data = readJson(specPath);

    const required = ['metadata', 'objective', 'useCases', 'architecture'];
    const missing = required.filter(f => !data[f]);

    if (missing.length > 0) {
      return { valid: false, error: `Missing: ${missing.join(', ')}` };
    }

    if (!data.metadata?.project_id?.match(PROJECT_ID_PATTERN)) {
      return { valid: false, error: 'Invalid project_id format' };
    }

    return { valid: true, spec: data };
  } catch (e) {
    return { valid: false, error: e.message };
  }
}

/**
 * @owner mais_tech_one
 * Detect most recent PRD spec
 */
function detectPrd(options = {}) {
  // If explicit path provided
  if (options.path) {
    const validation = validateSpec(options.path);
    if (!validation.valid) {
      return {
        found: false,
        error: `Invalid spec at ${options.path}: ${validation.error}`
      };
    }
    return {
      found: true,
      path: options.path,
      project_id: validation.spec.metadata.project_id,
      scope: validation.spec.metadata.scope || 'mvp',
      stack: validation.spec.metadata.stack || [],
      source: 'explicit'
    };
  }

  // If project_id provided, search for matching file using shared utilities
  if (options.projectId) {
    const specPath = path.join(PRD_DIR, `${options.projectId}.json`);
    if (fileExists(specPath)) {
      const validation = validateSpec(specPath);
      if (validation.valid) {
        return {
          found: true,
          path: specPath,
          project_id: validation.spec.metadata.project_id,
          scope: validation.spec.metadata.scope || 'mvp',
          stack: validation.spec.metadata.stack || [],
          source: 'project_id'
        };
      }
    }
  }

  // Auto-detect most recent
  const specs = getPrdSpecs();

  if (specs.length === 0) {
    return {
      found: false,
      error: 'No PRD specs found in mais_prd_gen directory',
      search_path: PRD_DIR
    };
  }

  // Find first valid spec
  for (const spec of specs) {
    const validation = validateSpec(spec.path);
    if (validation.valid) {
      return {
        found: true,
        path: spec.path,
        project_id: validation.spec.metadata.project_id,
        scope: validation.spec.metadata.scope || 'mvp',
        stack: validation.spec.metadata.stack || [],
        source: 'auto_detect',
        mtime: new Date(spec.mtime).toISOString()
      };
    }
  }

  // Fallback: scan .claude/Framework/docs/ for markdown PRDs (issue #94 Option B)
  const DOCS_DIR = path.resolve(__dirname, '../../../Framework/docs');
  if (fileExists(DOCS_DIR)) {
    const mdFiles = fs.readdirSync(DOCS_DIR)
      .filter(f => f.startsWith('PRD-') && f.endsWith('.md'))
      .map(f => ({
        path: path.join(DOCS_DIR, f),
        file: f,
        mtime: fs.statSync(path.join(DOCS_DIR, f)).mtime.getTime()
      }))
      .sort((a, b) => b.mtime - a.mtime);

    if (mdFiles.length > 0) {
      const latest = mdFiles[0];
      const projectId = latest.file.replace(/^PRD-/, '').replace(/\.md$/, '');
      return {
        found: true,
        path: latest.path,
        project_id: projectId,
        scope: 'unknown',
        stack: [],
        source: 'md_fallback',
        mtime: new Date(latest.mtime).toISOString(),
        warning: 'PRD found as .md in docs/. JSON format preferred. Run /mais_prd_gen to regenerate as JSON.'
      };
    }
  }

  return {
    found: false,
    error: 'No valid PRD specs found',
    candidates: specs.length
  };
}

/**
 * @owner mais_tech_one
 * Format output as text
 */
function formatText(r) {
  if (!r.found) {
    return `ERROR: ${r.error}`;
  }

  const lines = [
    'MAIS+ PRD Detector',
    '==================',
    `Path: ${r.path}`,
    `Project ID: ${r.project_id}`,
    `Scope: ${r.scope}`,
    `Stack: ${r.stack.join(', ') || 'none'}`,
    `Source: ${r.source}`,
    r.mtime ? `Modified: ${r.mtime}` : ''
  ].filter(Boolean);

  return lines.join('\n');
}

/**
 * @owner mais_tech_one
 * Main CLI handler
 */
function main() {
  const args = process.argv.slice(2);

  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
MAIS+ PRD Detector v1.0

USAGE:
  node prd-detector.js [OPTIONS]

OPTIONS:
  --path <PATH>        Explicit path to PRD spec
  --project-id <ID>    Find by project ID
  --output <FORMAT>    text (default), json
  --help, -h           Show this help

EXAMPLES:
  node prd-detector.js
  node prd-detector.js --project-id web-auth-0001
  node prd-detector.js --path ./my-spec.json --output json

OUTPUT:
  Returns path to PRD spec and basic metadata for plan creation
`);
    process.exit(0);
  }

  const pathIndex = args.indexOf('--path');
  const projectIdIndex = args.indexOf('--project-id');
  const outputIndex = args.indexOf('--output');

  const options = {
    path: pathIndex !== -1 && args[pathIndex + 1] ? args[pathIndex + 1] : null,
    projectId: projectIdIndex !== -1 && args[projectIdIndex + 1] ? args[projectIdIndex + 1] : null
  };

  const result = detectPrd(options);
  const output = outputIndex !== -1 && args[outputIndex + 1] ? args[outputIndex + 1] : 'text';

  if (!result.found) {
    if (output === 'json') {
      console.log(JSON.stringify(result));
    } else {
      logger.error(`ERROR: ${result.error}`);
    }
    process.exit(1);
  }

  if (output === 'json') {
    console.log(JSON.stringify(result));
  } else {
    console.log(formatText(result));
  }

  process.exit(0);
}

if (require.main === module) {
  main();
}

module.exports = {
  detectPrd,
  validateSpec,
  getPrdSpecs,
  PROJECT_ID_PATTERN
};
