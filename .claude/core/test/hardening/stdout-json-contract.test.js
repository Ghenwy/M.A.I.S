#!/usr/bin/env node
/**
 * Stdout contract: a script run in JSON mode writes one JSON document to stdout and nothing else.
 *
 * Rule: .claude/rules/develop_basics.md, "Observability & Logging".
 * Each case is read-only. Most scripts are run without their required arguments on purpose:
 * the error has to come out as JSON too, because a consumer parses stdout before it looks at the
 * exit code. The parse is strict (no "find the first brace" fallback).
 */

const path = require('path');
const { spawnSync } = require('child_process');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const SCRIPTS_DIR = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts');
const JSON_MODE = ['--output', 'json'];

const CASES = [
  { script: 'hardening/hook-health.js', args: [] },
  { script: 'hardening/script-usage-audit.js', args: [] },
  { script: 'hardening/drift-detector.js', args: ['--no-write'] },
  { script: 'hardening/framework-health.js', args: ['--check', 'rules', '--no-write'] },
  { script: 'scope/scope-calculator.js', args: [] },
  { script: 'script_analyst/analysis-id-generator.js', args: [] },
  { script: 'script_analyst/findings-aggregator.js', args: [] },
  { script: 'script_analyst/health-scorer.js', args: [] },
  { script: 'script_analyst/target-resolver.js', args: [] },
  { script: 'script_council/dod-verify.js', args: [] },
  { script: 'script_dev_team/pipeline-artifacts.js', args: [] },
  { script: 'script_dev_team/pipeline-convergence.js', args: [] },
  { script: 'script_dev_team/pipeline-finalize.js', args: [] },
  { script: 'script_dev_team/pipeline-init.js', args: [] },
  { script: 'script_dev_team/pipeline-resume.js', args: [] },
  { script: 'script_dev_team/pipeline-state.js', args: [] },
  { script: 'script_dev_team/pipeline-verify.js', args: [] },
  { script: 'script_executor/plan-marker.js', args: [] },
  { script: 'script_executor/plan-resolver.js', args: [] },
  { script: 'script_executor/snapshot-creator.js', args: [] },
  { script: 'script_fixer/analysis-resolver.js', args: [] },
  { script: 'script_fixer/findings-filter.js', args: [] },
  { script: 'script_fixer/fix-metrics.js', args: [] },
  { script: 'script_plan_creator/prd-detector.js', args: [] },
  { script: 'script_prd_gen/id-generator.js', args: [] },
  { script: 'script_prd_gen/stack-compatibility.js', args: [] }
];

function runCase(testCase) {
  const scriptPath = path.join(SCRIPTS_DIR, testCase.script);
  const scriptArgs = [scriptPath, ...testCase.args, ...JSON_MODE];
  const result = spawnSync(process.execPath, scriptArgs, {
    cwd: PROJECT_ROOT,
    encoding: 'utf8',
    timeout: 120000
  });
  if (result.error) {
    return `could not run: ${result.error.message}`;
  }
  const stdout = result.stdout.trim();
  if (stdout.length === 0) {
    return 'stdout is empty';
  }
  try {
    JSON.parse(stdout);
  } catch (parseError) {
    const head = stdout.slice(0, 120).replace(/\s+/g, ' ');
    return `stdout is not a single JSON document (${parseError.message}): ${head}`;
  }
  return null;
}

function main() {
  const failures = [];
  for (const testCase of CASES) {
    const problem = runCase(testCase);
    if (problem) {
      failures.push(`${testCase.script}: ${problem}`);
    }
  }
  const passed = CASES.length - failures.length;
  for (const failure of failures) {
    process.stderr.write(`FAIL ${failure}\n`);
  }
  process.stdout.write(`${passed}/${CASES.length} tests passed\n`);
  process.exit(failures.length > 0 ? 1 : 0);
}

main();
