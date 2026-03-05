#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * MAIS+ Pipeline Init v1.0
 * D0: Pipeline ID generation + sequence management + template init
 *
 * Usage:
 *   node pipeline-init.js --init --project-name <name> --output json
 *   node pipeline-init.js --sequence --output json
 *   node pipeline-init.js --list --output json
 *   node pipeline-init.js --detect-orphans --output json
 *
 * Output: JSON { success, ... }
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { readJson } = require('../shared/file-utils');

// Import shared utilities
const { getProjectRoot } = require('../shared/project-root');

// Project root detection (using centralized resolver)
const PROJECT_ROOT = getProjectRoot();
const SEQUENCE_FILE = path.join(PROJECT_ROOT, '.claude', 'Framework', 'commands', 'mais_dev_team', '.sequence');
const TEMPLATE_FILE = path.join(PROJECT_ROOT, '.claude', 'templates', 'pipeline', 'pipeline_context_template.json');
const PIPELINE_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'commands', 'mais_dev_team');

// Default sequence structure
const DEFAULT_SEQUENCE = {
  last_sequence: 0,
  by_project: {},
  updated: null
};

// Resumable states
const RESUMABLE_STATES = [
  'IDLE', 'PRD_RUNNING', 'PLAN_RUNNING', 'EXEC_RUNNING',
  'ANALYST_RUNNING', 'FIXER_RUNNING', 'VERIFY_RUNNING', 'VERIFY_FAILED'
];

/**
 * @owner mais_ops_docs_one
 * Parse CLI arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const result = {
    command: null,
    projectName: null,
    scope: 'MVP',
    userPrompt: null,
    output: 'json'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    switch (arg) {
      case '--init':
        result.command = 'init';
        break;
      case '--sequence':
        result.command = 'sequence';
        break;
      case '--list':
        result.command = 'list';
        break;
      case '--detect-orphans':
        result.command = 'detect-orphans';
        break;
      case '--project-name':
        result.projectName = args[++i];
        break;
      case '--scope':
        result.scope = args[++i];
        break;
      case '--user-prompt':
        result.userPrompt = args[++i];
        break;
      case '--output':
        result.output = args[++i];
        break;
      case '--help':
      case '-h':
        result.command = 'help';
        break;
    }
  }

  return result;
}

/**
 * @owner mais_ops_docs_one
 * Print usage information
 */
function printUsage() {
  console.log(`
MAIS+ Pipeline Init - Pipeline ID generation and initialization

Usage:
  node pipeline-init.js --init --project-name <name> [options]
  node pipeline-init.js --sequence
  node pipeline-init.js --list
  node pipeline-init.js --detect-orphans

Commands:
  --init              Initialize new pipeline
  --sequence          Get/increment sequence counter
  --list              List resumable pipelines
  --detect-orphans    Find orphaned (incomplete) pipelines

Options:
  --project-name      Project name for pipeline ID
  --scope             Project scope (PoC|MVP|MVP+|produccion|enterprise)
  --user-prompt       Original user prompt
  --output json       Output as JSON (default)
  --output text       Output as human-readable text
  --help, -h          Show this help

Exit Codes:
  0 - Success
  1 - Error (see error code in output)
`);
}

/**
 * @owner mais_ops_docs_one
 * Load sequence file
 */
function loadSequence() {
  if (!fs.existsSync(SEQUENCE_FILE)) {
    return { ...DEFAULT_SEQUENCE };
  }

  try {
    return readJson(SEQUENCE_FILE, DEFAULT_SEQUENCE);
  } catch (e) {
    return { ...DEFAULT_SEQUENCE };
  }
}

/**
 * @owner mais_ops_docs_one
 * Save sequence file
 */
function saveSequence(sequence) {
  const dir = path.dirname(SEQUENCE_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  sequence.updated = new Date().toISOString();
  fs.writeFileSync(SEQUENCE_FILE, JSON.stringify(sequence, null, 2));
}

/**
 * @owner mais_ops_docs_one
 * Generate project 4-char code from name
 */
function generateProjectCode(name) {
  if (!name) return 'PROJ';

  // Clean name: only alphanumeric
  const clean = name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();

  // Take first 4 chars, pad if needed
  if (clean.length >= 4) {
    return clean.substring(0, 4);
  }
  return (clean + 'XXXX').substring(0, 4);
}

/**
 * @owner mais_ops_docs_one
 * Generate pipeline ID
 */
function generatePipelineId(projectName) {
  const sequence = loadSequence();
  const projectCode = generateProjectCode(projectName);

  // Increment sequence
  sequence.last_sequence++;
  const seqNum = String(sequence.last_sequence).padStart(4, '0');

  // Update by_project tracking
  if (!sequence.by_project[projectCode]) {
    sequence.by_project[projectCode] = [];
  }
  sequence.by_project[projectCode].push(sequence.last_sequence);

  saveSequence(sequence);

  return `PIPE-${projectCode}-${seqNum}`;
}

/**
 * @owner mais_ops_docs_one
 * Get sequence info
 */
function getSequenceInfo() {
  const sequence = loadSequence();
  return {
    success: true,
    last_sequence: sequence.last_sequence,
    projects_count: Object.keys(sequence.by_project).length,
    updated: sequence.updated
  };
}

/**
 * @owner mais_ops_docs_one
 * Load template and populate
 */
function loadTemplate(pipelineId, scope, userPrompt) {
  let template;

  if (fs.existsSync(TEMPLATE_FILE)) {
    try {
      template = readJson(TEMPLATE_FILE);
    } catch (e) {
      template = createDefaultTemplate();
    }
  } else {
    template = createDefaultTemplate();
  }

  // Populate template
  const now = new Date().toISOString();
  template.pipeline_id = pipelineId;
  template.metadata.created = now;
  template.metadata.updated = now;
  template.metadata.scope = scope;
  template.metadata.user_prompt_original = userPrompt || '';
  template.metadata.project_root = PROJECT_ROOT;
  template.state.current_step = 'IDLE';
  template.state.current_status = 'pending';
  template.state.can_resume = true;
  template.state.started_at = now;

  return template;
}

/**
 * @owner mais_ops_docs_one
 * Create default template structure
 */
function createDefaultTemplate() {
  return {
    pipeline_id: '',
    metadata: {
      created: null,
      updated: null,
      scope: 'MVP',
      stack: [],
      user_prompt_original: '',
      project_root: '',
      options: {
        skip_steps: [],
        max_retries: 3,
        timeout_per_step_minutes: 30,
        auto_continue: true
      }
    },
    state: {
      current_step: 'IDLE',
      current_status: 'pending',
      previous_step: null,
      started_at: null,
      completed_at: null,
      can_resume: true,
      total_steps: 6,
      completed_steps: 0
    },
    artifacts: {
      prd_path: null,
      plan_path: null,
      exec_progress_path: null,
      exec_output_dir: null,
      analysis_path: null,
      fix_report_path: null
    },
    context: {
      project_id: null,
      analysis_id: null,
      fix_id: null,
      target_path: null,
      critical_findings_count: 0,
      fixes_applied_count: 0,
      pipeline_loop_control: {
        current_iteration: 0,
        max_iterations: 5,
        stagnation_count: 0,
        stagnation_threshold: 3,
        last_iteration_reason: null,
        last_error_signature: null,
        convergence_metrics: [],
        rollback_on_regression: true
      },
      verify_results: {
        build_passed: null,
        tests_passed: null,
        test_summary: null,
        lint_passed: null,
        last_verify_at: null
      }
    },
    steps: {
      prd: { status: 'pending' },
      plan: { status: 'pending' },
      exec: { status: 'pending' },
      analyst: { status: 'pending' },
      fixer: { status: 'pending' },
      verify: { status: 'pending' }
    },
    history: [],
    errors: []
  };
}

/**
 * @owner mais_ops_docs_one
 * Initialize new pipeline
 */
function initPipeline(projectName, scope, userPrompt) {
  // Generate pipeline ID
  const pipelineId = generatePipelineId(projectName);

  // Create pipeline directory
  const pipelineDir = path.join(PIPELINE_DIR, pipelineId);
  if (!fs.existsSync(pipelineDir)) {
    fs.mkdirSync(pipelineDir, { recursive: true });
    fs.mkdirSync(path.join(pipelineDir, 'checkpoints'), { recursive: true });
  }

  // Load and populate template
  const state = loadTemplate(pipelineId, scope, userPrompt);

  // Write state file
  const statePath = path.join(pipelineDir, 'pipeline_context.json');
  fs.writeFileSync(statePath, JSON.stringify(state, null, 2));

  return {
    success: true,
    pipeline_id: pipelineId,
    state_path: `.claude/Framework/commands/mais_dev_team/${pipelineId}/pipeline_context.json`,
    is_resume: false,
    scope: scope,
    created_at: state.metadata.created
  };
}

/**
 * @owner mais_ops_docs_one
 * List resumable pipelines
 */
function listPipelines() {
  if (!fs.existsSync(PIPELINE_DIR)) {
    return { success: true, pipelines: [], count: 0 };
  }

  const pipelines = [];
  const dirs = fs.readdirSync(PIPELINE_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory() && d.name.startsWith('PIPE-'));

  for (const dir of dirs) {
    const statePath = path.join(PIPELINE_DIR, dir.name, 'pipeline_context.json');
    if (!fs.existsSync(statePath)) continue;

    try {
      const state = readJson(statePath);
      const canResume = state.state?.can_resume !== false &&
        RESUMABLE_STATES.includes(state.state?.current_step);

      pipelines.push({
        pipeline_id: dir.name,
        current_step: state.state?.current_step,
        current_status: state.state?.current_status,
        can_resume: canResume,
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

  return {
    success: true,
    pipelines: pipelines,
    count: pipelines.length
  };
}

/**
 * @owner mais_ops_docs_one
 * Detect orphaned pipelines
 */
function detectOrphans() {
  const { pipelines } = listPipelines();

  const orphans = pipelines.filter(p =>
    p.can_resume &&
    p.current_step !== 'IDLE' &&
    p.current_step !== 'PIPELINE_COMPLETE' &&
    p.current_step !== 'PIPELINE_FAILED' &&
    p.current_step !== 'ABORTED'
  );

  return {
    success: true,
    orphans: orphans,
    count: orphans.length,
    has_orphans: orphans.length > 0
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

      case 'sequence':
        output = getSequenceInfo();
        break;

      case 'list':
        output = listPipelines();
        break;

      case 'detect-orphans':
        output = detectOrphans();
        break;

      case 'init':
        if (!args.projectName) {
          output = {
            success: false,
            error: 'MISSING-PROJECT-NAME',
            message: '--project-name is required for --init'
          };
        } else {
          output = initPipeline(args.projectName, args.scope, args.userPrompt);
        }
        break;

      default:
        output = {
          success: false,
          error: 'INVALID-COMMAND',
          message: 'Command required: --init, --sequence, --list, or --detect-orphans'
        };
    }

    if (args.output === 'json') {
      console.log(JSON.stringify(output, null, 2));
    } else {
      if (output.success) {
        console.log('[OK]', output.pipeline_id || 'Operation completed');
        if (output.pipelines) {
          console.log(`  Found ${output.count} pipelines`);
        }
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

