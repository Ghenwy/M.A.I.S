#!/usr/bin/env node
'use strict';
// @owner mais_back_one | @module dashboard-gen | @domain mais-agent-studio
// CLI: node dashboard-gen.js [--workspace <path>] [--output <path>]
// Generates visual HTML dashboard from mais-agent-studio workspace data.
// Auto-opens result in default browser.

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const { buildDashboardData } = require('./dashboard-parser');
const { generateDashboardHTML } = require('./dashboard-template');

/**
 * Parses CLI arguments for --workspace and --output flags.
 * Returns an object with resolved values or null for auto-detect.
 *
 * @param {string[]} argv - Process argv array (slice(2) expected)
 * @returns {{ workspace: string|null, output: string|null }}
 */
function parseArgs(argv) {
  let workspace = null;
  let output = null;

  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--workspace' && argv[i + 1]) {
      workspace = path.resolve(argv[i + 1]);
      i++;
    } else if (argv[i] === '--output' && argv[i + 1]) {
      output = path.resolve(argv[i + 1]);
      i++;
    }
  }

  return { workspace, output };
}

/**
 * Auto-detects workspace path by looking for mais-agent-studio-workspacev2/
 * directory relative to the current working directory and common project roots.
 *
 * @param {string} cwd - Current working directory
 * @returns {string|null} Resolved workspace path or null if not found
 */
function autoDetectWorkspace(cwd) {
  const candidates = [
    path.join(cwd, 'mais-agent-studio-workspacev2'),
    path.join(cwd, '.claude', 'skills', 'mais-agent-studio-workspacev2'),
    path.join(cwd, 'skills', 'mais-agent-studio-workspacev2'),
    path.join(cwd, 'mais-agent-studio-workspace'),
    path.join(cwd, '.claude', 'skills', 'mais-agent-studio-workspace')
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }

  return null;
}

/**
 * Opens the given file path in the default system browser.
 * Uses platform-appropriate command, spawned detached and unref'd.
 *
 * @param {string} filePath - Absolute path to file to open
 * @returns {void}
 */
function openInBrowser(filePath) {
  const platform = process.platform;
  let cmd;
  let args;

  if (platform === 'linux') {
    cmd = 'xdg-open';
    args = [filePath];
  } else if (platform === 'darwin') {
    cmd = 'open';
    args = [filePath];
  } else if (platform === 'win32') {
    cmd = 'cmd';
    args = ['/c', 'start', '', filePath];
  } else {
    process.stdout.write('[dashboard-gen] Unknown platform, skipping auto-open.\n');
    return;
  }

  try {
    const child = spawn(cmd, args, {
      detached: true,
      stdio: 'ignore',
      shell: false
    });
    child.unref();
    process.stdout.write('[dashboard-gen] Opening in browser...\n');
  } catch (err) {
    process.stderr.write(`[dashboard-gen] Browser open failed: ${err.message}\n`);
  }
}

/**
 * Main entry point. Orchestrates workspace detection, data parsing,
 * HTML generation, file write, and browser open.
 *
 * @returns {void}
 */
function main() {
  const { workspace: argWorkspace, output: argOutput } = parseArgs(process.argv.slice(2));

  // Resolve workspace path
  let workspacePath = argWorkspace;
  if (!workspacePath) {
    workspacePath = autoDetectWorkspace(process.cwd());
    if (!workspacePath) {
      process.stderr.write(
        '[dashboard-gen] ERROR: Could not auto-detect workspace. ' +
        'Use --workspace <path> to specify it explicitly.\n'
      );
      process.exit(1);
    }
    process.stdout.write(`[dashboard-gen] Auto-detected workspace: ${workspacePath}\n`);
  }

  if (!fs.existsSync(workspacePath)) {
    process.stderr.write(
      `[dashboard-gen] ERROR: Workspace path does not exist: ${workspacePath}\n`
    );
    process.exit(1);
  }

  // Resolve output path
  const outputPath = argOutput || path.join(workspacePath, 'dashboard.html');

  process.stdout.write(`[dashboard-gen] Workspace: ${workspacePath}\n`);
  process.stdout.write(`[dashboard-gen] Output: ${outputPath}\n`);

  // Parse workspace data
  let data;
  try {
    data = buildDashboardData(workspacePath);
  } catch (err) {
    process.stderr.write(`[dashboard-gen] ERROR during data parsing: ${err.message}\n`);
    process.exit(1);
  }

  if (data.totalIterations === 0) {
    process.stdout.write('[dashboard-gen] WARN: No benchmark.json files found. Generating empty state dashboard.\n');
  }

  // Generate HTML
  let html;
  try {
    html = generateDashboardHTML(data);
  } catch (err) {
    process.stderr.write(`[dashboard-gen] ERROR during HTML generation: ${err.message}\n`);
    process.exit(1);
  }

  // Write output
  try {
    const outputDir = path.dirname(outputPath);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    fs.writeFileSync(outputPath, html, 'utf8');
  } catch (err) {
    process.stderr.write(`[dashboard-gen] ERROR writing output file: ${err.message}\n`);
    process.exit(1);
  }

  process.stdout.write(`[dashboard-gen] Written: ${outputPath}\n`);
  process.stdout.write(`[dashboard-gen] Data: ${data.agents.length} agents, ${data.totalIterations} iterations\n`);

  openInBrowser(outputPath);
  process.exit(0);
}

// Guard: only run main when invoked directly
if (require.main === module) {
  main();
}

module.exports = { parseArgs, autoDetectWorkspace, openInBrowser, main };
