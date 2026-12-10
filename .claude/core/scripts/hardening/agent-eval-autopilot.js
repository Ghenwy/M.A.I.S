#!/usr/bin/env node
'use strict';
/**
 * @owner mais_back_one
 * @module agent-eval-autopilot
 * @domain hardening
 *
 * MAIS+ Agent Evaluation Orchestrator.
 * Runs 4 evaluation iterations: static analysis, contract compliance,
 * content quality, and benchmark/regression detection.
 * ASCII 7-bit output only. No external npm dependencies.
 */

const path = require('path');
const fs = require('fs');
const { getProjectRoot } = require('../shared/project-root');
const { parseFrontmatter } = require('../shared/frontmatter-parser');
const { readJson, ensureDir } = require('../shared/file-utils');
const { writeVersionedJsonFile } = require('../shared/versioned-persistence');
const { nowIso, parseCommonArgs } = require('./hardening-utils');
const lib = require('./agent-eval-lib');
const logger = require('../../utils/logger');

// ============================================================
// CONSTANTS
// ============================================================

const PROJECT_ROOT = getProjectRoot();
const AGENTS_DIR = path.join(PROJECT_ROOT, '.claude', 'agents');
const REPORTS_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'reports', 'agent-eval');

// ============================================================
// LOAD PHASE
// ============================================================

function loadMetadata() {
  const metaPath = path.join(PROJECT_ROOT, '.claude', 'core', 'index', 'agents-metadata.json');
  const agentsPath = path.join(PROJECT_ROOT, '.claude', 'core', 'index', 'agents.json');
  const skillsPath = path.join(PROJECT_ROOT, '.claude', 'core', 'index', 'skills.json');

  const metadata = readJson(metaPath, {});
  const agentsIdx = readJson(agentsPath, { agents: [] });
  const skillsIndex = readJson(skillsPath, { skills: [] });

  return { metadata, agentsIdx, skillsIndex };
}

function buildAgentTierMap(agentsIdx) {
  const map = {};
  const agentsList = (agentsIdx && Array.isArray(agentsIdx.agents)) ? agentsIdx.agents : [];
  for (const a of agentsList) {
    if (a.name && a.tier) map[a.name] = a.tier;
  }
  return map;
}

function loadAgents() {
  const agents = [];
  if (!fs.existsSync(AGENTS_DIR)) {
    console.warn('[WARN] Agents directory not found: ' + AGENTS_DIR);
    return agents;
  }

  const files = fs.readdirSync(AGENTS_DIR);
  for (const file of files) {
    if (!file.startsWith('mais_') || !file.endsWith('.md') || file.includes('.backup')) continue;

    const filePath = path.join(AGENTS_DIR, file);
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const { frontmatter, body } = parseFrontmatter(content);
      const normalizedFm = lib.normalizeFrontmatter(frontmatter);
      const agentName = file.replace(/\.md$/, '');
      // Skill-scoped agents are outside the tier hierarchy this evaluation scores.
      if (lib.isSkillScopedAgent(agentName)) continue;

      agents.push({ name: agentName, file, filePath, content, frontmatter, normalizedFm, body });
    } catch (err) {
      console.warn('[WARN] Failed to load agent ' + file + ': ' + err.message);
    }
  }

  return agents;
}

// ============================================================
// ITERATION 1: STATIC ANALYSIS
// ============================================================

function runIteration1(agents, metadata, agentsIdx, skillsIndex) {
  const results = [];

  for (const agent of agents) {
    try {
      const { name, normalizedFm, body } = agent;
      const { agentTierMap } = agentsIdx._tierMap || {};
      const tier = (agentsIdx._tierMap && agentsIdx._tierMap[name]) ||
        (metadata[name] && metadata[name].tier) || 'emerald';

      const fm = lib.validateFrontmatter(normalizedFm, tier, name);
      const sections = lib.validateSections(body, tier, name);
      const loc = lib.validateTokenBudget(agent.content, tier);
      const hierarchy = lib.validateHierarchy(name, metadata);
      const skills = lib.validateSkills(normalizedFm ? (normalizedFm.skills || []) : [], skillsIndex);
      const crossSource = lib.validateCrossSourceConsistency(name, metadata, agentsIdx);
      const version = lib.validateVersionSection(body, tier, name, metadata);
      const spanishRegression = lib.checkSpanishSectionRegression(body);

      results.push({ name, tier, fm, sections, loc, hierarchy, skills, crossSource, version, spanishRegression });
    } catch (err) {
      console.warn('[WARN] Iteration 1 error for ' + agent.name + ': ' + err.message);
      results.push({ name: agent.name, tier: 'unknown', error: err.message });
    }
  }

  return results;
}

// ============================================================
// ITERATION 2: CONTRACT COMPLIANCE
// ============================================================

function runIteration2(agents, metadata, tierMap) {
  const results = [];

  for (const agent of agents) {
    try {
      const { name, normalizedFm, body } = agent;
      const tier = tierMap[name] || (metadata[name] && metadata[name].tier) || 'emerald';
      const domain = (metadata[name] && metadata[name].domain) || 'back';

      const preflight = lib.checkPreflightProtocol(body, tier);
      const outputFormat = lib.checkOutputFormatContract(body, tier);
      const memoryProtocol = lib.checkMemorySaveProtocol(body, tier);
      const errorClass = lib.checkErrorClassification(body, tier);
      const diamondGates = lib.checkDiamondGates(body, tier);
      const heartbeat = lib.checkHeartbeatFormat(body, name);
      const lintGate = lib.checkLintGatePresence(body, tier);
      const peerReview = lib.checkPeerReviewRole(body, name);
      const escalation = lib.checkEscalationTarget(body, name, metadata);
      const hardRules = lib.checkHardRulesDomain(body, domain);

      results.push({
        name, tier,
        preflight, outputFormat, memoryProtocol, errorClass,
        diamondGates, heartbeat, lintGate, peerReview, escalation, hardRules
      });
    } catch (err) {
      console.warn('[WARN] Iteration 2 error for ' + agent.name + ': ' + err.message);
      results.push({ name: agent.name, tier: 'unknown', error: err.message });
    }
  }

  return results;
}

// ============================================================
// ITERATION 3: CONTENT QUALITY
// ============================================================

function runIteration3(agents, metadata, tierMap) {
  const results = [];

  for (const agent of agents) {
    try {
      const { name, normalizedFm, body } = agent;
      const tier = tierMap[name] || (metadata[name] && metadata[name].tier) || 'emerald';
      const metaDomain = metadata[name] && metadata[name].domain;
      const domain = tier === 'challenger' ? 'cross-domain' : (metaDomain || 'back');

      const description = lib.scoreDescriptionQuality(normalizedFm ? (normalizedFm.description || '') : '');
      const specialization = lib.scoreSpecializationDepth(body, domain);
      const crossrefs = lib.checkCrossReferences(body, AGENTS_DIR);
      const antipatterns = lib.scoreAntiPatternCoverage(body, metaDomain || 'back');
      const codenameCheck = lib.validateCodenameConsistency(body, metadata, name);

      results.push({ name, tier, description, specialization, crossrefs, antipatterns, codenameCheck });
    } catch (err) {
      console.warn('[WARN] Iteration 3 error for ' + agent.name + ': ' + err.message);
      results.push({ name: agent.name, tier: 'unknown', error: err.message });
    }
  }

  return results;
}

// ============================================================
// ITERATION 4: BENCHMARK + REGRESSION
// ============================================================

function findAgentResult(results, name) {
  return results.find(result => result.name === name) || {};
}

function buildStaticScoreInput(result) {
  return {
    fm: result.fm || {},
    sections: result.sections || {},
    loc: result.loc || {},
    hierarchy: result.hierarchy || {},
    skills: result.skills || {},
    version: result.version || {}
  };
}

function buildContractScoreInput(result) {
  return {
    preflight: result.preflight || {},
    outputFormat: result.outputFormat || {},
    memoryProtocol: result.memoryProtocol || {},
    diamondGates: result.diamondGates || {},
    hardRules: result.hardRules || {},
    heartbeat: result.heartbeat || {},
    escalation: result.escalation || {}
  };
}

function buildQualityScoreInput(result) {
  return {
    description: result.description || {},
    specialization: result.specialization || {},
    crossrefs: result.crossrefs || {},
    antipatterns: result.antipatterns || {}
  };
}

function buildAgentScore(agentName, iter1, iter2, iter3, metadata, tierMap) {
  const staticResult = buildStaticScoreInput(findAgentResult(iter1, agentName));
  const contractResult = buildContractScoreInput(findAgentResult(iter2, agentName));
  const qualityResult = buildQualityScoreInput(findAgentResult(iter3, agentName));
  const scores = lib.computeDimensionScores(staticResult, contractResult, qualityResult);
  const grade = lib.computeGrade(scores.total);
  const classification = lib.classifyAgent(scores.total);
  const tier = tierMap[agentName] || (metadata[agentName] && metadata[agentName].tier) || 'unknown';
  return { agent: agentName, tier, ...scores, grade, classification };
}

function buildScoreList(agents, iter1, iter2, iter3, metadata, tierMap) {
  const scoresList = [];
  for (const agent of agents) {
    try {
      scoresList.push(buildAgentScore(agent.name, iter1, iter2, iter3, metadata, tierMap));
    } catch (err) {
      console.warn('[WARN] Iteration 4 error for ' + agent.name + ': ' + err.message);
    }
  }
  return scoresList;
}

function loadBaselineScores() {
  const baselinePath = path.join(REPORTS_DIR, 'eval-baseline.json');
  const baseline = readJson(baselinePath, null);
  return {
    baselinePath,
    baseline,
    baselineScores: baseline ? (baseline.scores || []) : null
  };
}

function writeBaselineIfNeeded(baselinePath, baseline, updateBaseline, scoresList) {
  if (!baseline || updateBaseline) {
    try {
      writeVersionedJsonFile(baselinePath, {
        generated: nowIso(),
        scores: scoresList.map(s => ({ agent: s.agent, total: s.total }))
      }, {
        schema: 'eval-baseline.v1',
        producer: 'agent-eval-autopilot'
      });
    } catch (err) {
      console.warn('[WARN] Could not write baseline: ' + err.message);
    }
  }
}

function runIteration4(agents, iter1, iter2, iter3, metadata, tierMap, updateBaseline) {
  const scoresList = buildScoreList(agents, iter1, iter2, iter3, metadata, tierMap);
  const { baselinePath, baseline, baselineScores } = loadBaselineScores();
  const regression = lib.detectRegression(scoresList, baselineScores);
  const byTier = lib.aggregateByTier(scoresList, metadata);
  const byDomain = lib.aggregateByDomain(scoresList, metadata);
  writeBaselineIfNeeded(baselinePath, baseline, updateBaseline, scoresList);

  return { scores: scoresList, regression, byTier, byDomain };
}

// ============================================================
// REPORT GENERATION
// ============================================================

function generateMarkdownReport(iter4, agents, generated) {
  const { scores, regression, byTier, byDomain } = iter4;
  const globalAvg = scores.length > 0
    ? Math.round(scores.reduce((s, a) => s + a.total, 0) / scores.length)
    : 0;

  const sorted = [...scores].sort((a, b) => b.total - a.total);
  const top5 = sorted.slice(0, 5);
  const bottom5 = sorted.slice(-5).reverse();

  let md = '# MAIS+ Agent Evaluation Report\n\n';
  md += `- Generated: ${generated}\n`;
  md += `- Agents evaluated: ${agents.length}\n`;
  md += `- Global average: ${globalAvg}\n\n`;

  md += '## Tier Summary\n\n';
  md += '| Tier | Count | Avg Score |\n';
  md += '|------|-------|-----------|\n';
  for (const [tier, data] of Object.entries(byTier)) {
    md += `| ${tier} | ${data.count} | ${data.avg} |\n`;
  }
  md += '\n';

  md += '## Top 5 Agents\n\n';
  md += '| Agent | Score | Grade | Classification |\n';
  md += '|-------|-------|-------|----------------|\n';
  for (const a of top5) {
    md += `| ${a.agent} | ${a.total} | ${a.grade || '?'} | ${a.classification || '?'} |\n`;
  }
  md += '\n';

  md += '## Bottom 5 Agents\n\n';
  md += '| Agent | Score | Grade | Classification |\n';
  md += '|-------|-------|-------|----------------|\n';
  for (const a of bottom5) {
    md += `| ${a.agent} | ${a.total} | ${a.grade || '?'} | ${a.classification || '?'} |\n`;
  }
  md += '\n';

  md += '## Domain Summary\n\n';
  md += '| Domain | Count | Avg Score |\n';
  md += '|--------|-------|-----------|\n';
  for (const [domain, data] of Object.entries(byDomain)) {
    md += `| ${domain} | ${data.count} | ${data.avg} |\n`;
  }
  md += '\n';

  md += '## Regressions\n\n';
  if (regression.regressions.length === 0) {
    md += 'No regressions detected.\n\n';
  } else {
    md += '| Agent | Current | Baseline | Delta |\n';
    md += '|-------|---------|----------|-------|\n';
    for (const r of regression.regressions) {
      md += `| ${r.agent} | ${r.current} | ${r.baseline} | ${r.delta} |\n`;
    }
    md += '\n';
  }

  md += '## Issues Summary\n\n';
  const criticalCount = scores.filter(s => s.total < 70).length;
  const warningCount = scores.filter(s => s.total >= 70 && s.total < 75).length;
  md += `- Critical (CR grade): ${criticalCount}\n`;
  md += `- Warning (D grade): ${warningCount}\n`;
  md += `- Regressions: ${regression.regressions.length}\n`;
  md += `- Improvements: ${regression.improvements.length}\n`;

  return md;
}

// ============================================================
// MAIN
// ============================================================

function printHelp() {
  console.log([
    'Usage: node agent-eval-autopilot.js [OPTIONS]',
    '',
    'Options:',
    '  --agent NAME       Filter evaluation to a single agent (H-001)',
    '  --iteration N      Run only iteration N (1-4)',
    '  --strict           Exit code 1 if any CRITICAL issues found',
    '  --output json|text Output format (default: json)',
    '  --update-baseline  Update baseline after run',
    '  --help             Show this help'
  ].join('\n'));
}

function parseAutopilotOptions(argv) {
  const args = parseCommonArgs(argv);
  const iterIdx = argv.findIndex(a => a === '--iteration');
  const onlyIteration = iterIdx >= 0 ? parseInt(argv[iterIdx + 1], 10) : null;
  const agentIdx = argv.findIndex(a => a === '--agent');
  return {
    args,
    onlyIteration,
    updateBaseline: argv.includes('--update-baseline'),
    agentFilter: agentIdx >= 0 ? argv[agentIdx + 1] : null
  };
}

function filterAgents(agents, agentFilter) {
  if (!agentFilter) {
    return agents;
  }
  const filtered = agents.filter(agent => agent.name === agentFilter);
  if (filtered.length === 0) {
    console.warn('[WARN] Agent not found for filter: ' + agentFilter);
  }
  return filtered;
}

function warnIfNoAgents(agents) {
  if (agents.length === 0) {
    console.warn('[WARN] No agents found in ' + AGENTS_DIR);
  }
}

function attachTierMap(agentsIdx, tierMap) {
  agentsIdx._tierMap = tierMap;
}

function writeEvalReport(fileName, payload, schema) {
  try {
    writeVersionedJsonFile(path.join(REPORTS_DIR, fileName), payload, {
      schema,
      producer: 'agent-eval-autopilot'
    });
  } catch (err) {
    console.warn('[WARN] Could not write ' + fileName + ': ' + err.message);
  }
}

function loadStoredIterationResults() {
  return {
    iter1: (readJson(path.join(REPORTS_DIR, 'eval-static.json'), { agents: [] }).agents || []),
    iter2: (readJson(path.join(REPORTS_DIR, 'eval-contracts.json'), { agents: [] }).agents || []),
    iter3: (readJson(path.join(REPORTS_DIR, 'eval-quality.json'), { agents: [] }).agents || [])
  };
}

function buildEmptyIteration4() {
  return { scores: [], regression: { regressions: [], improvements: [], stable: [] }, byTier: {}, byDomain: {} };
}

function runSelectedIteration1(context) {
  if (context.onlyIteration && context.onlyIteration !== 1) {
    return [];
  }
  const iter1 = runIteration1(context.agents, context.metadata, context.agentsIdx, context.skillsIndex);
  writeEvalReport('eval-static.json', { generated: context.generated, iteration: 1, agents: iter1 }, 'eval-static.v1');
  return iter1;
}

function runSelectedIteration2(context) {
  if (context.onlyIteration && context.onlyIteration !== 2) {
    return [];
  }
  const iter2 = runIteration2(context.agents, context.metadata, context.tierMap);
  writeEvalReport('eval-contracts.json', { generated: context.generated, iteration: 2, agents: iter2 }, 'eval-contracts.v1');
  return iter2;
}

function runSelectedIteration3(context) {
  if (context.onlyIteration && context.onlyIteration !== 3) {
    return [];
  }
  const iter3 = runIteration3(context.agents, context.metadata, context.tierMap);
  writeEvalReport('eval-quality.json', { generated: context.generated, iteration: 3, agents: iter3 }, 'eval-quality.v1');
  return iter3;
}

function writeMarkdownReport(iter4, agents, generated) {
  try {
    fs.writeFileSync(path.join(REPORTS_DIR, 'eval-report.md'), generateMarkdownReport(iter4, agents, generated), 'utf8');
  } catch (err) {
    console.warn('[WARN] Could not write eval-report.md: ' + err.message);
  }
}

function countCriticalIssues(iter4) {
  return iter4.scores.filter(score => score.total < 70).length + iter4.regression.regressions.length;
}

function runSelectedIteration4(context, iter1, iter2, iter3) {
  if (context.onlyIteration && context.onlyIteration !== 4) {
    return { iter4: buildEmptyIteration4(), criticalCount: 0 };
  }
  let nextIter1 = iter1;
  let nextIter2 = iter2;
  let nextIter3 = iter3;
  if (context.onlyIteration === 4) {
    const stored = loadStoredIterationResults();
    nextIter1 = stored.iter1;
    nextIter2 = stored.iter2;
    nextIter3 = stored.iter3;
  }
  const iter4 = runIteration4(
    context.agents,
    nextIter1,
    nextIter2,
    nextIter3,
    context.metadata,
    context.tierMap,
    context.updateBaseline
  );
  writeEvalReport('eval-benchmark.json', {
    generated: context.generated,
    iteration: 4,
    agents: iter4.scores,
    regression: iter4.regression,
    byTier: iter4.byTier,
    byDomain: iter4.byDomain
  }, 'eval-benchmark.v1');
  writeMarkdownReport(iter4, context.agents, context.generated);
  return { iter4, criticalCount: countCriticalIssues(iter4) };
}

function computeGlobalAverage(iter4) {
  if (iter4.scores.length === 0) {
    return 0;
  }
  return Math.round(iter4.scores.reduce((sum, score) => sum + score.total, 0) / iter4.scores.length);
}

function writeSummaryOutput(args, generated, onlyIteration, agents, iter4, criticalCount) {
  if (args.output === 'text') {
    const mdPath = path.join(REPORTS_DIR, 'eval-report.md');
    if (fs.existsSync(mdPath)) {
      process.stdout.write(fs.readFileSync(mdPath, 'utf8'));
    } else {
      logger.info('[INFO] No markdown report available. Run full evaluation first.');
    }
    return;
  }
  console.log(JSON.stringify({
    generated,
    iterations: onlyIteration || 4,
    agents: agents.length,
    globalAvg: computeGlobalAverage(iter4),
    criticalIssues: criticalCount,
    reportsDir: REPORTS_DIR
  }, null, 2));
}

function main() {
  const argv = process.argv.slice(2);
  const { args, onlyIteration, updateBaseline, agentFilter } = parseAutopilotOptions(argv);

  if (args.help) {
    printHelp();
    process.exit(0);
  }

  ensureDir(REPORTS_DIR);
  let agents = filterAgents(loadAgents(), agentFilter);
  warnIfNoAgents(agents);

  const { metadata, agentsIdx, skillsIndex } = loadMetadata();
  const tierMap = buildAgentTierMap(agentsIdx);
  attachTierMap(agentsIdx, tierMap);

  const generated = nowIso();
  const context = { agents, metadata, agentsIdx, skillsIndex, tierMap, generated, onlyIteration, updateBaseline };
  const iter1 = runSelectedIteration1(context);
  const iter2 = runSelectedIteration2(context);
  const iter3 = runSelectedIteration3(context);
  const { iter4, criticalCount } = runSelectedIteration4(context, iter1, iter2, iter3);
  writeSummaryOutput(args, generated, onlyIteration, agents, iter4, criticalCount);

  if (args.strict && criticalCount > 0) {
    process.exit(1);
  }
}

main();
