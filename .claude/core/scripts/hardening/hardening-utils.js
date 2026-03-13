#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Hardening Utilities
 * Shared helpers for hardening scripts.
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { getProjectRoot } = require('../shared/project-root');
const { readJson, writeJson, ensureDir } = require('../shared/file-utils');

const PROJECT_ROOT = getProjectRoot();

function parseCommonArgs(argv) {
  const args = {
    output: 'json',
    strict: false,
    help: false
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--output') args.output = argv[++i] || 'json';
    else if (arg === '--strict') args.strict = true;
    else if (arg === '--help' || arg === '-h') args.help = true;
  }

  return args;
}

function resolveRepoPath(inputPath) {
  if (!inputPath) return PROJECT_ROOT;
  if (path.isAbsolute(inputPath)) return inputPath;
  return path.join(PROJECT_ROOT, inputPath);
}

function repoRelative(absPath) {
  const normalized = absPath.replace(/\\/g, '/');
  const root = PROJECT_ROOT.replace(/\\/g, '/');
  if (normalized.startsWith(root)) {
    return normalized.slice(root.length + 1);
  }
  return normalized;
}

function listFilesRecursive(baseDir, options = {}) {
  const {
    extensions = null,
    includeHidden = true
  } = options;

  const fullBase = resolveRepoPath(baseDir);
  if (!fs.existsSync(fullBase)) return [];

  const out = [];
  const stack = [fullBase];

  while (stack.length > 0) {
    const current = stack.pop();
    const entries = fs.readdirSync(current, { withFileTypes: true });
    for (const entry of entries) {
      if (!includeHidden && entry.name.startsWith('.')) continue;
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(full);
        continue;
      }
      if (entry.isFile()) {
        if (extensions && !extensions.includes(path.extname(entry.name))) continue;
        out.push(full);
      }
    }
  }

  return out;
}

function runNodeScript(scriptRelPath, args = [], options = {}) {
  const scriptPath = resolveRepoPath(scriptRelPath);
  const result = spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: PROJECT_ROOT,
    encoding: 'utf8',
    timeout: options.timeoutMs || 30000,
    maxBuffer: options.maxBuffer || (10 * 1024 * 1024),
    env: options.env ? { ...process.env, ...options.env } : process.env
  });

  return {
    exitCode: result.status === null ? 1 : result.status,
    stdout: result.stdout || '',
    stderr: result.stderr || '',
    signal: result.signal || null,
    timedOut: Boolean(result.error && result.error.code === 'ETIMEDOUT'),
    errorMessage: result.error ? result.error.message : null
  };
}

function runCommand(command, args = [], options = {}) {
  const result = spawnSync(command, args, {
    cwd: PROJECT_ROOT,
    encoding: 'utf8',
    shell: false,
    timeout: options.timeoutMs || 30000,
    maxBuffer: options.maxBuffer || (10 * 1024 * 1024),
    env: options.env ? { ...process.env, ...options.env } : process.env
  });

  return {
    exitCode: result.status === null ? 1 : result.status,
    stdout: result.stdout || '',
    stderr: result.stderr || '',
    signal: result.signal || null,
    timedOut: Boolean(result.error && result.error.code === 'ETIMEDOUT'),
    errorMessage: result.error ? result.error.message : null
  };
}

function tryParseJson(text, fallback = null) {
  if (!text || !text.trim()) return fallback;
  try {
    return JSON.parse(text);
  } catch (e) {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return fallback;
    try {
      return JSON.parse(match[0]);
    } catch (e2) {
      return fallback;
    }
  }
}

function writeReport(targetRelativePath, data) {
  const fullPath = resolveRepoPath(targetRelativePath);
  ensureDir(path.dirname(fullPath));
  writeJson(fullPath, data, true);
  return fullPath;
}

function nowIso() {
  return new Date().toISOString();
}

module.exports = {
  PROJECT_ROOT,
  parseCommonArgs,
  resolveRepoPath,
  repoRelative,
  listFilesRecursive,
  runNodeScript,
  runCommand,
  tryParseJson,
  writeReport,
  nowIso,
  readJson
};
