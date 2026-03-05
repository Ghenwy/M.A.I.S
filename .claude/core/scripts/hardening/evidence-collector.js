#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * MAIS+ Evidence Collector
 * Captures command execution output as evidence artifact.
 */

const path = require('path');
const { spawnSync } = require('child_process');
const { writeJson } = require('../shared/file-utils');

const PROJECT_ROOT = path.resolve(__dirname, '../../../..');

function printUsage() {
  console.log(`
MAIS+ Evidence Collector
Captures command execution output as evidence artifact.

Usage:
  node .claude/core/scripts/hardening/evidence-collector.js --command <cmd> [--args <a1> <a2> ...] [--output <path>]

Options:
  --command <cmd>    Command to execute (required)
  --args <a1> ...    Arguments for the command (collected until next -- flag)
  --output <path>    Output path for evidence JSON (default: .claude/Framework/temp/evidence-<timestamp>.json)
  --help, -h         Show this help
`);
}

function parseArgs(argv) {
  const args = { command: null, args: [], output: null, help: false };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--command') {
      args.command = argv[++i] || null;
    } else if (arg === '--args') {
      i++;
      while (i < argv.length && !argv[i].startsWith('--')) {
        args.args.push(argv[i]);
        i++;
      }
      i--;
    } else if (arg === '--output') {
      args.output = argv[++i] || null;
    } else if (arg === '--help' || arg === '-h') {
      args.help = true;
    }
  }

  return args;
}

function collectEvidence(command, cmdArgs, outputPath) {
  const cwd = PROJECT_ROOT;
  const startTime = Date.now();

  const result = spawnSync(command, cmdArgs, {
    cwd,
    encoding: 'utf8',
    timeout: 120000
  });

  const endTime = Date.now();

  const evidence = {
    command,
    args: cmdArgs,
    cwd,
    exit_code: result.status !== null ? result.status : 1,
    stdout: (result.stdout || '').trim(),
    stderr: (result.stderr || '').trim(),
    timestamp_utc: new Date(startTime).toISOString(),
    duration_ms: endTime - startTime
  };

  const targetPath = outputPath || path.join(
    PROJECT_ROOT,
    '.claude/Framework/temp/evidence-' + startTime + '.json'
  );

  writeJson(targetPath, evidence);
  console.log('Evidence written to: ' + targetPath);

  return evidence;
}

function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help) {
    printUsage();
    process.exit(0);
  }

  if (!args.command) {
    console.error('Error: --command is required.');
    printUsage();
    process.exit(1);
  }

  const evidence = collectEvidence(args.command, args.args, args.output);
  process.exit(evidence.exit_code);
}

if (require.main === module) {
  main();
}

module.exports = { collectEvidence, main };
