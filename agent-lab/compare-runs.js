#!/usr/bin/env node

/**
 * Compare two benchmark-runner reports and apply the acceptance test of the bench.
 *
 * Usage:
 *   node compare-runs.js --agent-run <installed.json> --baseline-run <baseline.json>
 * Both files are the JSON that `benchmark-runner.js --output json` prints, one run
 * with the installed definition and one with `--agent-file` pointing at the
 * baseline that `baseline-agent.js` writes. Prints JSON; exit 0 when the
 * comparison ran (whatever the verdict), 1 on bad input.
 */

import { readFileSync } from 'fs';
import { acceptBench, compareReports } from './benchmark-compare.js';

function argValue(args, flag) {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : null;
}

function readReport(filePath) {
  const text = readFileSync(filePath, 'utf8');
  const report = JSON.parse(text);
  if (!Array.isArray(report?.agents)) throw new Error(`${filePath} is not a benchmark report (no agents array)`);
  return report;
}

function main() {
  const args = process.argv.slice(2);
  const agentRunPath = argValue(args, '--agent-run');
  const baselineRunPath = argValue(args, '--baseline-run');
  if (!agentRunPath || !baselineRunPath) {
    process.stderr.write('Usage: node compare-runs.js --agent-run <installed.json> --baseline-run <baseline.json>\n');
    process.exit(1);
  }
  const agentReport = readReport(agentRunPath);
  const baselineReport = readReport(baselineRunPath);
  const comparison = compareReports(agentReport, baselineReport);
  const acceptance = acceptBench(comparison);
  const output = { ...comparison, acceptance };
  process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
}

try {
  main();
} catch (error) {
  process.stderr.write(`compare-runs: ${error.message}\n`);
  process.exit(1);
}
