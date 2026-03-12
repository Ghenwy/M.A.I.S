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
const { readJson, writeJson, ensureDir } = require('../shared/file-utils');
const { writeVersionedJsonFile } = require('../shared/versioned-persistence');
const { writeReport, nowIso, parseCommonArgs } = require('./hardening-utils');
const lib = require('./agent-eval-lib');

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

function runIteration4(agents, iter1, iter2, iter3, metadata, tierMap, updateBaseline) {
  const scoresList = [];

  for (const agent of agents) {
    try {
      const name = agent.name;
      const s1 = iter1.find(r => r.name === name) || {};
      const s2 = iter2.find(r => r.name === name) || {};
      const s3 = iter3.find(r => r.name === name) || {};

      const staticResult = {
        fm: s1.fm || {},
        sections: s1.sections || {},
        loc: s1.loc || {},
        hierarchy: s1.hierarchy || {},
        skills: s1.skills || {},
        version: s1.version || {}
      };

      const contractResult = {
        preflight: s2.preflight || {},
        outputFormat: s2.outputFormat || {},
        memoryProtocol: s2.memoryProtocol || {},
        diamondGates: s2.diamondGates || {},
        hardRules: s2.hardRules || {},
        heartbeat: s2.heartbeat || {},
        escalation: s2.escalation || {}
      };

      const qualityResult = {
        description: s3.description || {},
        specialization: s3.specialization || {},
        crossrefs: s3.crossrefs || {},
        antipatterns: s3.antipatterns || {}
      };

      const scores = lib.computeDimensionScores(staticResult, contractResult, qualityResult);
      const grade = lib.computeGrade(scores.total);
      const classification = lib.classifyAgent(scores.total);
      const tier = tierMap[name] || (metadata[name] && metadata[name].tier) || 'unknown';

      scoresList.push({ agent: name, tier, ...scores, grade, classification });
    } catch (err) {
      console.warn('[WARN] Iteration 4 error for ' + agent.name + ': ' + err.message);
    }
  }

  // Load baseline
  const baselinePath = path.join(REPORTS_DIR, 'eval-baseline.json');
  const baseline = readJson(baselinePath, null);
  const baselineScores = baseline ? (baseline.scores || []) : null;

  const regression = lib.detectRegression(scoresList, baselineScores);
  const byTier = lib.aggregateByTier(scoresList, metadata);
  const byDomain = lib.aggregateByDomain(scoresList, metadata);

  // Save baseline if missing or --update-baseline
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

function main() {
  const argv = process.argv.slice(2);
  const args = parseCommonArgs(argv);

  if (args.help) {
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
    process.exit(0);
  }

  // Parse --iteration
  const iterIdx = argv.findIndex(a => a === '--iteration');
  const onlyIteration = iterIdx >= 0 ? parseInt(argv[iterIdx + 1], 10) : null;

  // Parse --update-baseline
  const updateBaseline = argv.includes('--update-baseline');

  // Parse --agent (H-001 fix: filter to single agent for targeted re-eval)
  const agentIdx = argv.findIndex(a => a === '--agent');
  const agentFilter = agentIdx >= 0 ? argv[agentIdx + 1] : null;

  ensureDir(REPORTS_DIR);

  // Load phase
  let agents = loadAgents();
  if (agentFilter) {
    agents = agents.filter(a => a.name === agentFilter);
    if (agents.length === 0) {
      console.warn('[WARN] Agent not found for filter: ' + agentFilter);
    }
  }
  if (agents.length === 0) {
    console.warn('[WARN] No agents found in ' + AGENTS_DIR);
  }

  const { metadata, agentsIdx, skillsIndex } = loadMetadata();
  const tierMap = buildAgentTierMap(agentsIdx);

  // Attach tierMap to agentsIdx for iteration 1 access
  agentsIdx._tierMap = tierMap;

  const generated = nowIso();
  let criticalCount = 0;

  // Iteration 1
  let iter1 = [];
  if (!onlyIteration || onlyIteration === 1) {
    iter1 = runIteration1(agents, metadata, agentsIdx, skillsIndex);
    const report1 = { generated, iteration: 1, agents: iter1 };
    try {
      writeVersionedJsonFile(path.join(REPORTS_DIR, 'eval-static.json'), report1, {
        schema: 'eval-static.v1',
        producer: 'agent-eval-autopilot'
      });
    } catch (err) {
      console.warn('[WARN] Could not write eval-static.json: ' + err.message);
    }
  }

  // Iteration 2
  let iter2 = [];
  if (!onlyIteration || onlyIteration === 2) {
    iter2 = runIteration2(agents, metadata, tierMap);
    const report2 = { generated, iteration: 2, agents: iter2 };
    try {
      writeVersionedJsonFile(path.join(REPORTS_DIR, 'eval-contracts.json'), report2, {
        schema: 'eval-contracts.v1',
        producer: 'agent-eval-autopilot'
      });
    } catch (err) {
      console.warn('[WARN] Could not write eval-contracts.json: ' + err.message);
    }
  }

  // Iteration 3
  let iter3 = [];
  if (!onlyIteration || onlyIteration === 3) {
    iter3 = runIteration3(agents, metadata, tierMap);
    const report3 = { generated, iteration: 3, agents: iter3 };
    try {
      writeVersionedJsonFile(path.join(REPORTS_DIR, 'eval-quality.json'), report3, {
        schema: 'eval-quality.v1',
        producer: 'agent-eval-autopilot'
      });
    } catch (err) {
      console.warn('[WARN] Could not write eval-quality.json: ' + err.message);
    }
  }

  // Iteration 4
  let iter4 = { scores: [], regression: { regressions: [], improvements: [], stable: [] }, byTier: {}, byDomain: {} };
  if (!onlyIteration || onlyIteration === 4) {
    // Load existing iteration results if only running iter 4
    if (onlyIteration === 4) {
      const s1 = readJson(path.join(REPORTS_DIR, 'eval-static.json'), { agents: [] });
      const s2 = readJson(path.join(REPORTS_DIR, 'eval-contracts.json'), { agents: [] });
      const s3 = readJson(path.join(REPORTS_DIR, 'eval-quality.json'), { agents: [] });
      iter1 = s1.agents || [];
      iter2 = s2.agents || [];
      iter3 = s3.agents || [];
    }

    iter4 = runIteration4(agents, iter1, iter2, iter3, metadata, tierMap, updateBaseline);

    const report4 = {
      generated,
      iteration: 4,
      agents: iter4.scores,
      regression: iter4.regression,
      byTier: iter4.byTier,
      byDomain: iter4.byDomain
    };

    try {
      writeVersionedJsonFile(path.join(REPORTS_DIR, 'eval-benchmark.json'), report4, {
        schema: 'eval-benchmark.v1',
        producer: 'agent-eval-autopilot'
      });
    } catch (err) {
      console.warn('[WARN] Could not write eval-benchmark.json: ' + err.message);
    }

    // Generate markdown report
    const mdReport = generateMarkdownReport(iter4, agents, generated);
    try {
      fs.writeFileSync(path.join(REPORTS_DIR, 'eval-report.md'), mdReport, 'utf8');
    } catch (err) {
      console.warn('[WARN] Could not write eval-report.md: ' + err.message);
    }

    // Count critical issues
    criticalCount = iter4.scores.filter(s => s.total < 70).length;
    criticalCount += iter4.regression.regressions.length;
  }

  // Output
  const globalAvg = iter4.scores.length > 0
    ? Math.round(iter4.scores.reduce((s, a) => s + a.total, 0) / iter4.scores.length)
    : 0;

  if (args.output === 'text') {
    const mdPath = path.join(REPORTS_DIR, 'eval-report.md');
    if (fs.existsSync(mdPath)) {
      process.stdout.write(fs.readFileSync(mdPath, 'utf8'));
    } else {
      console.log('[INFO] No markdown report available. Run full evaluation first.');
    }
  } else {
    const summary = {
      generated,
      iterations: onlyIteration || 4,
      agents: agents.length,
      globalAvg,
      criticalIssues: criticalCount,
      reportsDir: REPORTS_DIR
    };
    console.log(JSON.stringify(summary, null, 2));
  }

  if (args.strict && criticalCount > 0) {
    process.exit(1);
  }
}

main();
