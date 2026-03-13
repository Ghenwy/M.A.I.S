'use strict';
// @owner mais_back_one | @module dashboard-parser | @domain mais-agent-studiov2
// Pure data layer: reads workspace iteration dirs, parses benchmark.json files,
// computes agent stats, mode usage, and builds the full dashboard data object.
// No HTML, no child_process, no network. Only fs.readFileSync for I/O.

const fs = require('fs');
const path = require('path');
const { CONTRACT } = require('../runtime/studio-contract');

/**
 * @typedef {Object} IterationData
 * @property {number} iteration
 * @property {string} timestamp
 * @property {string} skillVersion
 * @property {Object[]} runs
 * @property {Object} runSummary
 */

/**
 * @typedef {Object} EvalRun
 * @property {number} evalId
 * @property {string} configuration
 * @property {number} passRate
 * @property {number} passed
 * @property {number} failed
 * @property {number} total
 * @property {number} timeSeconds
 * @property {number} tokens
 * @property {string[]} failedAssertions
 */

/**
 * @typedef {Object} AgentStats
 * @property {string} name
 * @property {string} tier - 'challenger'|'master'|'diamond'|'emerald'|'unknown'
 * @property {number} evalCount
 * @property {number[]} passRateHistory - one entry per iteration evaluated
 * @property {number} lastPassRate
 * @property {string} lastGrade - 'S+'|'S'|'A'|'B'|'C'|'D'
 * @property {number[]} iterationsEvaluated
 */

/**
 * @typedef {Object} ModeUsage
 * @property {number} benchmark
 * @property {number} create
 * @property {number} correct
 * @property {number} migrate
 */

/**
 * @typedef {Object} DashboardData
 * @property {string} skillName
 * @property {string} currentVersion
 * @property {number} totalIterations
 * @property {number} totalEvals
 * @property {AgentStats[]} agents
 * @property {IterationData[]} iterations
 * @property {ModeUsage} modeUsage
 * @property {number} globalPassRate
 * @property {string} generatedAt
 */

/**
 * Reads all iteration-N/ directories from workspacePath, parses each benchmark.json,
 * and returns an array of IterationData sorted ascending by iteration number.
 * Returns [] if workspace does not exist or contains no valid iterations.
 *
 * @param {string} workspacePath - Absolute path to workspace directory
 * @returns {IterationData[]} Sorted array of parsed iteration data
 */
function parseWorkspaceIterations(workspacePath) {
  if (!fs.existsSync(workspacePath)) {
    return [];
  }

  let entries;
  try {
    entries = fs.readdirSync(workspacePath, { withFileTypes: true });
  } catch (err) {
    process.stderr.write(`[dashboard-parser] Failed to read workspace: ${err.message}\n`);
    return [];
  }

  const iterationDirs = entries
    .filter(e => e.isDirectory() && /^iteration-\d+$/.test(e.name))
    .sort((a, b) => {
      const na = parseInt(a.name.split('-')[1], 10);
      const nb = parseInt(b.name.split('-')[1], 10);
      return na - nb;
    });

  const results = [];
  for (const dir of iterationDirs) {
    const benchmarkPath = path.join(workspacePath, dir.name, 'benchmark.json');
    const parsed = parseBenchmarkFile(benchmarkPath);
    if (!parsed) continue;
    const runManifests = parseIterationRunManifests(path.join(workspacePath, dir.name));

    const iterNum = parseInt(dir.name.split('-')[1], 10);
    results.push({
      iteration: parsed.metadata.iteration || iterNum,
      timestamp: parsed.metadata.timestamp || '',
      skillName: parsed.metadata.skill_name || 'unknown',
      skillVersion: parsed.metadata.skill_version || parsed.metadata.skill_name || 'unknown',
      runs: parsed.runs || [],
      runSummary: parsed.run_summary || {},
      agentsEvaluated: parsed.metadata.agents_evaluated || {},
      runManifests,
      origin: parsed.origin || (parsed.metadata && parsed.metadata.import_origin) || 'unknown',
      confidence: parsed.confidence || null,
      stability: parsed.stability || null,
      graderDivergence: parsed.grader_divergence || null,
      learningEvents: parsed.learning_events || []
    });
  }

  return results.sort((a, b) => a.iteration - b.iteration);
}

/**
 * Reads and validates a single benchmark.json file.
 * Returns the parsed object or null on error (file not found, invalid JSON,
 * or missing required fields: runs array or metadata.iteration).
 *
 * @param {string} benchmarkPath - Absolute path to benchmark.json
 * @returns {Object|null} Parsed benchmark or null
 */
function parseBenchmarkFile(benchmarkPath) {
  if (!fs.existsSync(benchmarkPath)) {
    return null;
  }

  let raw;
  try {
    raw = fs.readFileSync(benchmarkPath, 'utf8');
  } catch (err) {
    process.stderr.write(`[dashboard-parser] Cannot read ${benchmarkPath}: ${err.message}\n`);
    return null;
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    process.stderr.write(`[dashboard-parser] Invalid JSON in ${benchmarkPath}: ${err.message}\n`);
    return null;
  }

  if (!parsed.metadata) {
    process.stderr.write(`[dashboard-parser] Missing metadata in ${benchmarkPath}\n`);
    return null;
  }
  if (!Array.isArray(parsed.runs)) {
    process.stderr.write(`[dashboard-parser] Missing runs array in ${benchmarkPath}\n`);
    return null;
  }

  return parsed;
}

function parseIterationRunManifests(iterationDir) {
  const manifests = new Map();
  if (!fs.existsSync(iterationDir)) return manifests;
  const entries = fs.readdirSync(iterationDir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory() || !entry.name.startsWith('test-')) continue;
    const manifestPath = path.join(iterationDir, entry.name, 'run_manifest.json');
    if (!fs.existsSync(manifestPath)) continue;
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      manifests.set(String(manifest.eval_id), manifest);
    } catch (_error) {
      continue;
    }
  }
  return manifests;
}

/**
 * Reads evals.json from the workspace and builds a Map<evalId, agentName>.
 * Fix A fallback: extracts agent name from prompt text using regex mais_[a-z_]+.
 * Returns empty Map if evals.json is missing or invalid.
 *
 * @param {string} workspacePath - Absolute path to workspace directory
 * @returns {Map<number, string>} Map of eval ID to agent name
 */
function parseEvalsJson(workspacePath) {
  const evalsPath = path.join(workspacePath, 'evals', 'evals.json');
  if (!fs.existsSync(evalsPath)) return new Map();

  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(evalsPath, 'utf8'));
  } catch (err) {
    process.stderr.write(`[dashboard-parser] Cannot parse evals.json: ${err.message}\n`);
    return new Map();
  }

  const result = new Map();
  const evals = parsed.evals || [];
  for (const ev of evals) {
    const agentName = ev.agent_name || extractAgentFromPrompt(ev.prompt || '');
    if (agentName) result.set(ev.id, agentName);
  }
  return result;
}

/**
 * Extracts an agent name (mais_xxx pattern) from a prompt string.
 * Returns null if no MAIS agent name found.
 *
 * @param {string} prompt - Eval prompt text
 * @returns {string|null} Agent name or null
 */
function extractAgentFromPrompt(prompt) {
  const match = prompt.match(/\bmais_[a-z_]+\b/);
  return match ? match[0] : null;
}

/**
 * Resolves the agent name for a single run, using Fix B then Fix A then fallback.
 * Fix B: run.agent_name || metadata.agents_evaluated[evalId]
 * Fix A: evalsMap from evals.json
 *
 * @param {Object} run - Single run object from benchmark.json
 * @param {Object} iterMetadata - metadata.agents_evaluated map (may be undefined)
 * @param {Map<number, string>} evalsMap - From parseEvalsJson()
 * @returns {string} Resolved agent name
 */
function resolveAgentName(run, iterMetadata, evalsMap, runManifests) {
  // Fix B — per-run field
  if (run.agent_name && run.agent_name !== 'unknown') return run.agent_name;

  const manifest = runManifests && runManifests.get(String(run.eval_id));
  if (manifest && manifest.agent_name) return manifest.agent_name;

  // Fix B — metadata map
  const evalKey = String(run.eval_id);
  if (iterMetadata && iterMetadata[evalKey]) return iterMetadata[evalKey];

  // Fix A — evals.json fallback
  const fromEvals = evalsMap.get(run.eval_id);
  if (fromEvals) return fromEvals;

  return 'unknown';
}

/**
 * Extracts the primary agent name from a runs array.
 * Delegates to resolveAgentName for eval_id 1 as a convenience wrapper.
 *
 * @param {Object[]} runs - Array of run objects from benchmark.json
 * @param {Object} [metadata] - Benchmark metadata object
 * @returns {string} Agent name or 'unknown'
 */
function detectAgentName(runs, metadata) {
  if (metadata && metadata.agent_name) return metadata.agent_name;
  const firstRun = runs.find(r => r.configuration && r.configuration.startsWith('with_skill'));
  if (!firstRun) return 'unknown';
  const agentsEval = metadata && metadata.agents_evaluated;
  if (agentsEval && agentsEval[String(firstRun.eval_id)]) {
    return agentsEval[String(firstRun.eval_id)];
  }
  return 'unknown';
}

/**
 * Determines agent tier by pattern matching the agent name.
 * Pure function, no I/O.
 *
 * @param {string} agentName - Agent name string (e.g. 'mais_back_worker_one')
 * @returns {string} Tier: 'challenger'|'master'|'diamond'|'emerald'|'unknown'
 */
function detectAgentTier(agentName) {
  if (!agentName || typeof agentName !== 'string') return 'unknown';
  if (agentName === 'mais_cto') return 'challenger';
  if (/_master$/.test(agentName)) return 'master';
  // Check worker BEFORE _one/_two because 'mais_back_worker_one' ends in _one but is emerald
  if (/_worker_/.test(agentName)) return 'emerald';
  if (/_one$/.test(agentName) || /_two$/.test(agentName)) return 'diamond';
  return 'unknown';
}

/**
 * Maps a pass rate (0-1) to a letter grade string.
 * Pure function, no I/O.
 *
 * @param {number} passRate - Pass rate between 0 and 1
 * @returns {string} Grade: 'S+'|'S'|'A'|'B'|'C'|'D'
 */
function computeGrade(passRate) {
  if (passRate >= 0.95) return 'S+';
  if (passRate >= 0.88) return 'S';
  if (passRate >= 0.78) return 'A';
  if (passRate >= 0.65) return 'B';
  if (passRate >= 0.50) return 'C';
  return 'D';
}

/**
 * Extracts the with_skill pass rate mean from a run_summary object.
 * Handles both versioned keys (with_skill_v1.2.2) and plain keys (with_skill).
 *
 * @param {Object} runSummary - run_summary object from benchmark.json
 * @returns {number|null} Pass rate mean or null if not found
 */
function extractWithSkillPassRate(runSummary) {
  for (const key of Object.keys(runSummary)) {
    if (key.startsWith('with_skill')) {
      const entry = runSummary[key];
      if (entry && entry.pass_rate && typeof entry.pass_rate.mean === 'number') {
        return entry.pass_rate.mean;
      }
    }
  }
  return null;
}

/**
 * Extracts the skill name key from run_summary (e.g. 'with_skill_v1.2.2').
 *
 * @param {Object} runSummary - run_summary from benchmark.json
 * @returns {string|null} Key name or null
 */
function extractWithSkillKey(runSummary) {
  for (const key of Object.keys(runSummary)) {
    if (key.startsWith('with_skill')) return key;
  }
  return null;
}

/**
 * Aggregates per-agent stats from all iterations.
 * Resolves each run's agent name via the Fix B -> Fix A -> fallback chain.
 * Each unique agent name becomes a separate AgentStats entry.
 *
 * @param {IterationData[]} iterations - Parsed iteration data array
 * @param {string} workspacePath - Absolute path to workspace (for Fix A evals.json lookup)
 * @returns {AgentStats[]} Array of agent stats, one per unique agent found
 */
function buildAgentStats(iterations, workspacePath) {
  const agentMap = new Map();
  const evalsMap = workspacePath ? parseEvalsJson(workspacePath) : new Map();

  for (const iter of iterations) {
    const agentsEvaluated = iter.agentsEvaluated || {};
    const runManifests = iter.runManifests || new Map();
    const withSkillRuns = (iter.runs || []).filter(r =>
      r.configuration && r.configuration.startsWith('with_skill')
    );

    for (const run of withSkillRuns) {
      const agentName = resolveAgentName(run, agentsEvaluated, evalsMap, runManifests);
      const passRate = run.result && typeof run.result.pass_rate === 'number'
        ? run.result.pass_rate : null;
      if (passRate === null) continue;

      if (!agentMap.has(agentName)) {
        agentMap.set(agentName, {
          name: agentName,
          tier: detectAgentTier(agentName),
          evalCount: 0,
          passRateHistory: [],
          lastPassRate: 0,
          lastGrade: 'D',
          iterationsEvaluated: [],
          originHistory: [],
          lastOrigin: 'unknown',
          confidenceHistory: [],
          lastConfidence: null
        });
      }

      const stats = agentMap.get(agentName);
      stats.passRateHistory.push(passRate);
      stats.lastPassRate = passRate;
      stats.lastGrade = computeGrade(passRate);
      stats.originHistory.push(iter.origin || 'unknown');
      stats.lastOrigin = iter.origin || 'unknown';
      if (iter.confidence && typeof iter.confidence.score === 'number') {
        stats.confidenceHistory.push(iter.confidence.score);
        stats.lastConfidence = iter.confidence.score;
      }
      if (!stats.iterationsEvaluated.includes(iter.iteration)) {
        stats.iterationsEvaluated.push(iter.iteration);
      }
      stats.evalCount++;
    }
  }

  return Array.from(agentMap.values());
}

/**
 * Counts test mode usages (benchmark/create/correct/migrate) by reading test dir names
 * across all iteration subdirectories in the workspace.
 * Dir pattern: test-N-<mode>-<description> or test-N-<mode>
 *
 * @param {string} workspacePath - Absolute path to workspace directory
 * @param {IterationData[]} iterations - Parsed iteration data (used for iteration numbers)
 * @returns {ModeUsage} Counts per mode
 */
function computeModeUsage(workspacePath, iterations) {
  const usage = { benchmark: 0, create: 0, correct: 0, migrate: 0 };

  if (!fs.existsSync(workspacePath)) return usage;

  let topEntries;
  try {
    topEntries = fs.readdirSync(workspacePath, { withFileTypes: true });
  } catch (err) {
    process.stderr.write(`[dashboard-parser] computeModeUsage read error: ${err.message}\n`);
    return usage;
  }

  const iterDirs = topEntries.filter(e => e.isDirectory() && /^iteration-\d+$/.test(e.name));

  for (const iterDir of iterDirs) {
    const iterPath = path.join(workspacePath, iterDir.name);
    let iterEntries;
    try {
      iterEntries = fs.readdirSync(iterPath, { withFileTypes: true });
    } catch (err) {
      continue;
    }

    for (const entry of iterEntries) {
      if (!entry.isDirectory()) continue;
      const manifestPath = path.join(iterPath, entry.name, 'run_manifest.json');
      let mode = null;
      if (fs.existsSync(manifestPath)) {
        try {
          mode = JSON.parse(fs.readFileSync(manifestPath, 'utf8')).mode || null;
        } catch (_error) {
          mode = null;
        }
      }
      if (!mode) {
        const nameParts = entry.name.split('-');
        if (nameParts.length >= 3 && nameParts[0] === 'test') {
          mode = nameParts[2].toLowerCase();
        }
      }
      if (mode && Object.prototype.hasOwnProperty.call(usage, mode)) {
        usage[mode]++;
      }
    }
  }

  return usage;
}

/**
 * Computes the global pass rate as the mean of all with_skill pass rate means
 * across all iterations.
 *
 * @param {IterationData[]} iterations - Parsed iteration data
 * @returns {number} Global mean pass rate (0-1), or 0 if no data
 */
function computeGlobalPassRate(iterations) {
  const rates = [];
  for (const iter of iterations) {
    const rate = extractWithSkillPassRate(iter.runSummary || {});
    if (rate !== null) rates.push(rate);
  }
  if (rates.length === 0) return 0;
  return rates.reduce((sum, r) => sum + r, 0) / rates.length;
}

/**
 * Counts total evals across all iterations (with_skill runs only).
 *
 * @param {IterationData[]} iterations - Parsed iteration data
 * @returns {number} Total eval count
 */
function countTotalEvals(iterations) {
  let total = 0;
  for (const iter of iterations) {
    const withSkillRuns = (iter.runs || []).filter(r =>
      r.configuration && r.configuration.startsWith('with_skill')
    );
    total += withSkillRuns.length;
  }
  return total;
}

function computeOriginStats(iterations) {
  const stats = { imported: 0, native: 0, unknown: 0 };
  for (const iter of iterations) {
    if (iter.origin === 'v1-import') stats.imported++;
    else if (iter.origin === 'v2-native') stats.native++;
    else stats.unknown++;
  }
  return stats;
}

function computeMeanConfidence(iterations) {
  const scores = iterations
    .map(iter => iter.confidence && iter.confidence.score)
    .filter(score => typeof score === 'number');
  if (scores.length === 0) return null;
  return Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length);
}

function readWorkspaceIdentity(workspacePath) {
  const suiteManifestPath = path.join(workspacePath, 'suite_manifest.json');
  if (fs.existsSync(suiteManifestPath)) {
    try {
      const suite = JSON.parse(fs.readFileSync(suiteManifestPath, 'utf8'));
      return {
        skillName: suite.skill_name || CONTRACT.skill_name,
        currentVersion: suite.skill_version || ('v' + (suite.contract_version || CONTRACT.version))
      };
    } catch (_error) {
      // fall through
    }
  }

  const evalsPath = path.join(workspacePath, 'evals', 'evals.json');
  if (fs.existsSync(evalsPath)) {
    try {
      const evals = JSON.parse(fs.readFileSync(evalsPath, 'utf8'));
      return {
        skillName: evals.skill_name || CONTRACT.skill_name,
        currentVersion: evals.skill_version || ('v' + CONTRACT.version)
      };
    } catch (_error) {
      // fall through
    }
  }

  return {
    skillName: CONTRACT.skill_name,
    currentVersion: 'v' + CONTRACT.version
  };
}

/**
 * Orchestrates all parsers and returns the full dashboard data object.
 *
 * @param {string} workspacePath - Absolute path to workspace directory
 * @returns {DashboardData} Complete dashboard data
 */
function buildDashboardData(workspacePath) {
  const iterations = parseWorkspaceIterations(workspacePath);
  const agents = buildAgentStats(iterations, workspacePath);
  const modeUsage = computeModeUsage(workspacePath, iterations);
  const globalPassRate = computeGlobalPassRate(iterations);
  const totalEvals = countTotalEvals(iterations);
  const originStats = computeOriginStats(iterations);
  const meanConfidence = computeMeanConfidence(iterations);
  const workspaceIdentity = readWorkspaceIdentity(workspacePath);

  const latestIter = iterations.length > 0 ? iterations[iterations.length - 1] : null;
  const skillName = workspaceIdentity.skillName;
  const currentVersion = workspaceIdentity.currentVersion || (latestIter ? latestIter.skillVersion : 'unknown');

  return {
    skillName,
    currentVersion,
    totalIterations: iterations.length,
    totalEvals,
    agents,
    iterations,
    modeUsage,
    globalPassRate,
    originStats,
    meanConfidence,
    generatedAt: new Date().toISOString()
  };
}

module.exports = {
  parseWorkspaceIterations,
  parseBenchmarkFile,
  parseEvalsJson,
  extractAgentFromPrompt,
  resolveAgentName,
  detectAgentName,
  detectAgentTier,
  computeGrade,
  buildAgentStats,
  computeModeUsage,
  buildDashboardData,
  // Internal helpers exported for testing
  extractWithSkillPassRate,
  computeGlobalPassRate,
  countTotalEvals,
  computeOriginStats,
  computeMeanConfidence
};
