#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * MAIS+ Pipeline Artifacts v1.0
 * Artifact path detection for pipeline phases
 *
 * Usage:
 *   node pipeline-artifacts.js --detect-prd --project-id <id> --output json
 *   node pipeline-artifacts.js --detect-plan --project-id <id> --output json
 *   node pipeline-artifacts.js --detect-analysis --analysis-id <id> --output json
 *   node pipeline-artifacts.js --detect-fix --fix-id <id> --output json
 *   node pipeline-artifacts.js --detect-all --state-path <path> --output json
 *   node pipeline-artifacts.js --validate-artifact --path <path> --type <type> --output json
 *
 * Output: JSON { success, ... }
 */

const fs = require('fs');
const path = require('path');
const { parseCliArgs } = require('../shared/arg-parser');
const { readJson } = require('../shared/file-utils');

// Import shared utilities
const { getProjectRoot } = require('../shared/project-root');
const { executeManifest, executeLatestManifest } = require('../shared/state-bridge');

// Project root detection (using centralized resolver)
const PROJECT_ROOT = getProjectRoot();

// Artifact directories
const ARTIFACT_DIRS = {
  prd: path.join(PROJECT_ROOT, '.claude', 'Framework', 'commands', 'mais_prd_gen'),
  plan: path.join(PROJECT_ROOT, '.claude', 'Framework', 'commands', 'mais_plan_creator'),
  analysis: path.join(PROJECT_ROOT, '.claude', 'Framework', 'commands', 'mais_analyst_debug'),
  fix: path.join(PROJECT_ROOT, '.claude', 'Framework', 'commands', 'mais_fixer')
};

/**
 * @owner mais_ops_docs_one
 * Parse CLI arguments using shared utility
 */
function parseArgs() {
  const ARG_DEFS = [
    { flag: '--detect-prd', type: 'boolean', default: false },
    { flag: '--detect-plan', type: 'boolean', default: false },
    { flag: '--detect-analysis', type: 'boolean', default: false },
    { flag: '--detect-fix', type: 'boolean', default: false },
    { flag: '--detect-all', type: 'boolean', default: false },
    { flag: '--validate-artifact', type: 'boolean', default: false },
    { flag: '--apply-state-bridge', type: 'boolean', default: false },
    { flag: '--project-id', type: 'string', default: null },
    { flag: '--analysis-id', type: 'string', default: null },
    { flag: '--fix-id', type: 'string', default: null },
    { flag: '--state-path', type: 'string', default: null },
    { flag: '--path', type: 'string', default: null },
    { flag: '--type', type: 'string', default: null },
    { flag: '--manifest', type: 'string', default: null },
    { flag: '--manifest-dir', type: 'string', default: null },
    { flag: '--output', type: 'string', default: 'json' },
    { flag: '--help', type: 'boolean', default: false }
  ];

  const parsed = parseCliArgs(ARG_DEFS, process.argv.slice(2));

  // Determine command
  let command = null;
  if (parsed['detect-prd']) command = 'detect-prd';
  else if (parsed['detect-plan']) command = 'detect-plan';
  else if (parsed['detect-analysis']) command = 'detect-analysis';
  else if (parsed['detect-fix']) command = 'detect-fix';
  else if (parsed['detect-all']) command = 'detect-all';
  else if (parsed['validate-artifact']) command = 'validate-artifact';
  else if (parsed['apply-state-bridge']) command = 'apply-state-bridge';
  else if (parsed.help) command = 'help';

  return {
    command,
    projectId: parsed['project-id'],
    analysisId: parsed['analysis-id'],
    fixId: parsed['fix-id'],
    statePath: parsed['state-path'],
    artifactPath: parsed.path,
    artifactType: parsed.type,
    manifestPath: parsed.manifest,
    manifestDir: parsed['manifest-dir'],
    output: parsed.output
  };
}

/**
 * @owner mais_ops_docs_one
 * Print usage information
 */
function printUsage() {
  console.log(`
MAIS+ Pipeline Artifacts - Artifact path detection

Usage:
  node pipeline-artifacts.js --detect-prd --project-id <id>
  node pipeline-artifacts.js --detect-plan --project-id <id>
  node pipeline-artifacts.js --detect-analysis --analysis-id <id>
  node pipeline-artifacts.js --detect-fix --fix-id <id>
  node pipeline-artifacts.js --detect-all --state-path <path>
  node pipeline-artifacts.js --validate-artifact --path <path> --type <type>
  node pipeline-artifacts.js --apply-state-bridge [--manifest <path>]

Commands:
  --detect-prd         Find PRD artifact by project ID
  --detect-plan        Find Plan artifact by project ID
  --detect-analysis    Find Analysis artifact by analysis ID
  --detect-fix         Find Fix artifact by fix ID
  --detect-all         Find all artifacts from state file
  --validate-artifact  Validate artifact exists and is valid
  --apply-state-bridge Execute pending state-bridge manifest (F-012)

Options:
  --project-id         Project identifier (e.g., api-taskmgr-0001)
  --analysis-id        Analysis identifier (e.g., ANALYST-API0-0001)
  --fix-id             Fix identifier (e.g., FIX-API0-0001)
  --state-path         Path to pipeline_context.json
  --path               Artifact path to validate
  --type               Artifact type (prd, plan, analysis, fix)
  --manifest           Explicit path to state-bridge manifest
  --manifest-dir       Directory for auto manifest detection
  --output json        Output as JSON (default)
  --help, -h           Show this help

Exit Codes:
  0 - Success
  1 - Error (see error code in output)
`);
}

/**
 * @owner mais_ops_docs_one
 * Resolve path
 */
function resolvePath(inputPath) {
  if (!inputPath) return null;
  if (path.isAbsolute(inputPath)) return inputPath;
  return path.join(PROJECT_ROOT, inputPath);
}

/**
 * @owner mais_ops_docs_one
 * Find file by pattern in directory
 */
function findByPattern(dir, pattern) {
  if (!fs.existsSync(dir)) return null;

  const files = fs.readdirSync(dir);
  const match = files.find(f => pattern.test(f));

  if (match) {
    return path.join(dir, match);
  }

  // Check subdirectories
  const dirs = fs.readdirSync(dir, { withFileTypes: true })
    .filter(d => d.isDirectory());

  for (const subDir of dirs) {
    const result = findByPattern(path.join(dir, subDir.name), pattern);
    if (result) return result;
  }

  return null;
}

/**
 * @owner mais_ops_docs_one
 * Detect PRD artifact
 */
function detectPrd(projectId) {
  if (!projectId) {
    return {
      success: false,
      error: 'MISSING-PROJECT-ID',
      message: '--project-id is required for --detect-prd'
    };
  }

  const dir = ARTIFACT_DIRS.prd;
  if (!fs.existsSync(dir)) {
    return {
      success: false,
      error: 'DIR-NOT-FOUND',
      message: 'PRD directory not found',
      artifact_type: 'prd'
    };
  }

  // Pattern: {project-slug}-{sequence}.json
  const pattern = new RegExp(`^${projectId}\\.json$`, 'i');
  let artifactPath = findByPattern(dir, pattern);

  // Fallback: search in subdirectories
  if (!artifactPath) {
    const subDirs = fs.readdirSync(dir, { withFileTypes: true })
      .filter(d => d.isDirectory());

    for (const subDir of subDirs) {
      artifactPath = findByPattern(path.join(dir, subDir.name), pattern);
      if (artifactPath) break;
    }
  }

  if (!artifactPath) {
    return {
      success: false,
      error: 'ARTIFACT-NOT-FOUND',
      message: `PRD artifact not found for project: ${projectId}`,
      artifact_type: 'prd',
      project_id: projectId
    };
  }

  const relativePath = path.relative(PROJECT_ROOT, artifactPath).replace(/\\/g, '/');

  return {
    success: true,
    artifact_path: relativePath,
    artifact_type: 'prd',
    project_id: projectId,
    exists: true
  };
}

/**
 * @owner mais_ops_docs_one
 * Detect Plan artifact
 */
function detectPlan(projectId) {
  if (!projectId) {
    return {
      success: false,
      error: 'MISSING-PROJECT-ID',
      message: '--project-id is required for --detect-plan'
    };
  }

  const dir = ARTIFACT_DIRS.plan;
  if (!fs.existsSync(dir)) {
    return {
      success: false,
      error: 'DIR-NOT-FOUND',
      message: 'Plan directory not found',
      artifact_type: 'plan'
    };
  }

  // Pattern: plan-{project-slug}-{sequence}.json
  const patterns = [
    new RegExp(`^plan-${projectId}\\.json$`, 'i'),
    new RegExp(`^${projectId}-plan\\.json$`, 'i'),
    new RegExp(`^${projectId}\\.json$`, 'i')
  ];

  let artifactPath = null;
  for (const pattern of patterns) {
    artifactPath = findByPattern(dir, pattern);
    if (artifactPath) break;
  }

  if (!artifactPath) {
    return {
      success: false,
      error: 'ARTIFACT-NOT-FOUND',
      message: `Plan artifact not found for project: ${projectId}`,
      artifact_type: 'plan',
      project_id: projectId
    };
  }

  const relativePath = path.relative(PROJECT_ROOT, artifactPath).replace(/\\/g, '/');

  return {
    success: true,
    artifact_path: relativePath,
    artifact_type: 'plan',
    project_id: projectId,
    exists: true
  };
}

/**
 * @owner mais_ops_docs_one
 * Detect Analysis artifact
 */
function detectAnalysis(analysisId) {
  if (!analysisId) {
    return {
      success: false,
      error: 'MISSING-ANALYSIS-ID',
      message: '--analysis-id is required for --detect-analysis'
    };
  }

  const dir = ARTIFACT_DIRS.analysis;
  if (!fs.existsSync(dir)) {
    return {
      success: false,
      error: 'DIR-NOT-FOUND',
      message: 'Analysis directory not found',
      artifact_type: 'analysis'
    };
  }

  // Pattern: ANALYST-{project}-{sequence}/analysis_report.json
  const analysisDir = path.join(dir, analysisId);
  const reportPath = path.join(analysisDir, 'analysis_report.json');

  if (fs.existsSync(reportPath)) {
    const relativePath = path.relative(PROJECT_ROOT, reportPath).replace(/\\/g, '/');
    return {
      success: true,
      artifact_path: relativePath,
      artifact_type: 'analysis',
      analysis_id: analysisId,
      exists: true
    };
  }

  // Try to find by pattern
  const pattern = new RegExp(`^analysis_report\\.json$`, 'i');
  const artifactPath = findByPattern(analysisDir, pattern);

  if (!artifactPath) {
    return {
      success: false,
      error: 'ARTIFACT-NOT-FOUND',
      message: `Analysis artifact not found: ${analysisId}`,
      artifact_type: 'analysis',
      analysis_id: analysisId
    };
  }

  const relativePath = path.relative(PROJECT_ROOT, artifactPath).replace(/\\/g, '/');

  return {
    success: true,
    artifact_path: relativePath,
    artifact_type: 'analysis',
    analysis_id: analysisId,
    exists: true
  };
}

/**
 * @owner mais_ops_docs_one
 * Detect Fix artifact
 */
function detectFix(fixId) {
  if (!fixId) {
    return {
      success: false,
      error: 'MISSING-FIX-ID',
      message: '--fix-id is required for --detect-fix'
    };
  }

  const dir = ARTIFACT_DIRS.fix;
  if (!fs.existsSync(dir)) {
    return {
      success: false,
      error: 'DIR-NOT-FOUND',
      message: 'Fix directory not found',
      artifact_type: 'fix'
    };
  }

  // Pattern: FIX-{project}-{sequence}/fix_report.json
  const fixDir = path.join(dir, fixId);
  const reportPath = path.join(fixDir, 'fix_report.json');

  if (fs.existsSync(reportPath)) {
    const relativePath = path.relative(PROJECT_ROOT, reportPath).replace(/\\/g, '/');
    return {
      success: true,
      artifact_path: relativePath,
      artifact_type: 'fix',
      fix_id: fixId,
      exists: true
    };
  }

  // Try alternative names
  const alternatives = ['fix_report.json', 'report.json', 'fixes_applied.json'];
  for (const alt of alternatives) {
    const altPath = path.join(fixDir, alt);
    if (fs.existsSync(altPath)) {
      const relativePath = path.relative(PROJECT_ROOT, altPath).replace(/\\/g, '/');
      return {
        success: true,
        artifact_path: relativePath,
        artifact_type: 'fix',
        fix_id: fixId,
        exists: true
      };
    }
  }

  return {
    success: false,
    error: 'ARTIFACT-NOT-FOUND',
    message: `Fix artifact not found: ${fixId}`,
    artifact_type: 'fix',
    fix_id: fixId
  };
}

/**
 * @owner mais_ops_docs_one
 * Load state from file
 */
function loadState(statePath) {
  const fullPath = resolvePath(statePath);
  if (!fs.existsSync(fullPath)) return null;

  try {
    return readJson(fullPath);
  } catch (e) {
    return null;
  }
}

/**
 * @owner mais_ops_docs_one
 * Detect all artifacts from state file
 */
function detectAll(statePath) {
  const state = loadState(statePath);

  if (!state) {
    return {
      success: false,
      error: 'STATE-NOT-FOUND',
      message: `State file not found: ${statePath}`
    };
  }

  const artifacts = state.artifacts || {};
  const context = state.context || {};
  const results = {};

  // PRD
  if (artifacts.prd_path) {
    results.prd = {
      path: artifacts.prd_path,
      type: 'prd',
      exists: fs.existsSync(resolvePath(artifacts.prd_path))
    };
  } else if (context.project_id) {
    const prdResult = detectPrd(context.project_id);
    if (prdResult.success) {
      results.prd = {
        path: prdResult.artifact_path,
        type: 'prd',
        exists: true
      };
    }
  }

  // Plan
  if (artifacts.plan_path) {
    results.plan = {
      path: artifacts.plan_path,
      type: 'plan',
      exists: fs.existsSync(resolvePath(artifacts.plan_path))
    };
  } else if (context.project_id) {
    const planResult = detectPlan(context.project_id);
    if (planResult.success) {
      results.plan = {
        path: planResult.artifact_path,
        type: 'plan',
        exists: true
      };
    }
  }

  // Analysis
  if (artifacts.analysis_path) {
    results.analysis = {
      path: artifacts.analysis_path,
      type: 'analysis',
      exists: fs.existsSync(resolvePath(artifacts.analysis_path))
    };
  } else if (context.analysis_id) {
    const analysisResult = detectAnalysis(context.analysis_id);
    if (analysisResult.success) {
      results.analysis = {
        path: analysisResult.artifact_path,
        type: 'analysis',
        exists: true
      };
    }
  }

  // Fix
  if (artifacts.fix_report_path) {
    results.fix = {
      path: artifacts.fix_report_path,
      type: 'fix',
      exists: fs.existsSync(resolvePath(artifacts.fix_report_path))
    };
  } else if (context.fix_id) {
    const fixResult = detectFix(context.fix_id);
    if (fixResult.success) {
      results.fix = {
        path: fixResult.artifact_path,
        type: 'fix',
        exists: true
      };
    }
  }

  return {
    success: true,
    artifacts: results,
    pipeline_id: state.pipeline_id,
    project_id: context.project_id,
    analysis_id: context.analysis_id,
    fix_id: context.fix_id
  };
}

/**
 * @owner mais_ops_docs_one
 * Validate artifact
 */
function validateArtifact(artifactPath, artifactType) {
  if (!artifactPath) {
    return {
      success: false,
      error: 'MISSING-PATH',
      message: '--path is required for --validate-artifact'
    };
  }

  const fullPath = resolvePath(artifactPath);

  if (!fs.existsSync(fullPath)) {
    return {
      success: false,
      error: 'ARTIFACT-NOT-FOUND',
      message: `Artifact not found: ${artifactPath}`,
      exists: false
    };
  }

  // Try to parse as JSON
  let isValid = true;
  let parseError = null;

  try {
    const content = fs.readFileSync(fullPath, 'utf8');
    JSON.parse(content);
  } catch (e) {
    isValid = false;
    parseError = e.message;
  }

  const stats = fs.statSync(fullPath);

  return {
    success: true,
    exists: true,
    is_valid: isValid,
    parse_error: parseError,
    artifact_type: artifactType || 'unknown',
    path: artifactPath,
    size_bytes: stats.size,
    modified: stats.mtime.toISOString()
  };
}

/**
 * @owner mais_ops_docs_one
 * Execute state-bridge manifest to persist forked file operations (F-012).
 * If --manifest is omitted, auto-detect latest manifest in default/custom directory.
 */
function applyStateBridge(manifestPath, manifestDir) {
  let result;

  if (manifestPath) {
    const fullManifestPath = resolvePath(manifestPath);
    if (!fs.existsSync(fullManifestPath)) {
      return {
        success: false,
        error: 'MANIFEST-NOT-FOUND',
        message: `Manifest not found: ${manifestPath}`
      };
    }
    result = executeManifest(fullManifestPath);
  } else {
    const options = {};
    if (manifestDir) {
      options.manifestDir = resolvePath(manifestDir);
    }
    result = executeLatestManifest(options);

    if (result.success === false && result.error === 'MANIFEST-NOT-FOUND') {
      return {
        success: true,
        applied: false,
        message: result.message || 'No pending state-bridge manifest found',
        manifest_dir: result.manifest_dir || options.manifestDir || null
      };
    }
  }

  if (result.error) {
    return {
      success: false,
      error: 'STATE-BRIDGE-FAILED',
      message: result.error,
      details: result
    };
  }

  if ((result.failed || 0) > 0) {
    return {
      success: false,
      error: 'STATE-BRIDGE-PARTIAL',
      message: `${result.failed} operation(s) failed`,
      details: result
    };
  }

  return {
    success: true,
    applied: true,
    successful: result.successful || 0,
    failed: result.failed || 0,
    total_operations: result.totalOperations || 0,
    manifest: result.manifest_path || result.manifest || manifestPath || null,
    manifest_dir: result.manifest_dir || (manifestDir ? resolvePath(manifestDir) : null)
  };
}

/**
 * @owner mais_ops_docs_one
 * Main execution
 */
function main() {
  const args = parseArgs();

  try {
    let output;

    switch (args.command) {
      case 'help':
        printUsage();
        process.exit(0);
        break;

      case 'detect-prd':
        output = detectPrd(args.projectId);
        break;

      case 'detect-plan':
        output = detectPlan(args.projectId);
        break;

      case 'detect-analysis':
        output = detectAnalysis(args.analysisId);
        break;

      case 'detect-fix':
        output = detectFix(args.fixId);
        break;

      case 'detect-all':
        if (!args.statePath) {
          output = {
            success: false,
            error: 'MISSING-STATE-PATH',
            message: '--state-path is required for --detect-all'
          };
        } else {
          output = detectAll(args.statePath);
        }
        break;

      case 'validate-artifact':
        output = validateArtifact(args.artifactPath, args.artifactType);
        break;

      case 'apply-state-bridge':
        output = applyStateBridge(args.manifestPath, args.manifestDir);
        break;

      default:
        output = {
          success: false,
          error: 'INVALID-COMMAND',
          message: 'Command required: --detect-prd, --detect-plan, --detect-analysis, --detect-fix, --detect-all, --validate-artifact, or --apply-state-bridge'
        };
    }

    if (args.output === 'json') {
      console.log(JSON.stringify(output, null, 2));
    } else {
      if (output.success) {
        console.log('[OK] Artifact detection completed');
        if (output.artifact_path) console.log(`  Path: ${output.artifact_path}`);
        if (output.artifacts)
          for (const [k, v] of Object.entries(output.artifacts))
            console.log(`  ${k}: ${v.path} (${v.exists ? 'exists' : 'missing'})`);
      } else {
        console.log('[ERROR]', output.error);
        console.log('  Message:', output.message);
      }
    }

    process.exit(output.success ? 0 : 1);

  } catch (error) {
    const output = {
      success: false,
      error: 'EXECUTION-ERROR',
      message: error.message
    };
    console.log(JSON.stringify(output, null, 2));
    process.exit(1);
  }
}

main();

