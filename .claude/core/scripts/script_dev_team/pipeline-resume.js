#!/usr/bin/env node
'use strict';
/**
 * @owner mais_dev_team
 * MAIS+ Pipeline Resume Script v1.0
 * P0: Detect resume points, validate resumability, find latest pipelines
 *
 * Usage:
 *   node pipeline-resume.js --detect-step --state-path <path>
 *   node pipeline-resume.js --find-latest
 *   node pipeline-resume.js --validate-resumable --state-path <path>
 *
 * Output: JSON { success, ... }
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('../shared/file-utils');
const { getProjectRoot } = require('../shared/project-root');
const logger = require('../../utils/logger');

const PROJECT_ROOT = getProjectRoot();
const PIPELINES_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'commands', 'mais_dev_team');

/**
 * Parse CLI arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const result = {
    mode: null,
    statePath: null,
    output: 'json'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--detect-step') {
      result.mode = 'detect-step';
    } else if (arg === '--find-latest') {
      result.mode = 'find-latest';
    } else if (arg === '--validate-resumable') {
      result.mode = 'validate-resumable';
    } else if (arg === '--state-path' && args[i + 1]) {
      result.statePath = args[++i];
    } else if (arg === '--output' && args[i + 1]) {
      result.output = args[++i];
    }
  }

  return result;
}

/**
 * Resume step mapping based on current failed step
 */
const RESUME_MAPPING = {
  'IDLE': { resume_step: 'D0', action: 'START' },
  'PRD_RUNNING': { resume_step: 'D1', action: 'CONTINUE' },
  'PRD_FAILED': { resume_step: 'D1', action: 'RETRY' },
  'PRD_COMPLETE': { resume_step: 'D2', action: 'CONTINUE' },
  'PLAN_RUNNING': { resume_step: 'D2', action: 'CONTINUE' },
  'PLAN_FAILED': { resume_step: 'D2', action: 'RETRY' },
  'PLAN_COMPLETE': { resume_step: 'D3', action: 'CONTINUE' },
  'EXEC_RUNNING': { resume_step: 'D3', action: 'CONTINUE' },
  'EXEC_FAILED': { resume_step: 'D3', action: 'RETRY' },
  'EXEC_COMPLETE': { resume_step: 'D4', action: 'CONTINUE' },
  'ANALYST_RUNNING': { resume_step: 'D4', action: 'CONTINUE' },
  'ANALYST_FAILED': { resume_step: 'D4', action: 'RETRY' },
  'ANALYST_COMPLETE': { resume_step: 'D5', action: 'CONTINUE' },
  'FIXER_RUNNING': { resume_step: 'D5', action: 'CONTINUE' },
  'FIXER_FAILED': { resume_step: 'D5', action: 'RETRY' },
  'FIXER_COMPLETE': { resume_step: 'D6', action: 'CONTINUE' },
  'VERIFY_RUNNING': { resume_step: 'D6', action: 'CONTINUE' },
  'VERIFY_FAILED': { resume_step: 'D4', action: 'LOOP' },
  'VERIFY_COMPLETE': { resume_step: 'D7', action: 'FINALIZE' }
};

/**
 * Detect resume point from current state
 */
function detectStep(statePath) {
  const state = readJson(statePath);
  if (!state) {
    return {
      success: false,
      error: 'STATE-NOT-FOUND',
      message: `State file not found: ${statePath}`
    };
  }

  const currentStep = state.state && state.state.current_step;
  const canResume = state.state && state.state.can_resume;

  if (!currentStep) {
    return {
      success: false,
      error: 'INVALID-STATE',
      message: 'State missing current_step'
    };
  }

  const resumeInfo = RESUME_MAPPING[currentStep] || {
    resume_step: 'D0',
    action: 'RESTART'
  };

  return {
    success: true,
    current_step: currentStep,
    resume_step: resumeInfo.resume_step,
    action: resumeInfo.action,
    can_resume: canResume !== false,
    detected_at: new Date().toISOString()
  };
}

/**
 * Find latest pipelines
 */
function findLatest() {
  try {
    if (!fs.existsSync(PIPELINES_DIR)) {
      return {
        success: true,
        pipelines: [],
        count: 0
      };
    }

    const entries = fs.readdirSync(PIPELINES_DIR);
    const pipelines = [];

    for (const entry of entries) {
      if (/^PIPE-[A-Z0-9]{4}-\d{4}$/.test(entry)) {
        const pipelinePath = path.join(PIPELINES_DIR, entry);
        const statePath = path.join(pipelinePath, 'state.json');

        if (fs.existsSync(statePath)) {
          try {
            const stat = fs.statSync(statePath);
            pipelines.push({
              pipeline_id: entry,
              path: pipelinePath,
              state_mtime: stat.mtime.toISOString(),
              exists: true
            });
          } catch (e) {
            // Ignore
          }
        }
      }
    }

    // Sort by mtime descending (latest first)
    pipelines.sort((a, b) => new Date(b.state_mtime) - new Date(a.state_mtime));

    return {
      success: true,
      pipelines: pipelines,
      count: pipelines.length,
      latest: pipelines.length > 0 ? pipelines[0] : null
    };
  } catch (e) {
    return {
      success: false,
      error: 'FIND-ERROR',
      message: e.message
    };
  }
}

/**
 * Validate if pipeline is resumable
 */
function validateResumable(statePath) {
  const state = readJson(statePath);
  if (!state) {
    return {
      success: false,
      error: 'STATE-NOT-FOUND',
      message: `State file not found: ${statePath}`
    };
  }

  // Check required fields
  const hasPipelineId = !!state.pipeline_id;
  const hasMetadata = !!state.metadata;
  const hasCurrentStep = !!(state.state && state.state.current_step);
  const canResume = state.state && state.state.can_resume !== false;

  const isResumable = hasPipelineId && hasMetadata && hasCurrentStep && canResume;

  const issues = [];
  if (!hasPipelineId) issues.push('Missing pipeline_id');
  if (!hasMetadata) issues.push('Missing metadata');
  if (!hasCurrentStep) issues.push('Missing current_step');
  if (!canResume) issues.push('can_resume is false');

  return {
    success: true,
    is_resumable: isResumable,
    pipeline_id: state.pipeline_id,
    current_step: state.state && state.state.current_step,
    checks: {
      has_pipeline_id: hasPipelineId,
      has_metadata: hasMetadata,
      has_current_step: hasCurrentStep,
      can_resume: canResume
    },
    issues: issues,
    validated_at: new Date().toISOString()
  };
}

/**
 * Main execution
 */
function main() {
  const args = parseArgs();

  try {
    let output = { success: true };

    switch (args.mode) {
      case 'detect-step':
        if (!args.statePath) {
          output = {
            success: false,
            error: 'MISSING-PATH',
            message: '--state-path argument required'
          };
          break;
        }
        output = detectStep(args.statePath);
        break;

      case 'find-latest':
        output = findLatest();
        break;

      case 'validate-resumable':
        if (!args.statePath) {
          output = {
            success: false,
            error: 'MISSING-PATH',
            message: '--state-path argument required'
          };
          break;
        }
        output = validateResumable(args.statePath);
        break;

      default:
        output = {
          success: false,
          error: 'INVALID-MODE',
          message: 'Specify --detect-step, --find-latest, or --validate-resumable'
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
