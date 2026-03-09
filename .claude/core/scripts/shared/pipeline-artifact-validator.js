#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ Pipeline Artifact Validator v1.0
 * Artifact validation for pipeline phases
 *
 * Validates artifact existence, structure, and content.
 * Supports JSON schema validation and file integrity checks.
 *
 * @module pipeline-artifact-validator
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('./file-utils');
const { getProjectRoot } = require('./project-root');

// Project root detection
const PROJECT_ROOT = getProjectRoot();

/**
 * Validate artifact exists and is valid
 *
 * @param {string} artifactPath - Path to artifact
 * @param {string} artifactType - Type of artifact (prd, plan, analysis, fix)
 * @returns {Object} Validation result
 */
function validateArtifact(artifactPath, artifactType) {
  if (!artifactPath) {
    return {
      success: false,
      error: 'MISSING-PATH',
      message: '--path is required for --validate-artifact'
    };
  }

  if (!artifactType) {
    return {
      success: false,
      error: 'MISSING-TYPE',
      message: '--type is required for --validate-artifact'
    };
  }

  const validTypes = ['prd', 'plan', 'analysis', 'fix'];
  if (!validTypes.includes(artifactType)) {
    return {
      success: false,
      error: 'INVALID-TYPE',
      message: `Type must be one of: ${validTypes.join(', ')}`,
      provided_type: artifactType
    };
  }

  // Resolve path
  const fullPath = path.isAbsolute(artifactPath)
    ? artifactPath
    : path.join(PROJECT_ROOT, artifactPath);

  // Check file exists
  if (!fs.existsSync(fullPath)) {
    return {
      success: false,
      error: 'FILE-NOT-FOUND',
      message: `Artifact file does not exist: ${artifactPath}`,
      expected_path: fullPath,
      artifact_type: artifactType
    };
  }

  // Check it's a file
  const stats = fs.statSync(fullPath);
  if (!stats.isFile()) {
    return {
      success: false,
      error: 'NOT-A-FILE',
      message: `Path is not a file: ${artifactPath}`,
      artifact_type: artifactType
    };
  }

  // Try to parse JSON
  let content;
  try {
    content = readJson(fullPath);
  } catch (e) {
    return {
      success: false,
      error: 'INVALID-JSON',
      message: `Failed to parse JSON: ${e.message}`,
      artifact_type: artifactType,
      path: fullPath
    };
  }

  // Basic validation based on type
  const validation = validateArtifactStructure(artifactType, content);

  return {
    success: validation.valid,
    artifact_type: artifactType,
    path: fullPath,
    relative_path: path.relative(PROJECT_ROOT, fullPath),
    size_bytes: stats.size,
    validation: validation,
    exists: true,
    is_json: true
  };
}

/**
 * Validate artifact structure based on type
 *
 * @param {string} artifactType - Type of artifact
 * @param {Object} content - Parsed JSON content
 * @returns {Object} Validation result
 */
function validateArtifactStructure(artifactType, content) {
  const checks = [];

  switch (artifactType) {
    case 'prd':
      checks.push({ field: 'project_id', exists: content.project_id !== undefined });
      checks.push({ field: 'title', exists: content.title !== undefined });
      checks.push({ field: 'description', exists: content.description !== undefined });
      checks.push({ field: 'requirements', exists: Array.isArray(content.requirements) });
      break;

    case 'plan':
      checks.push({ field: 'project_id', exists: content.project_id !== undefined });
      checks.push({ field: 'phases', exists: Array.isArray(content.phases) || typeof content.phases === 'object' });
      checks.push({ field: 'timeline', exists: content.timeline !== undefined });
      break;

    case 'analysis':
      checks.push({ field: 'analysis_id', exists: content.analysis_id !== undefined });
      checks.push({ field: 'findings', exists: Array.isArray(content.findings) });
      checks.push({ field: 'recommendations', exists: Array.isArray(content.recommendations) });
      break;

    case 'fix':
      checks.push({ field: 'fix_id', exists: content.fix_id !== undefined });
      checks.push({ field: 'changes', exists: Array.isArray(content.changes) });
      checks.push({ field: 'verification', exists: content.verification !== undefined });
      break;
  }

  const allPassed = checks.every(c => c.exists);
  const passedCount = checks.filter(c => c.exists).length;

  return {
    valid: allPassed,
    passed_count: passedCount,
    total_checks: checks.length,
    checks: checks
  };
}

module.exports = {
  validateArtifact,
  validateArtifactStructure
};
