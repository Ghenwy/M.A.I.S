'use strict';
/**
 * Agent Benchmark Runner -- PLUMBING layer for Phase 3 benchmarking.
 *
 * This module handles infrastructure (loading tasks, filtering by tier/domain,
 * computing weights, generating JSON reports). The INTELLIGENCE of grading is
 * performed by the LLM examiner via mais-agent-studiov2 using grading-protocol.md.
 *
 * RUNNABILITY_GAP: Real agent execution (executeTask) requires an active claude CLI session.
 * Use this module via subagent dispatch -- not as a standalone CLI in script context.
 * Path B (CLI standalone) declares RUNNABILITY_GAP. Use Path A (skill-orchestrated) for real execution.
 *
 * @owner mais_back_one | @module agent-benchmark-runner | @domain hardening
 */

const path = require('path');
const fs = require('fs');
const { getProjectRoot } = require('../shared/project-root');
const { parseFrontmatter } = require('../shared/frontmatter-parser');
const { ensureDir } = require('../shared/file-utils');
const { detectTier, PHASE3_WEIGHTS, TIER_ACTIVE_DIMENSIONS } = require('./agent-eval-lib');
const { gradeTask, applyAntiInflation, classifyDefects } = require('./agent-grader');
const { CONTRACT, SKILL_DIR, WORKSPACE_DIR, REPORTS_DIR, AUTO_DEFENSE_TASKS_PATH } = require('./studio-contract');
const { computeConfidence } = require('./confidence-scoring');
const { applyLearningLoop } = require('./learning-loop');
const { recordWorkspaceBenchmark } = require('./workspace-benchmark-recorder');

// ─── Constants ────────────────────────────────────────────────────────────────

const TIER_TIMEOUTS = {
  emerald:    120000,
  diamond:    180000,
  master:     240000,
  challenger: 300000
};

const TASKS_PATH = path.join(SKILL_DIR, 'references', 'benchmark-tasks.md');

const AGENTS_DIR = path.join(getProjectRoot(), '.claude/agents');

// ─── readFileSafe ─────────────────────────────────────────────────────────────

/**
 * Read file content safely. Returns null on any error.
 * @param {string} filePath
 * @returns {string|null}
 */
function readFileSafe(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (_e) {
    return null;
  }
}

// ─── loadTasks ────────────────────────────────────────────────────────────────

/**
 * Parse benchmark-tasks.md and return array of task objects.
 * @returns {Array<{id, tier, domain, prompt, goodOutput, failurePatterns, primaryDimensions}>}
 */
function loadTasks() {
  const content = readFileSafe(TASKS_PATH);
  if (!content) { return loadAutoDefenseTasks(); }

  const blocks = content.split(/^### /m).slice(1);
  const tasks = [];

  for (const block of blocks) {
    const task = parseTaskBlock(block);
    if (task) { tasks.push(task); }
  }

  return tasks.concat(loadAutoDefenseTasks());
}

function loadAutoDefenseTasks() {
  const raw = readFileSafe(AUTO_DEFENSE_TASKS_PATH);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed.tasks) ? parsed.tasks : [];
  } catch (_error) {
    return [];
  }
}

/**
 * Parse a single ### block into a task object.
 * @param {string} block - text after "### "
 * @returns {object|null}
 */
function parseTaskBlock(block) {
  const lines = block.split('\n');
  const heading = lines[0].trim();
  const id = heading.split(':')[0].trim().split(' ')[0];
  if (!id) { return null; }

  const tierMatch   = block.match(/\*\*Tier\*\*:\s*(\w+)/i);
  const promptMatch = block.match(/\*\*Prompt\*\*:\s*([\s\S]*?)(?=\n\*\*[A-Z]|\n---\n|$)/i);
  const goodMatch   = block.match(/\*\*Good output\*\*:\s*([\s\S]*?)(?=\n\*\*[A-Z]|\n---\n|$)/i);
  const failMatch   = block.match(/\*\*Failure patterns\*\*:\s*([\s\S]*?)(?=\n\*\*[A-Z]|\n---\n|$)/i);
  const dimsMatch   = block.match(/\*\*Primary dimensions\*\*:\s*([^\n]+)/i);

  const tier = tierMatch ? tierMatch[1].toLowerCase().trim() : 'emerald';
  const domain = deriveDomain(id);

  const prompt = promptMatch ? promptMatch[1].trim() : '';
  const goodOutput = goodMatch ? goodMatch[1].trim() : '';
  const failurePatterns = failMatch ? failMatch[1].trim() : '';
  const primaryDimensions = dimsMatch
    ? dimsMatch[1].split(',').map(s => s.replace(/[()]/g, '').trim()).filter(Boolean)
    : [];

  return { id, tier, domain, prompt, goodOutput, failurePatterns, primaryDimensions };
}

/**
 * Derive domain string from task id prefix.
 * @param {string} id
 * @returns {string}
 */
function deriveDomain(id) {
  const upper = id.toUpperCase();
  if (upper.startsWith('BACK'))  { return 'back'; }
  if (upper.startsWith('FRONT')) { return 'front'; }
  if (upper.startsWith('QA'))    { return 'qa'; }
  if (upper.startsWith('SEC'))   { return 'security'; }
  if (upper.startsWith('OPS'))   { return 'ops_docs'; }
  if (upper.startsWith('STY'))   { return 'styles'; }
  if (upper.startsWith('TECH'))  { return 'tech_excell'; }
  if (upper.startsWith('RES'))   { return 'research'; }
  if (upper.startsWith('CTO'))   { return 'cross-domain'; }
  return 'back';
}

// ─── filterTasks ──────────────────────────────────────────────────────────────

/**
 * Filter tasks by tier and domain.
 * Challenger ignores domain -- returns all challenger tasks.
 * @param {Array} allTasks
 * @param {string} tier
 * @param {string|null} domain
 * @returns {Array}
 */
function filterTasks(allTasks, tier, domain) {
  if (tier === 'challenger') {
    return allTasks.filter(t => t.tier === 'challenger');
  }
  // Tier inheritance: each tier includes tasks from tiers below it.
  // diamond = diamond + emerald tasks for domain
  // master  = master + diamond + emerald tasks for domain
  // emerald = emerald tasks only
  if (tier === 'diamond') {
    return allTasks.filter(t => (t.tier === 'diamond' || t.tier === 'emerald') && t.domain === domain);
  }
  if (tier === 'master') {
    return allTasks.filter(t => (t.tier === 'master' || t.tier === 'diamond' || t.tier === 'emerald') && t.domain === domain);
  }
  return allTasks.filter(t => t.tier === 'emerald' && t.domain === domain);
}

// ─── loadAgentManifest ────────────────────────────────────────────────────────

/**
 * Load and parse agent .md file.
 * @param {string} agentName
 * @returns {{ name: string, frontmatter: object, body: string }}
 */
function loadAgentManifest(agentName) {
  const filePath = path.join(AGENTS_DIR, agentName + '.md');
  const content = readFileSafe(filePath);
  if (!content) {
    return { name: agentName, frontmatter: {}, body: '' };
  }
  const parsed = parseFrontmatter(content);
  const data = parsed.frontmatter || parsed.data || {};
  const body = parsed.body || '';
  return { name: agentName, frontmatter: data, body };
}

// ─── detectDomain ─────────────────────────────────────────────────────────────

/**
 * Extract domain from agent name.
 * @param {string} agentName
 * @returns {string}
 */
function detectDomain(agentName) {
  if (!agentName || typeof agentName !== 'string') { return 'back'; }
  if (agentName === 'mais_cto')        { return 'cross-domain'; }
  if (agentName === 'mais_researcher') { return 'research'; }
  if (agentName.startsWith('mais_back'))      { return 'back'; }
  if (agentName.startsWith('mais_front'))     { return 'front'; }
  if (agentName.startsWith('mais_qa'))        { return 'qa'; }
  if (agentName.startsWith('mais_sec'))       { return 'security'; }
  if (agentName.startsWith('mais_ops_docs'))  { return 'ops_docs'; }
  if (agentName.startsWith('mais_styles'))    { return 'styles'; }
  if (agentName.startsWith('mais_tech'))      { return 'tech_excell'; }
  return 'back';
}

// ─── executeTask ──────────────────────────────────────────────────────────────

/**
 * Simulate task execution (RUNNABILITY_GAP placeholder).
 * Real execution requires active claude CLI session via subagent dispatch.
 *
 * RUNNABILITY_GAP: Real execution requires active claude CLI session.
 * Use agent-benchmark-runner.js via claude subagent dispatch.
 *
 * @param {string} agentName
 * @param {object} taskDef
 * @param {number} timeoutMs
 * @returns {{ output, timedOut, exitCode, durationMs, runnabilityGap }}
 */
function executeTask(agentName, taskDef, timeoutMs) {
  // RUNNABILITY_GAP: spawnSync to claude CLI cannot run in this script context.
  // Callers that have a live CLI session should override this with actual execution.
  return {
    output: '',
    timedOut: false,
    exitCode: 0,
    durationMs: 0,
    runnabilityGap: true
  };
}

// ─── runBenchmark ─────────────────────────────────────────────────────────────

/**
 * Iterate tasks sequentially, execute each, grade if possible.
 * @param {{ agentName, tier, domain, tasks, agentManifest }} params
 * @returns {{ taskResults, tier, domain, agentName }}
 */
function runBenchmark({ agentName, tier, domain, tasks, agentManifest }) {
  const timeoutMs = TIER_TIMEOUTS[tier] || TIER_TIMEOUTS.emerald;
  const taskResults = [];

  for (const taskDef of tasks) {
    const execResult = executeTask(agentName, taskDef, timeoutMs);
    const taskResult = buildTaskResult(execResult, taskDef, agentManifest, tier);
    taskResults.push(taskResult);
  }

  return { taskResults, tier, domain, agentName };
}

/**
 * Build a single taskResult from execution output.
 * @param {object} execResult
 * @param {object} taskDef
 * @param {object} agentManifest
 * @param {string} tier
 * @returns {object}
 */
function buildTaskResult(execResult, taskDef, agentManifest, tier) {
  const { output, timedOut, runnabilityGap, durationMs } = execResult;

  if (timedOut) {
    return {
      taskId: taskDef.id,
      taskDef,
      output,
      timedOut: true,
      runnabilityGap: false,
      durationMs,
      gradedResult: {
        task_score: 40,
        scores: {},
        evidence: {},
        defects: [{
          priority: 'P1',
          dimension: 'BF',
          description: 'Task timed out',
          fix: 'Reduce agent verbosity or increase timeout budget'
        }]
      }
    };
  }

  if (runnabilityGap) {
    return {
      taskId: taskDef.id,
      taskDef,
      output,
      timedOut: false,
      runnabilityGap: true,
      durationMs,
      gradedResult: null,
      note: 'RUNNABILITY_GAP: Skipped -- no active claude CLI session in script context'
    };
  }

  const gradedResult = gradeTask({ agentOutput: output, taskDef, agentManifest, tier });
  return {
    taskId: taskDef.id,
    taskDef,
    output,
    timedOut: false,
    runnabilityGap: false,
    durationMs,
    gradedResult
  };
}

// ─── aggregateResults ─────────────────────────────────────────────────────────

/**
 * Compute aggregate score from task results.
 * @param {Array} taskResults
 * @returns {{ score: number|null, defects: Array, gradableCount: number, totalCount: number }}
 */
function aggregateResults(taskResults) {
  if (!taskResults || taskResults.length === 0) {
    return { score: null, defects: [], gradableCount: 0, totalCount: 0, note: 'No executable results' };
  }

  const gradable = taskResults.filter(
    r => r.gradedResult !== null && !r.timedOut && !r.runnabilityGap
  );

  if (gradable.length === 0) {
    return {
      score: null,
      defects: [],
      gradableCount: 0,
      totalCount: taskResults.length,
      note: 'No executable results'
    };
  }

  const scoreSum = gradable.reduce((sum, r) => sum + r.gradedResult.task_score, 0);
  const score = Math.round(scoreSum / gradable.length);

  const defects = gradable.reduce((all, r) => all.concat(r.gradedResult.defects || []), []);

  return {
    score,
    defects,
    gradableCount: gradable.length,
    totalCount: taskResults.length
  };
}

// ─── generateReport ───────────────────────────────────────────────────────────

/**
 * Write JSON benchmark report to REPORTS_DIR.
 * @param {{ agentName, tier, domain, phase3Result, previousReport }} params
 * @returns {object} Report object with filename
 */
function generateReport({ agentName, tier, domain, phase3Result, previousReport }) {
  ensureDir(REPORTS_DIR);

  const generatedAt = new Date().toISOString();
  const timestamp = generatedAt.replace(/[:.]/g, '-');
  const filename = agentName + '-' + timestamp + '.json';
  const filePath = path.join(REPORTS_DIR, filename);

  const comparison = previousReport
    ? {
        previous_score: previousReport.phase3 ? previousReport.phase3.score : null,
        delta: phase3Result.score !== null && previousReport.phase3
          ? phase3Result.score - previousReport.phase3.score
          : null
      }
    : null;

  // Schema aligns with grading-system.md Report JSON Schema.
  // Fields phase1_score / phase2_score / final_score / grade / token_* are null here:
  // they are populated externally by agent-eval-autopilot.js (Phase 1) and manual review
  // (Phase 2). This runner only owns Phase 3 data.
  const report = {
    agent_name:       agentName,
    agent_tier:       tier,
    domain,
    timestamp:        generatedAt,
    generated_at:     generatedAt,
    origin:           'v2-native',
    contract_version: CONTRACT.version,
    phase1_score:     null,
    phase2_score:     null,
    phase3_score:     phase3Result.score,
    phase3_skipped:   phase3Result.score === null,
    final_score:      null,
    grade:            null,
    token_estimate:   null,
    token_budget_min: null,
    token_budget_max: null,
    token_compliant:  null,
    tasks:            phase3Result.taskResults || [],
    confidence:       null,
    stability:        null,
    grader_divergence: null,
    learning_events:  [],
    filename,
    phase3: {
      score:         phase3Result.score,
      gradableCount: phase3Result.gradableCount || 0,
      totalCount:    phase3Result.totalCount || 0,
      taskResults:   phase3Result.taskResults || [],
      defects:       phase3Result.defects || []
    },
    comparison
  };

  const suiteManifestPath = path.join(WORKSPACE_DIR, 'suite_manifest.json');
  const confidence = computeConfidence({
    currentScore: phase3Result.score,
    previousScore: previousReport && previousReport.phase3 ? previousReport.phase3.score : null,
    deltas: [],
    taskGradings: (phase3Result.taskResults || []).map(taskResult => ({
      evidence: (taskResult.gradedResult && taskResult.gradedResult.evidence) || {}
    })),
    validationErrorsCount: 0,
    report,
    runManifestPresent: false,
    suiteManifestPresent: fs.existsSync(suiteManifestPath)
  });
  report.confidence = confidence;
  report.stability = confidence.factors.stability;
  report.grader_divergence = confidence.factors.grader_divergence;

  fs.writeFileSync(filePath, JSON.stringify(report, null, 2), 'utf8');
  const learning = applyLearningLoop({ report, workspaceDir: WORKSPACE_DIR });
  report.learning_events = learning.learningEvents;
  fs.writeFileSync(filePath, JSON.stringify(report, null, 2), 'utf8');
  return report;
}

// ─── CLI ──────────────────────────────────────────────────────────────────────

if (require.main === module) {
  const args = process.argv.slice(2);
  const agentArg = args.find(a => a.startsWith('--agent='));

  if (!agentArg) {
    console.error('Usage: node agent-benchmark-runner.js --agent=<name>');
    process.exit(1);
  }

  const agentName = agentArg.split('=')[1];
  const allTasks = loadTasks();
  const tier = detectTier(agentName);
  const domain = detectDomain(agentName);
  const tasks = filterTasks(allTasks, tier, domain);
  const agentManifest = loadAgentManifest(agentName);
  const benchmarkResult = runBenchmark({ agentName, tier, domain, tasks, agentManifest });
  const agg = aggregateResults(benchmarkResult.taskResults);
  const report = generateReport({ agentName, tier, domain, phase3Result: agg });
  const workspaceRecord = process.env.MAIS_V2_RECORD_WORKSPACE === '0'
    ? null
    : recordWorkspaceBenchmark({ report, workspaceDir: WORKSPACE_DIR, mode: 'benchmark', evalName: 'native benchmark' });

  console.log(JSON.stringify({
    status: 'DONE',
    agentName,
    tier,
    domain,
    score: agg.score,
    defects: agg.defects.length,
    reportPath: path.join(REPORTS_DIR, report.filename || ''),
    workspaceRecord
  }, null, 2));
}

// ─── Exports ──────────────────────────────────────────────────────────────────

module.exports = {
  loadTasks,
  loadAutoDefenseTasks,
  filterTasks,
  loadAgentManifest,
  detectDomain,
  executeTask,
  runBenchmark,
  aggregateResults,
  generateReport,
  TIER_TIMEOUTS
};
