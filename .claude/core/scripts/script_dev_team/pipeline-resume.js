#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * MAIS+ Pipeline Resume v1.0
 * Resume point detection for interrupted pipelines
 *
 * Usage:
 *   node pipeline-resume.js --detect-step --state-path <path> --output json
 *   node pipeline-resume.js --find-latest --output json
 *   node pipeline-resume.js --validate-resumable --state-path <path> --output json
 *   node pipeline-resume.js --get-context --state-path <path> --output json
 *
 * Output: JSON { success, ... }
 */

const fs = require('fs');
const path = require('path');
const { parseCliArgs } = require('../shared/arg-parser');
const { readJson } = require('../shared/file-utils');

// Import shared utilities
const { getProjectRoot } = require('../shared/project-root');

// Project root detection (using centralized resolver)
const PROJECT_ROOT = getProjectRoot();
const PIPELINE_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'commands', 'mais_dev_team');

// Step sequence for pipeline
const STEP_SEQUENCE = ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D5.5', 'D6', 'D7', 'D8'];

// Resumable states - can resume from these
const RESUMABLE_STATES = [
  'IDLE',
  'PRD_RUNNING', 'PRD_COMPLETE',
  'PLAN_RUNNING', 'PLAN_COMPLETE',
  'EXEC_RUNNING', 'EXEC_COMPLETE',
  'ANALYST_RUNNING', 'ANALYST_COMPLETE',
  'FIXER_RUNNING', 'FIXER_COMPLETE',
  'VERIFY_RUNNING', 'VERIFY_FAILED'
];

// Terminal states - cannot resume
const TERMINAL_STATES = ['PIPELINE_COMPLETE', 'PIPELINE_FAILED', 'ABORTED'];

// State to step mapping
const STATE_TO_STEP = {
  'IDLE': 'D0',
  'PRD_RUNNING': 'D1', 'PRD_COMPLETE': 'D1',
  'PLAN_RUNNING': 'D2', 'PLAN_COMPLETE': 'D2',
  'EXEC_RUNNING': 'D3', 'EXEC_COMPLETE': 'D3',
  'ANALYST_RUNNING': 'D4', 'ANALYST_COMPLETE': 'D4',
  'FIXER_RUNNING': 'D5', 'FIXER_COMPLETE': 'D5',
  'VERIFY_RUNNING': 'D5.5', 'VERIFY_FAILED': 'D5.5',
  'VERIFY_COMPLETE': 'D6',
  'PIPELINE_COMPLETE': 'D6',
  'PIPELINE_FAILED': 'D8',
  'ABORTED': 'D8'
};

/**
 * @owner mais_ops_docs_one
 * Detect step from state using dispatch table
 */
function detectStepFromState(state) {
  const currentState = state?.context?.current_state || 'IDLE';
  return STATE_TO_STEP[currentState] || 'D0';
}

/**
 * @owner mais_ops_docs_one
 * Parse CLI arguments using shared utility
 */
function parseArgs() {
  const ARG_DEFS = [
    { flag: '--detect-step', type: 'boolean', default: false },
    { flag: '--find-latest', type: 'boolean', default: false },
    { flag: '--validate-resumable', type: 'boolean', default: false },
    { flag: '--get-context', type: 'boolean', default: false },
    { flag: '--state-path', type: 'string', default: null },
    { flag: '--output', type: 'string', default: 'json' },
    { flag: '--help', type: 'boolean', default: false }
  ];

  const parsed = parseCliArgs(ARG_DEFS, process.argv.slice(2));

  let command = null;
  if (parsed['detect-step']) command = 'detect-step';
  else if (parsed['find-latest']) command = 'find-latest';
  else if (parsed['validate-resumable']) command = 'validate-resumable';
  else if (parsed['get-context']) command = 'get-context';
  else if (parsed.help) command = 'help';

  return {
    command,
    statePath: parsed['state-path'],
    output: parsed.output
  };
}

/**
 * @owner mais_ops_docs_one
 * Print usage information
 */
function printUsage() {
  console.log(`
MAIS+ Pipeline Resume - Resume point detection

Usage:
  node pipeline-resume.js --detect-step --state-path <path>
  node pipeline-resume.js --find-latest
  node pipeline-resume.js --validate-resumable --state-path <path>
  node pipeline-resume.js --get-context --state-path <path>

Commands:
  --detect-step        Detect resume step from state file
  --find-latest        Find latest resumable pipeline
  --validate-resumable Check if pipeline is resumable
  --get-context        Get full resume context

Options:
  --state-path         Path to pipeline_context.json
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
 * Load state from file
 */
function loadState(statePath) {
  const fullPath = resolvePath(statePath);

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
 * @owner mais_ops_docs_one
 * Detect resume step from state
 */
function detectStep(statePath) {
  const state = loadState(statePath);

  if (!state) {
    return {
      success: false,
      error: 'STATE-NOT-FOUND',
      message: `State file not found: ${statePath}`
    };
  }

  const currentStep = state.state?.current_step || 'IDLE';
  const loopControl = state.context?.pipeline_loop_control || {};

  // Determine resume step
  let resumeStep = STATE_TO_STEP[currentStep] || 'D0';
  let resumeReason = '';
  let action = 'CONTINUE';

  // Special handling for loop states
  if (currentStep === 'VERIFY_FAILED') {
    // Loop back to D4 (Analyst)
    resumeStep = 'D4';
    resumeReason = 'VERIFY_FAILED - returning to Analyst for fixes';
    action = 'LOOP';
  } else if (currentStep === 'VERIFY_RUNNING') {
    // Resume verification
    resumeStep = 'D5.5';
    resumeReason = 'VERIFY was interrupted';
    action = 'RESUME';
  } else if (currentStep === 'ANALYST_RUNNING') {
    resumeStep = 'D4';
    resumeReason = 'ANALYST was interrupted';
    action = 'RESUME';
  } else if (currentStep === 'FIXER_RUNNING') {
    resumeStep = 'D5';
    resumeReason = 'FIXER was interrupted';
    action = 'RESUME';
  } else if (currentStep === 'EXEC_RUNNING') {
    resumeStep = 'D3';
    resumeReason = 'EXEC was interrupted';
    action = 'RESUME';
  } else if (currentStep === 'IDLE') {
    resumeStep = 'D0';
    resumeReason = 'Pipeline not started';
    action = 'START';
  } else if (currentStep === 'PIPELINE_COMPLETE') {
    resumeStep = 'D6';
    resumeReason = 'Pipeline already complete';
    action = 'NONE';
  } else if (currentStep === 'PIPELINE_FAILED' || currentStep === 'ABORTED') {
    resumeStep = 'D8';
    resumeReason = 'Pipeline failed or aborted';
    action = 'ESCALATE';
  } else if (currentStep.includes('_COMPLETE')) {
    // Move to next step
    const baseStep = STATE_TO_STEP[currentStep];
    const stepIndex = STEP_SEQUENCE.indexOf(baseStep);
    if (stepIndex >= 0 && stepIndex < STEP_SEQUENCE.length - 1) {
      resumeStep = STEP_SEQUENCE[stepIndex + 1];
      resumeReason = `${currentStep} - proceeding to next step`;
      action = 'CONTINUE';
    }
  }

  return {
    success: true,
    current_state: currentStep,
    resume_step: resumeStep,
    resume_reason: resumeReason,
    action: action,
    loop_state: {
      current_iteration: loopControl.current_iteration || 0,
      max_iterations: loopControl.max_iterations || 5,
      stagnation_count: loopControl.stagnation_count || 0
    },
    pipeline_id: state.pipeline_id,
    scope: state.metadata?.scope
  };
}

/**
 * @owner mais_ops_docs_one
 * Find latest resumable pipeline
 */
function findLatest() {
  if (!fs.existsSync(PIPELINE_DIR)) {
    return {
      success: true,
      pipelines: [],
      latest: null,
      message: 'No pipelines directory found'
    };
  }

  const pipelines = [];
  const dirs = fs.readdirSync(PIPELINE_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory() && d.name.startsWith('PIPE-'));

  for (const dir of dirs) {
    const statePath = path.join(PIPELINE_DIR, dir.name, 'pipeline_context.json');
    if (!fs.existsSync(statePath)) continue;

    try {
      const state = readJson(statePath);
      const currentState = state.state?.current_step || 'UNKNOWN';
      const isResumable = RESUMABLE_STATES.includes(currentState);
      const isTerminal = TERMINAL_STATES.includes(currentState);

      pipelines.push({
        pipeline_id: dir.name,
        state_path: `.claude/Framework/commands/mais_dev_team/${dir.name}/pipeline_context.json`,
        current_state: currentState,
        is_resumable: isResumable,
        is_terminal: isTerminal,
        iteration: state.context?.pipeline_loop_control?.current_iteration || 0,
        scope: state.metadata?.scope,
        created: state.metadata?.created,
        updated: state.metadata?.updated
      });
    } catch (e) {
      // Skip invalid state files
    }
  }

  // Sort by updated descending
  pipelines.sort((a, b) => (b.updated || '').localeCompare(a.updated || ''));

  // Find latest resumable
  const resumable = pipelines.filter(p => p.is_resumable);
  const latest = resumable.length > 0 ? resumable[0] : null;

  return {
    success: true,
    pipelines: pipelines,
    resumable_count: resumable.length,
    total_count: pipelines.length,
    latest: latest,
    recommendation: latest
      ? `Resume pipeline ${latest.pipeline_id} from state ${latest.current_state}`
      : 'No resumable pipelines found'
  };
}

/**
 * @owner mais_ops_docs_one
 * Validate if pipeline is resumable
 */
function validateResumable(statePath) {
  const state = loadState(statePath);

  if (!state) {
    return {
      success: false,
      error: 'STATE-NOT-FOUND',
      message: `State file not found: ${statePath}`,
      is_resumable: false
    };
  }

  const currentState = state.state?.current_step || 'UNKNOWN';
  const canResume = state.state?.can_resume !== false;
  const isResumableState = RESUMABLE_STATES.includes(currentState);
  const isTerminalState = TERMINAL_STATES.includes(currentState);

  const issues = [];

  if (!canResume) {
    issues.push('can_resume flag is false');
  }

  if (isTerminalState) {
    issues.push(`State ${currentState} is terminal`);
  }

  if (!isResumableState && !isTerminalState) {
    issues.push(`Unknown state: ${currentState}`);
  }

  return {
    success: true,
    pipeline_id: state.pipeline_id,
    is_resumable: isResumableState && canResume && !isTerminalState,
    current_state: currentState,
    issues: issues.length > 0 ? issues : null,
    loop_control: {
      current_iteration: state.context?.pipeline_loop_control?.current_iteration || 0,
      max_iterations: state.context?.pipeline_loop_control?.max_iterations || 5,
      stagnation_count: state.context?.pipeline_loop_control?.stagnation_count || 0,
      can_continue: (state.context?.pipeline_loop_control?.current_iteration || 0) <
                    (state.context?.pipeline_loop_control?.max_iterations || 5)
    },
    artifacts: {
      prd_path: state.artifacts?.prd_path,
      plan_path: state.artifacts?.plan_path,
      analysis_path: state.artifacts?.analysis_path,
      fix_report_path: state.artifacts?.fix_report_path
    }
  };
}

/**
 * @owner mais_ops_docs_one
 * Get full resume context
 */
function getContext(statePath) {
  const state = loadState(statePath);

  if (!state) {
    return {
      success: false,
      error: 'STATE-NOT-FOUND',
      message: `State file not found: ${statePath}`
    };
  }

  const detectResult = detectStep(statePath);
  const validateResult = validateResumable(statePath);

  // Build context for resumption
  const context = {
    pipeline_id: state.pipeline_id,
    state_path: statePath,
    is_resumable: validateResult.is_resumable,
    resume_step: detectResult.resume_step,
    action: detectResult.action,
    current_state: state.state?.current_step,
    scope: state.metadata?.scope,

    // Loop info
    loop: {
      current_iteration: state.context?.pipeline_loop_control?.current_iteration || 0,
      max_iterations: state.context?.pipeline_loop_control?.max_iterations || 5,
      stagnation_count: state.context?.pipeline_loop_control?.stagnation_count || 0,
      remaining_iterations: (state.context?.pipeline_loop_control?.max_iterations || 5) -
                           (state.context?.pipeline_loop_control?.current_iteration || 0)
    },

    // Completed steps
    completed_steps: state.state?.completed_steps || 0,
    steps_status: state.steps || {},

    // Artifacts
    artifacts: state.artifacts || {},

    // Last verify results
    verify_results: state.context?.verify_results || {},

    // Timestamps
    created: state.metadata?.created,
    updated: state.metadata?.updated
  };

  return {
    success: true,
    context: context,
    recommendation: validateResult.is_resumable
      ? `Ready to resume from ${detectResult.resume_step} (iteration ${context.loop.current_iteration + 1})`
      : 'Pipeline is not resumable'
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

      case 'detect-step':
        if (!args.statePath) {
          output = {
            success: false,
            error: 'MISSING-STATE-PATH',
            message: '--state-path is required for --detect-step'
          };
        } else {
          output = detectStep(args.statePath);
        }
        break;

      case 'find-latest':
        output = findLatest();
        break;

      case 'validate-resumable':
        if (!args.statePath) {
          output = {
            success: false,
            error: 'MISSING-STATE-PATH',
            message: '--state-path is required for --validate-resumable'
          };
        } else {
          output = validateResumable(args.statePath);
        }
        break;

      case 'get-context':
        if (!args.statePath) {
          output = {
            success: false,
            error: 'MISSING-STATE-PATH',
            message: '--state-path is required for --get-context'
          };
        } else {
          output = getContext(args.statePath);
        }
        break;

      default:
        output = {
          success: false,
          error: 'INVALID-COMMAND',
          message: 'Command required: --detect-step, --find-latest, --validate-resumable, or --get-context'
        };
    }

    if (args.output === 'json') {
      console.log(JSON.stringify(output, null, 2));
    } else {
      if (output.success) {
        console.log('[OK] Resume detection completed');
        if (output.resume_step) console.log(`  Resume step: ${output.resume_step}`);
        if (output.latest) console.log(`  Latest: ${output.latest.pipeline_id}`);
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

