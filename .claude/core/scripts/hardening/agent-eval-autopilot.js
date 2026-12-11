#!/usr/bin/env node
'use strict';
/**
 * @owner mais_back_one
 * @module agent-eval-autopilot
 * @domain hardening
 *
 * MAIS+ Agent Evaluation Orchestrator.
 * Runs 4 evaluation iterations: static analysis (frontmatter, skills, prompt size),
 * consistency (read-only claims, phantom mechanisms), content quality (description,
 * references that exist) and scoring with regression detection.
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

// FRAMEWORK_ROOT lets tests evaluate a fixture tree instead of this repository.
const rootOverride = process.env.FRAMEWORK_ROOT;
const PROJECT_ROOT = rootOverride ? path.resolve(rootOverride) : getProjectRoot();
const AGENTS_DIR = path.join(PROJECT_ROOT, '.claude', 'agents');
const REPORTS_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'reports', 'agent-eval');

// ============================================================
// LOAD PHASE
// ============================================================

function loadMetadata() {
  const agentsPath = path.join(PROJECT_ROOT, '.claude', 'core', 'index', 'agents.json');
  const skillsPath = path.join(PROJECT_ROOT, '.claude', 'core', 'index', 'skills.json');

  const agentsIdx = readJson(agentsPath, { agents: [] });
  const skillsIndex = readJson(skillsPath, { skills: [] });
  // Tier and domain of each agent come from the generated index (agent-indexer.js).
  const metadata = {};
  const indexed = Array.isArray(agentsIdx.agents) ? agentsIdx.agents : [];
  for (const entry of indexed) {
    if (entry.name) metadata[entry.name] = { tier: entry.tier || null, domain: entry.domain || null };
  }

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
      agents.push({ name: agentName, file, filePath, content, frontmatter, normalizedFm, body });
    } catch (err) {
      console.warn('[WARN] Failed to load agent ' + file + ': ' + err.message);
    }
  }

  return agents;
}

function listCommandNames() {
  const commandsDir = path.join(PROJECT_ROOT, '.claude', 'commands');
  if (!fs.existsSync(commandsDir)) return [];
  const files = fs.readdirSync(commandsDir).filter(file => file.endsWith('.md'));
  return files.map(file => file.replace(/\.md$/, ''));
}

/**
 * Every mais_* name a prompt may legitimately cite: agents, skills, commands and MCP tools.
 */
function buildKnownNames(agents, skillsIndex) {
  const known = new Set(lib.MAIS_MCP_TOOLS);
  for (const agent of agents) known.add(agent.name);
  for (const command of listCommandNames()) known.add(command);
  const skills = (skillsIndex && Array.isArray(skillsIndex.skills)) ? skillsIndex.skills : [];
  for (const skill of skills) {
    if (skill.id) known.add(skill.id);
    if (skill.name) known.add(skill.name);
  }
  return known;
}

function pathExistsInProject(relativePath) {
  return fs.existsSync(path.join(PROJECT_ROOT, relativePath));
}

function resolveTier(name, metadata, tierMap) {
  if (lib.isSkillScopedAgent(name)) return 'skill-scoped';
  return tierMap[name] || (metadata[name] && metadata[name].tier) || 'specialist';
}

// ============================================================
// ITERATION 1: STATIC ANALYSIS (frontmatter, skills, prompt size)
// ============================================================

function runIteration1(agents, metadata, agentsIdx, skillsIndex) {
  const results = [];
  const tierMap = agentsIdx._tierMap || {};

  for (const agent of agents) {
    try {
      const { name, normalizedFm, body } = agent;
      const tier = resolveTier(name, metadata, tierMap);
      const fm = lib.validateFrontmatter(normalizedFm, name);
      const skills = lib.validateSkills(normalizedFm ? normalizedFm.skills : [], skillsIndex);
      const budget = lib.validateBodyBudget(body);

      results.push({ name, tier, fm, skills, budget });
    } catch (err) {
      console.warn('[WARN] Iteration 1 error for ' + agent.name + ': ' + err.message);
      results.push({ name: agent.name, tier: 'unknown', error: err.message });
    }
  }

  return results;
}

// ============================================================
// ITERATION 2: CONSISTENCY (read-only claims, phantom mechanisms)
// ============================================================

function runIteration2(agents, metadata, tierMap) {
  const results = [];

  for (const agent of agents) {
    try {
      const { name, normalizedFm, body } = agent;
      const tier = resolveTier(name, metadata, tierMap);
      const readOnly = lib.checkReadOnlyConsistency(normalizedFm);
      const phantoms = lib.checkPhantomMechanisms(body);

      results.push({ name, tier, readOnly, phantoms });
    } catch (err) {
      console.warn('[WARN] Iteration 2 error for ' + agent.name + ': ' + err.message);
      results.push({ name: agent.name, tier: 'unknown', error: err.message });
    }
  }

  return results;
}

// ============================================================
// ITERATION 3: CONTENT QUALITY (description, references that exist)
// ============================================================

function runIteration3(agents, metadata, tierMap, knownNames) {
  const results = [];

  for (const agent of agents) {
    try {
      const { name, normalizedFm, body } = agent;
      const tier = resolveTier(name, metadata, tierMap);
      const description = lib.scoreDescriptionQuality(normalizedFm ? normalizedFm.description : '');
      const paths = lib.checkPathReferences(body, pathExistsInProject);
      const names = lib.checkAgentReferences(body, name, knownNames);

      results.push({ name, tier, description, paths, names });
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

function buildAgentScore(agentName, iter1, iter2, iter3, metadata, tierMap) {
  const staticResult = findAgentResult(iter1, agentName);
  const consistencyResult = findAgentResult(iter2, agentName);
  const qualityResult = findAgentResult(iter3, agentName);
  const scores = lib.computeDimensionScores(staticResult, consistencyResult, qualityResult);
  const grade = lib.computeGrade(scores.total);
  const classification = lib.classifyAgent(scores.total);
  const tier = resolveTier(agentName, metadata, tierMap);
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
  const byTier = lib.aggregateByTier(scoresList);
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
  const iter3 = runIteration3(context.agents, context.metadata, context.tierMap, context.knownNames);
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
  const knownNames = buildKnownNames(loadAgents(), skillsIndex);
  const context = { agents, metadata, agentsIdx, skillsIndex, tierMap, knownNames, generated, onlyIteration, updateBaseline };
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
