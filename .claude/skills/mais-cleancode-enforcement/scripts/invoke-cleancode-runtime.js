#!/usr/bin/env node
'use strict';

const {
  parseArgs,
  collectFiles,
  detectPrimaryProfile,
  detectContextProfiles,
  loadAppliedProfiles,
  mergeGates,
  buildCoverageGaps,
  PROJECT_ROOT,
  toProjectPath
} = require('./runtime-context');
const { analyzeFiles } = require('./runtime-analyzers');
const {
  buildReport,
  writeReports,
  emit,
  exitCodeFor
} = require('./runtime-reporters');

function main() {
  try {
    const args = parseArgs(process.argv);
    const files = collectFiles(args);

    if (files.length === 0) {
      throw new Error('CCE-NO-FILES: No supported files found in the provided scope.');
    }

    const primaryProfile = detectPrimaryProfile(files, args.profile);
    const contextProfiles = detectContextProfiles(files);
    const appliedProfiles = loadAppliedProfiles(primaryProfile, contextProfiles);
    const gates = mergeGates(appliedProfiles);
    const analysis = analyzeFiles(files, primaryProfile, gates, toProjectPath);
    const coverageGaps = buildCoverageGaps(primaryProfile, contextProfiles);
    const report = buildReport({
      args,
      files,
      primaryProfile,
      contextProfiles,
      appliedProfiles,
      gates,
      findings: analysis.findings,
      metrics: analysis.metrics,
      coverageGaps,
      toProjectPath
    });
    const reportPaths = args.writeReport
      ? writeReports(report, PROJECT_ROOT, toProjectPath)
      : null;

    emit(report, args.output, reportPaths);
    process.exit(exitCodeFor(report.verdict));
  } catch (error) {
    const message = error && error.message ? error.message : String(error);
    console.error(message.replaceAll(PROJECT_ROOT, '.'));
    console.log(JSON.stringify({
      tool: 'mais-cleancode-enforcement',
      error: message
    }, null, 2));
    process.exit(2);
  }
}

main();
