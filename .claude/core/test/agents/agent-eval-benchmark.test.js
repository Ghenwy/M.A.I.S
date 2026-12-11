#!/usr/bin/env node
/**
 * MAIS+ Agent Eval - Iteration 4: Scoring + Regression
 *
 * Scores (sc/cq/td/total), grades, classification, aggregation and regression
 * detection of agent-eval-lib.js, plus the report contract of the autopilot CLI
 * that agent-lab and framework-health read. Fixtures only for the scoring.
 *
 * Globals: pass / fail (injected by test-helpers.js)
 *
 * @suite agent-eval-benchmark
 */

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const HARDENING_DIR = path.join(__dirname, '..', '..', 'scripts', 'hardening');
const lib = require(path.join(HARDENING_DIR, 'agent-eval-lib'));
const AUTOPILOT_PATH = path.join(HARDENING_DIR, 'agent-eval-autopilot.js');

let failCount = 0;
function check(condition, message, detail) {
  if (condition) {
    pass(message);
    return;
  }
  failCount++;
  fail(detail ? `${message} -- ${detail}` : message);
}

function perfectInputs() {
  return {
    staticResult: { fm: { valid: true, errors: [] }, skills: { valid: true, invalid: [] }, budget: { valid: true, blocked: false } },
    consistencyResult: { readOnly: { consistent: true }, phantoms: { clean: true, found: [] } },
    qualityResult: {
      description: { score: 100 },
      paths: { total: 2, valid: 2, broken: [] },
      names: { total: 0, valid: 0, broken: [] }
    }
  };
}

function scoreOf(inputs) {
  return lib.computeDimensionScores(inputs.staticResult, inputs.consistencyResult, inputs.qualityResult);
}

// --- Score computation ---
const perfect = scoreOf(perfectInputs());
check(perfect.sc === 100 && perfect.cq === 100 && perfect.td === 100 && perfect.total === 100, 'a clean agent scores 100 in every dimension', JSON.stringify(perfect));
check(Object.keys(perfect).sort().join(',') === 'cq,sc,td,total', 'scores expose exactly sc, cq, td and total');

const empty = lib.computeDimensionScores({}, {}, {});
check(empty.total === 0, 'missing results score 0, not a default pass', JSON.stringify(empty));

const overCeiling = perfectInputs();
overCeiling.staticResult.budget = { valid: false, blocked: true };
check(scoreOf(overCeiling).total < 70, 'a body over the hard ceiling is critical whatever the rest scores', JSON.stringify(scoreOf(overCeiling)));

const falseReadOnly = perfectInputs();
falseReadOnly.consistencyResult.readOnly = { consistent: false };
check(scoreOf(falseReadOnly).total < 70, 'a read-only claim with write tools is critical', JSON.stringify(scoreOf(falseReadOnly)));

const overSoftCeiling = perfectInputs();
overSoftCeiling.staticResult.budget = { valid: false, blocked: false };
check(scoreOf(overSoftCeiling).total >= 70, 'a body over the soft ceiling only loses points');

const badFrontmatter = perfectInputs();
badFrontmatter.staticResult.fm = { valid: false, errors: ['a', 'b'] };
check(scoreOf(badFrontmatter).sc === 70, 'two frontmatter errors cost 30 points of sc');

const liar = perfectInputs();
liar.consistencyResult.readOnly = { consistent: false };
check(scoreOf(liar).sc === 75, 'a read-only claim not backed by tools costs 25 points of sc');

const fat = perfectInputs();
fat.staticResult.budget = { valid: false, blocked: false };
check(scoreOf(fat).cq === 75, 'a prompt over the ceiling costs 25 points of cq');
fat.staticResult.budget = { valid: false, blocked: true };
check(scoreOf(fat).cq === 50, 'a prompt over the hard ceiling costs 50 points of cq');

const phantom = perfectInputs();
phantom.consistencyResult.phantoms = { clean: false, found: ['heartbeat', 'coordinate'] };
check(scoreOf(phantom).td === 60, 'two phantom mechanisms cost 40 points of td');

const brokenRefs = perfectInputs();
brokenRefs.qualityResult.paths = { total: 2, valid: 1, broken: ['x'] };
brokenRefs.qualityResult.names = { total: 3, valid: 0, broken: ['a', 'b', 'c'] };
check(scoreOf(brokenRefs).td === 55, 'broken paths and names lower td in proportion', JSON.stringify(scoreOf(brokenRefs)));

const weights = lib.SCORING_WEIGHTS;
const weightSum = weights.sc + weights.cq + weights.td;
check(Math.abs(weightSum - 1) < 1e-9, 'scoring weights add up to 1');

// --- Grades and classification ---
const gradeCases = [[100, 'S+'], [95, 'S+'], [94, 'S'], [90, 'S'], [85, 'A'], [80, 'B'], [75, 'C'], [70, 'D'], [69, 'CR'], [0, 'CR']];
for (const [score, expected] of gradeCases) {
  check(lib.computeGrade(score) === expected, `grade of ${score} is ${expected}`);
}
const classCases = [[90, 'ENTERPRISE'], [89, 'PROFESSIONAL'], [75, 'PROFESSIONAL'], [74, 'AMATEUR'], [70, 'AMATEUR'], [69, 'CRITICAL']];
for (const [score, expected] of classCases) {
  check(lib.classifyAgent(score) === expected, `classification of ${score} is ${expected}`);
}

// --- Aggregation ---
const scoreList = [
  { agent: 'mais_backend', tier: 'specialist', total: 90 },
  { agent: 'mais_qa', tier: 'specialist', total: 80 },
  { agent: 'mais_rag_explorer', tier: 'skill-scoped', total: 70 },
  { agent: 'mais_orphan', total: 50 }
];
const byTier = lib.aggregateByTier(scoreList);
check(byTier.specialist.avg === 85 && byTier.specialist.count === 2, 'tier average uses the tier carried by each score');
check(byTier['skill-scoped'].count === 1 && byTier.unknown.count === 1, 'any tier label is a group; a missing one is "unknown"');
const byDomain = lib.aggregateByDomain(scoreList, { mais_backend: { domain: 'back' }, mais_qa: { domain: 'qa' } });
check(byDomain.back.avg === 90 && byDomain.unknown.count === 2, 'domain comes from metadata, "unknown" when absent');
check(Object.keys(lib.aggregateByTier([])).length === 0, 'no scores, no groups');

// --- Regression detection ---
const baseline = [{ agent: 'a', total: 80 }, { agent: 'b', total: 80 }, { agent: 'c', total: 80 }];
const current = [{ agent: 'a', total: 65 }, { agent: 'b', total: 90 }, { agent: 'c', total: 78 }, { agent: 'd', total: 50 }];
const regression = lib.detectRegression(current, baseline);
check(regression.regressions.length === 1 && regression.regressions[0].agent === 'a', 'a drop of more than 10 is a regression');
check(regression.improvements.length === 1 && regression.improvements[0].agent === 'b', 'a rise of more than 5 is an improvement');
check(regression.stable.length === 2, 'small changes and agents without baseline are stable');
check(lib.detectRegression(current, null).regressions.length === 0, 'no baseline, no regressions');

// --- Tier labels for the behavioural benchmark ---
check(lib.detectTier('mais_cto') === 'challenger', 'detectTier keeps the legacy labels the benchmark weights use');
check(lib.isSkillScopedAgent('mais_rag_explorer') && !lib.isSkillScopedAgent('mais_backend'), 'skill-scoped agents are recognised by prefix');
check(Boolean(lib.PHASE3_WEIGHTS.emerald) && Boolean(lib.TIER_ACTIVE_DIMENSIONS.emerald), 'benchmark weights stay exported');

// --- Autopilot CLI contract (read by agent-lab and framework-health) ---
function writeFixtureAgent(agentsDir, name, frontmatterLines, body) {
  const content = ['---', `name: ${name}`, ...frontmatterLines, '---', '', body, ''].join('\n');
  fs.writeFileSync(path.join(agentsDir, `${name}.md`), content);
}

const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-agent-eval-'));
try {
  const agentsDir = path.join(fixtureRoot, '.claude', 'agents');
  fs.mkdirSync(agentsDir, { recursive: true });
  fs.mkdirSync(path.join(fixtureRoot, '.claude', 'rules'), { recursive: true });
  fs.writeFileSync(path.join(fixtureRoot, '.claude', 'rules', 'backend.md'), '# rules\n');
  const goodDescription = 'description: "Backend specialist for endpoints and persistence. Use for API or database changes in this repository."';
  writeFixtureAgent(agentsDir, 'mais_good', [goodDescription, 'tools: Read, Edit, Bash'], 'Follow `.claude/rules/backend.md`. Return what you changed.');
  const badDescription = 'description: "Read-only review. MUST BE USED always. Never edits code and reports findings to the caller with a verdict."';
  const badBody = 'Write to .claude/agents/agent-heartbeat.jsonl and escalate to mais_ghost_master.';
  writeFixtureAgent(agentsDir, 'mais_bad', [badDescription, 'tools: Read, Edit, Write', 'tier: diamond'], badBody);

  const run = spawnSync(process.execPath, [AUTOPILOT_PATH, '--output', 'json'], {
    cwd: fixtureRoot,
    env: Object.assign({}, process.env, { FRAMEWORK_ROOT: fixtureRoot, MAIS_SILENT_LOGGER: 'true' }),
    encoding: 'utf8'
  });
  let summary = null;
  try {
    summary = JSON.parse(run.stdout);
  } catch (error) {
    summary = null;
  }
  check(run.status === 0 && summary !== null, 'autopilot prints one JSON document on stdout', (run.stderr || run.stdout || '').slice(0, 300));
  const reportPath = path.join(fixtureRoot, '.claude', 'Framework', 'reports', 'agent-eval', 'eval-benchmark.json');
  const insideFixture = summary !== null && summary.reportsDir.startsWith(fixtureRoot) && fs.existsSync(reportPath);
  check(insideFixture, 'reports are written under the project root in use', summary ? summary.reportsDir : 'no summary');
  if (insideFixture) {
    const raw = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
    const report = raw.data || raw;
    const good = report.agents.find(entry => entry.agent === 'mais_good');
    const bad = report.agents.find(entry => entry.agent === 'mais_bad');
    check(summary.agents === 2 && typeof summary.globalAvg === 'number' && typeof summary.criticalIssues === 'number', 'summary carries agents, globalAvg and criticalIssues');
    const shapeKeys = ['agent', 'tier', 'sc', 'cq', 'td', 'total'];
    check(Boolean(good) && shapeKeys.every(key => good[key] !== undefined), 'each report row carries agent, tier, sc, cq, td and total');
    check(Boolean(good) && good.total === 100, 'the clean fixture agent scores 100', JSON.stringify(good));
    check(Boolean(bad) && bad.total < 70, 'the fixture agent with five real defects is critical', JSON.stringify(bad));
    check(summary.criticalIssues === 1, 'criticalIssues counts the agents under 70');
  }
} finally {
  fs.rmSync(fixtureRoot, { recursive: true, force: true });
}

process.exit(failCount > 0 ? 1 : 0);
