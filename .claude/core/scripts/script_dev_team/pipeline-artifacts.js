#!/usr/bin/env node
'use strict';
/**
 * @owner mais_dev_team
 * MAIS+ Pipeline Artifacts Script v1.0
 * P0: Detect and validate PRD/Plan artifacts, state bridge management
 *
 * Usage:
 *   node pipeline-artifacts.js --detect-prd --project-id <id>
 *   node pipeline-artifacts.js --detect-plan --project-id <id>
 *   node pipeline-artifacts.js --validate-artifact --path <path> --type <type>
 *   node pipeline-artifacts.js --apply-state-bridge --manifest <path>
 *
 * Output: JSON { success, ... }
 */

const fs = require('fs');
const path = require('path');
const { readJson, writeJson, ensureDir } = require('../shared/file-utils');
const { getProjectRoot } = require('../shared/project-root');
const logger = require('../../utils/logger');

const PROJECT_ROOT = getProjectRoot();
const ARTIFACTS_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'commands', 'mais_dev_team', 'artifacts');

/**
 * Parse CLI arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const result = {
    mode: null,
    projectId: null,
    artifactPath: null,
    artifactType: null,
    manifestPath: null,
    output: 'json'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--detect-prd') {
      result.mode = 'detect-prd';
    } else if (arg === '--detect-plan') {
      result.mode = 'detect-plan';
    } else if (arg === '--validate-artifact') {
      result.mode = 'validate-artifact';
    } else if (arg === '--apply-state-bridge') {
      result.mode = 'apply-state-bridge';
    } else if (arg === '--project-id' && args[i + 1]) {
      result.projectId = args[++i];
    } else if (arg === '--path' && args[i + 1]) {
      result.artifactPath = args[++i];
    } else if (arg === '--type' && args[i + 1]) {
      result.artifactType = args[++i];
    } else if (arg === '--manifest' && args[i + 1]) {
      result.manifestPath = args[++i];
    } else if (arg === '--output' && args[i + 1]) {
      result.output = args[++i];
    }
  }

  return result;
}

/**
 * Detect PRD artifact location
 */
function detectPrd(projectId) {
  if (!projectId) {
    return {
      success: false,
      error: 'MISSING-PROJECT-ID',
      message: '--project-id argument required'
    };
  }

  // Standard PRD locations
  const possiblePaths = [
    path.join(PROJECT_ROOT, '.claude', 'Framework', 'commands', 'mais_prd_gen', projectId, 'prd.json'),
    path.join(PROJECT_ROOT, 'docs', 'PRD.md'),
    path.join(PROJECT_ROOT, 'PRD.json')
  ];

  const found = possiblePaths.find(p => fs.existsSync(p));

  return {
    success: true,
    project_id: projectId,
    found: !!found,
    prd_path: found || null,
    possible_paths: possiblePaths,
    detected_at: new Date().toISOString()
  };
}

/**
 * Detect Plan artifact location
 */
function detectPlan(projectId) {
  if (!projectId) {
    return {
      success: false,
      error: 'MISSING-PROJECT-ID',
      message: '--project-id argument required'
    };
  }

  // Standard Plan locations
  const possiblePaths = [
    path.join(PROJECT_ROOT, '.claude', 'Framework', 'commands', 'mais_plan_creator', projectId, 'plan.json'),
    path.join(PROJECT_ROOT, '.claude', 'Framework', 'commands', 'mais_plan_creator_atdd', projectId, 'plan.json'),
    path.join(PROJECT_ROOT, 'docs', 'PLAN.md'),
    path.join(PROJECT_ROOT, 'PLAN.json')
  ];

  const found = possiblePaths.find(p => fs.existsSync(p));

  return {
    success: true,
    project_id: projectId,
    found: !!found,
    plan_path: found || null,
    possible_paths: possiblePaths,
    detected_at: new Date().toISOString()
  };
}

/**
 * Validate artifact file
 */
function validateArtifact(artifactPath, artifactType) {
  const exists = fs.existsSync(artifactPath);

  if (!exists) {
    return {
      success: true,
      exists: false,
      path: artifactPath,
      type: artifactType,
      is_valid: false,
      reason: 'File does not exist'
    };
  }

  try {
    const content = fs.readFileSync(artifactPath, 'utf8');

    // Try to parse as JSON
    let isValidJson = false;
    try {
      JSON.parse(content);
      isValidJson = true;
    } catch (e) {
      isValidJson = false;
    }

    // Check file size
    const stat = fs.statSync(artifactPath);
    const sizeKb = stat.size / 1024;

    return {
      success: true,
      exists: true,
      path: artifactPath,
      type: artifactType,
      is_valid: isValidJson || artifactType === 'md',
      is_json: isValidJson,
      size_bytes: stat.size,
      size_kb: sizeKb.toFixed(2),
      validated_at: new Date().toISOString()
    };
  } catch (e) {
    return {
      success: false,
      error: 'VALIDATION-ERROR',
      message: e.message,
      path: artifactPath
    };
  }
}

/**
 * Apply state bridge from manifest
 */
function applyStateBridge(manifestPath) {
  if (!fs.existsSync(manifestPath)) {
    return {
      success: false,
      error: 'MANIFEST-NOT-FOUND',
      message: `Manifest file not found: ${manifestPath}`
    };
  }

  try {
    const manifest = readJson(manifestPath);
    if (!manifest) {
      return {
        success: false,
        error: 'INVALID-MANIFEST',
        message: 'Failed to parse manifest JSON'
      };
    }

    // Write state bridge markers
    ensureDir(ARTIFACTS_DIR);
    const bridgePath = path.join(ARTIFACTS_DIR, 'state-bridge.json');
    const bridge = {
      manifest_path: manifestPath,
      artifact_count: manifest.artifacts ? manifest.artifacts.length : 0,
      applied_at: new Date().toISOString(),
      manifest: manifest
    };

    writeJson(bridgePath, bridge);

    return {
      success: true,
      bridge_path: bridgePath,
      artifacts_registered: manifest.artifacts ? manifest.artifacts.length : 0,
      applied_at: new Date().toISOString()
    };
  } catch (e) {
    return {
      success: false,
      error: 'APPLY-ERROR',
      message: e.message
    };
  }
}

/**
 * Main execution
 */
function main() {
  const args = parseArgs();

  try {
    let output = { success: true };

    switch (args.mode) {
      case 'detect-prd':
        output = detectPrd(args.projectId);
        break;

      case 'detect-plan':
        output = detectPlan(args.projectId);
        break;

      case 'validate-artifact':
        if (!args.artifactPath || !args.artifactType) {
          output = {
            success: false,
            error: 'MISSING-ARGS',
            message: '--path and --type arguments required'
          };
          break;
        }
        output = validateArtifact(args.artifactPath, args.artifactType);
        break;

      case 'apply-state-bridge':
        if (!args.manifestPath) {
          output = {
            success: false,
            error: 'MISSING-MANIFEST',
            message: '--manifest argument required'
          };
          break;
        }
        output = applyStateBridge(args.manifestPath);
        break;

      default:
        output = {
          success: false,
          error: 'INVALID-MODE',
          message: 'Specify --detect-prd, --detect-plan, --validate-artifact, or --apply-state-bridge'
        };
        break;
    }

    if (args.output === 'json') {
      console.log(JSON.stringify(output));
    } else {
      if (output.success === false) {
        logger.error(`[ERROR] ${output.error}: ${output.message || ''}`);
      } else {
        logger.info(`[OK] ${JSON.stringify(output)}`);
      }
    }

    process.exit(output.success ? 0 : 1);
  } catch (error) {
    const output = {
      success: false,
      error: 'EXECUTION-ERROR',
      message: error.message
    };
    logger.error(JSON.stringify(output));
    process.exit(1);
  }
}

main();
