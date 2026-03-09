#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ Pipeline Artifact Detector v1.0
 * Artifact path detection for pipeline phases
 *
 * Detects and validates PRD, Plan, Analysis, and Fix artifacts.
 * Provides unified detection interface with pattern matching.
 *
 * @module pipeline-artifact-detector
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('./file-utils');
const { getProjectRoot } = require('./project-root');

// Project root detection
const PROJECT_ROOT = getProjectRoot();

// Artifact directories
const ARTIFACT_DIRS = {
  prd: path.join(PROJECT_ROOT, '.claude', 'Framework', 'commands', 'mais_prd_gen'),
  plan: path.join(PROJECT_ROOT, '.claude', 'Framework', 'commands', 'mais_plan_creator'),
  analysis: path.join(PROJECT_ROOT, '.claude', 'Framework', 'commands', 'mais_analyst_debug'),
  fix: path.join(PROJECT_ROOT, '.claude', 'Framework', 'commands', 'mais_fixer')
};

// Artifact patterns
const ARTIFACT_PATTERNS = {
  prd: (id) => new RegExp(`^${id}\\.json$`, 'i'),
  plan: (id) => new RegExp(`^${id}\\.json$`, 'i'),
  analysis: (id) => new RegExp(`^${id}\\.json$`, 'i'),
  fix: (id) => new RegExp(`^${id}\\.json$`, 'i')
};

/**
 * Find file by pattern in directory
 *
 * @param {string} dir - Directory to search
 * @param {RegExp} pattern - Pattern to match
 * @returns {string|null} File path or null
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
 * Generic artifact detection
 *
 * @param {string} artifactType - Type of artifact (prd, plan, analysis, fix)
 * @param {string} artifactId - Artifact identifier
 * @returns {Object} Detection result
 */
function detectArtifact(artifactType, artifactId) {
  if (!artifactId) {
    return {
      success: false,
      error: 'MISSING-ARTIFACT-ID',
      message: `${artifactType.toUpperCase()}_ID is required`,
      artifact_type: artifactType
    };
  }

  const dir = ARTIFACT_DIRS[artifactType];
  if (!fs.existsSync(dir)) {
    return {
      success: false,
      error: 'DIR-NOT-FOUND',
      message: `${artifactType.toUpperCase()} directory not found`,
      artifact_type: artifactType
    };
  }

  const pattern = ARTIFACT_PATTERNS[artifactType](artifactId);
  let artifactPath = findByPattern(dir, pattern);

  // Fallback: search in subdirectories
  if (!artifactPath) {
    const subDirs = fs.readdirSync(dir, { withFileTypes: true })
      .filter(d => d.isDirectory());

    for (const subDir of subDirs) {
      const result = findByPattern(path.join(dir, subDir.name), pattern);
      if (result) {
        artifactPath = result;
        break;
      }
    }
  }

  if (!artifactPath) {
    return {
      success: false,
      error: 'ARTIFACT-NOT-FOUND',
      message: `${artifactType.toUpperCase()} artifact not found: ${artifactId}`,
      artifact_type: artifactType,
      artifact_id: artifactId
    };
  }

  // Validate artifact exists
  if (!fs.existsSync(artifactPath)) {
    return {
      success: false,
      error: 'ARTIFACT-FILE-NOT-FOUND',
      message: `${artifactType.toUpperCase()} file does not exist: ${artifactPath}`,
      artifact_type: artifactType,
      expected_path: artifactPath
    };
  }

  return {
    success: true,
    artifact_type: artifactType,
    artifact_id: artifactId,
    path: artifactPath,
    relative_path: path.relative(PROJECT_ROOT, artifactPath),
    size_bytes: fs.statSync(artifactPath).size,
    exists: true
  };
}

/**
 * Detect PRD artifact
 *
 * @param {string} projectId - Project identifier
 * @returns {Object} Detection result
 */
function detectPrd(projectId) {
  return detectArtifact('prd', projectId);
}

/**
 * Detect Plan artifact
 *
 * @param {string} projectId - Project identifier
 * @returns {Object} Detection result
 */
function detectPlan(projectId) {
  return detectArtifact('plan', projectId);
}

/**
 * Detect Analysis artifact
 *
 * @param {string} analysisId - Analysis identifier
 * @returns {Object} Detection result
 */
function detectAnalysis(analysisId) {
  return detectArtifact('analysis', analysisId);
}

/**
 * Detect Fix artifact
 *
 * @param {string} fixId - Fix identifier
 * @returns {Object} Detection result
 */
function detectFix(fixId) {
  return detectArtifact('fix', fixId);
}

/**
 * Load state from file
 *
 * @param {string} statePath - Path to state file
 * @returns {Object|null} Parsed state or null
 */
function loadState(statePath) {
  const fullPath = path.isAbsolute(statePath)
    ? statePath
    : path.join(PROJECT_ROOT, statePath);

  if (!fs.existsSync(fullPath)) {
    return null;
  }

  try {
    return readJson(fullPath);
  } catch (e) {
    return null;
  }
}

/**
 * Detect all artifacts from state file
 *
 * @param {string} statePath - Path to state file
 * @returns {Object} Detection results for all artifacts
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

  const artifacts = {};
  const metadata = state.metadata || {};
  const steps = state.steps || {};

  // Detect PRD if available
  if (metadata.project_id) {
    artifacts.prd = detectPrd(metadata.project_id);
  }

  // Detect Plan if available
  if (metadata.project_id) {
    artifacts.plan = detectPlan(metadata.project_id);
  }

  // Detect Analysis if available
  if (steps.analyst?.analysis_id) {
    artifacts.analysis = detectAnalysis(steps.analyst.analysis_id);
  }

  // Detect Fix if available
  if (steps.fixer?.fix_id) {
    artifacts.fix = detectFix(steps.fixer.fix_id);
  }

  return {
    success: true,
    artifacts: artifacts,
    state_path: statePath,
    total_found: Object.values(artifacts).filter(a => a.success).length,
    total_missing: Object.values(artifacts).filter(a => !a.success).length
  };
}

/**
 * Get artifact directories
 *
 * @returns {Object} Artifact directory mapping
 */
function getArtifactDirs() {
  return { ...ARTIFACT_DIRS };
}

module.exports = {
  detectArtifact,
  detectPrd,
  detectPlan,
  detectAnalysis,
  detectFix,
  loadState,
  detectAll,
  findByPattern,
  getArtifactDirs,
  ARTIFACT_DIRS,
  ARTIFACT_PATTERNS
};
