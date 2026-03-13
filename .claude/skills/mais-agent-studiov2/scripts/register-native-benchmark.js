#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { recordWorkspaceBenchmark } = require('../runtime/workspace-benchmark-recorder');

function getArg(flag) {
  const args = process.argv.slice(2);
  const idx = args.indexOf(flag);
  return idx >= 0 ? args[idx + 1] : null;
}

const reportPath = getArg('--report');
const workspacePath = getArg('--workspace');
const mode = getArg('--mode') || 'benchmark';
const evalName = getArg('--eval-name') || 'native benchmark';

if (!reportPath) {
  console.error('Usage: node register-native-benchmark.js --report /abs/path/report.json [--workspace /abs/path] [--mode benchmark]');
  process.exit(1);
}

const resolvedReport = path.resolve(reportPath);
const report = JSON.parse(fs.readFileSync(resolvedReport, 'utf8'));
const result = recordWorkspaceBenchmark({
  report,
  workspaceDir: workspacePath ? path.resolve(workspacePath) : undefined,
  mode,
  evalName
});

console.log(JSON.stringify(result, null, 2));
