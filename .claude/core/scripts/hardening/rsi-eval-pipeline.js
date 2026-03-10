#!/usr/bin/env node
/**
 * RSI Eval Pipeline - CLI Entry + ITER-5/6
 *
 * ITER-5: Behavioral scenario evaluation (pattern matching)
 * ITER-6: RSI loop metrics capture
 *
 * CLI:
 *   --iteration 5 --agent mais_X
 *   --iteration 6 --all-eligible
 *   --full (ITER-1..6)
 *
 * @version 1.0.0
 * @created 2026-03-10
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// --- Project root ---
let searchDir = __dirname;
while (searchDir !== path.parse(searchDir).root && !fs.existsSync(path.join(searchDir, '.claude'))) {
  searchDir = path.dirname(searchDir);
}
const PROJECT_ROOT = searchDir;

const domain = require(path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'hardening', 'rsi-domain'));
const rsiLoop = require(path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'hardening', 'rsi-loop'));

const REPORTS_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'reports', 'agent-eval');
const SCENARIOS_DIR = path.join(PROJECT_ROOT, 'agent-lab', 'scenarios');
const AGENTS_DIR = path.join(PROJECT_ROOT, '.claude', 'agents');

// --- Helpers ---

function readJson(filePath, fallback) {
  try { return JSON.parse(fs.readFileSync(filePath, 'utf8')); }
  catch (e) { return fallback !== undefined ? fallback : null; }
}

function writeJson(filePath, data) {
  var dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function nowIso() { return new Date().toISOString(); }

// --- ITER-5: Behavioral Scenario Evaluation ---

function loadScenarios(agentDomain) {
  var scenarios = [];
  if (!fs.existsSync(SCENARIOS_DIR)) return scenarios;

  var domainDir = path.join(SCENARIOS_DIR, agentDomain);
  if (!fs.existsSync(domainDir)) return scenarios;

  var files = fs.readdirSync(domainDir).filter(function(f) { return f.endsWith('.json'); });
  for (var i = 0; i < files.length; i++) {
    var scenario = readJson(path.join(domainDir, files[i]), null);
    if (scenario) scenarios.push(scenario);
  }
  return scenarios;
}

function evaluateAgentBehavior(agentName, agentBody, scenarios) {
  var results = [];

  for (var i = 0; i < scenarios.length; i++) {
    var scenario = scenarios[i];
    var expectedPatterns = scenario.expected_patterns || [];
    var antiPatterns = scenario.anti_patterns || [];
    var bodyLower = (agentBody || '').toLowerCase();

    var matchedExpected = 0;
    var matchedAnti = 0;

    for (var j = 0; j < expectedPatterns.length; j++) {
      if (bodyLower.indexOf(expectedPatterns[j].toLowerCase()) >= 0) matchedExpected++;
    }
    for (var k = 0; k < antiPatterns.length; k++) {
      if (bodyLower.indexOf(antiPatterns[k].toLowerCase()) >= 0) matchedAnti++;
    }

    var expectedScore = expectedPatterns.length > 0 ? matchedExpected / expectedPatterns.length : 1;
    var antiScore = antiPatterns.length > 0 ? 1 - (matchedAnti / antiPatterns.length) : 1;
    var finalScore = (expectedScore * 0.6 + antiScore * 0.4) * 100;
    var passThreshold = (scenario.scoring && scenario.scoring.pass_threshold) || 0.6;

    results.push({
      scenario_id: scenario.id || 'unknown',
      scenario_name: scenario.name || 'unnamed',
      agent: agentName,
      expected_matched: matchedExpected + '/' + expectedPatterns.length,
      anti_matched: matchedAnti + '/' + antiPatterns.length,
      score: Math.round(finalScore),
      passed: finalScore / 100 >= passThreshold
    });
  }

  return results;
}

function runIter5(options) {
  var targetAgent = options.agent || null;
  var agentFiles = fs.readdirSync(AGENTS_DIR).filter(function(f) {
    return f.startsWith('mais_') && f.endsWith('.md');
  });

  if (targetAgent) {
    agentFiles = agentFiles.filter(function(f) { return f === targetAgent + '.md'; });
  }

  var allResults = [];
  for (var i = 0; i < agentFiles.length; i++) {
    var name = agentFiles[i].replace('.md', '');
    var body = fs.readFileSync(path.join(AGENTS_DIR, agentFiles[i]), 'utf8');

    // Determine domain from agent name
    var agentDomain = 'cross-domain';
    if (name.indexOf('front') >= 0) agentDomain = 'front';
    else if (name.indexOf('back') >= 0) agentDomain = 'back';
    else if (name.indexOf('qa') >= 0) agentDomain = 'qa';
    else if (name.indexOf('sec') >= 0) agentDomain = 'security';

    var scenarios = loadScenarios(agentDomain);
    if (scenarios.length === 0) continue;

    var results = evaluateAgentBehavior(name, body, scenarios);
    allResults = allResults.concat(results);
  }

  var output = {
    generated: nowIso(),
    iteration: 5,
    total_evaluations: allResults.length,
    results: allResults
  };

  writeJson(path.join(REPORTS_DIR, 'eval-behavioral.json'), output);
  return output;
}

// --- ITER-6: RSI Cycle Metrics ---

function runIter6(options) {
  var startTime = Date.now();
  var loopResult = rsiLoop.runRsiLoop({
    agent: options.agent || null,
    allEligible: options.allEligible || !options.agent,
    diagnoseOnly: false
  });
  var duration = Date.now() - startTime;

  var phases = loopResult.phases || {};
  var metrics = {
    generated: nowIso(),
    iteration: 6,
    duration_ms: duration,
    agents_diagnosed: phases.observe ? (phases.observe.total_diagnosed || 0) : 0,
    agents_patched: phases.write ? phases.write.length : 0,
    verifications: phases.verify || [],
    improved: (phases.verify || []).filter(function(v) { return v.status === 'IMPROVED'; }).length,
    regressed: (phases.verify || []).filter(function(v) { return v.status === 'REVERT'; }).length,
    stable: (phases.verify || []).filter(function(v) { return v.status === 'STABLE'; }).length
  };

  writeJson(path.join(REPORTS_DIR, 'eval-rsi-cycle.json'), metrics);
  return metrics;
}

// --- Full Pipeline ---

function runFull(options) {
  // ITER-1..4 via autopilot
  var autopilotPath = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'hardening', 'agent-eval-autopilot.js');
  var iter14 = null;
  try {
    var output = execSync('node "' + autopilotPath + '" --output json', {
      encoding: 'utf8', timeout: 120000, cwd: PROJECT_ROOT
    });
    iter14 = JSON.parse(output);
  } catch (e) {
    iter14 = { error: e.message };
  }

  // ITER-5
  var iter5 = runIter5(options);

  // ITER-6
  var iter6 = runIter6(options);

  return {
    generated: nowIso(),
    iterations: {
      '1-4': { status: iter14 && !iter14.error ? 'OK' : 'ERROR', agents: iter14 ? iter14.agents : 0 },
      '5': { status: 'OK', evaluations: iter5.total_evaluations },
      '6': { status: 'OK', metrics: iter6 }
    }
  };
}

// --- CLI ---

if (require.main === module) {
  var args = process.argv.slice(2);
  var iterIdx = args.indexOf('--iteration');
  var iteration = iterIdx >= 0 ? parseInt(args[iterIdx + 1], 10) : null;
  var agentIdx = args.indexOf('--agent');
  var agent = agentIdx >= 0 ? args[agentIdx + 1] : null;
  var allEligible = args.indexOf('--all-eligible') >= 0;
  var full = args.indexOf('--full') >= 0;

  var result;
  if (full) {
    result = runFull({ agent: agent, allEligible: allEligible });
  } else if (iteration === 5) {
    result = runIter5({ agent: agent });
  } else if (iteration === 6) {
    result = runIter6({ agent: agent, allEligible: allEligible });
  } else {
    console.error('Usage: --iteration 5|6 [--agent X] or --full');
    process.exit(1);
  }

  console.log(JSON.stringify(result, null, 2));
}

module.exports = { runIter5, runIter6, runFull, evaluateAgentBehavior, loadScenarios };
