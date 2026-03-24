import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { promises as fs } from 'node:fs';
import {
  COMMAND_SPECS,
  DOSSIER_DIR,
  LATEST_RUN_PATH,
  REPO_ROOT,
  RUNS_DIR,
  ensureDir,
  formatDuration,
  makeTimestamp,
  readText,
  relativeToRepo,
  writeJson,
  writeText,
} from './product-census-lib.mjs';

function runCommand(spec) {
  return new Promise((resolve) => {
    const startedAt = new Date();
    const startedAtMs = Date.now();
    const child = spawn('bash', ['-lc', spec.command], {
      cwd: spec.cwd,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: true,
    });

    let stdout = '';
    let stderr = '';
    let timedOut = false;

    function terminateTree(signal) {
      if (!child.pid) return;
      try {
        process.kill(-child.pid, signal);
      } catch {
        // Best-effort termination for long-running trees such as Playwright.
      }
    }

    const timeout = setTimeout(() => {
      timedOut = true;
      terminateTree('SIGTERM');
      setTimeout(() => terminateTree('SIGKILL'), 5_000).unref();
    }, spec.timeoutMs);

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    child.on('close', (code, signal) => {
      clearTimeout(timeout);
      resolve({
        code: code ?? 1,
        signal: signal ?? null,
        timedOut,
        stdout,
        stderr,
        startedAt: startedAt.toISOString(),
        finishedAt: new Date().toISOString(),
        durationMs: Date.now() - startedAtMs,
      });
    });

    child.on('error', (error) => {
      clearTimeout(timeout);
      resolve({
        code: 1,
        signal: 'spawn-error',
        timedOut,
        stdout,
        stderr: `${stderr}\n${error.stack ?? error.message}`.trim(),
        startedAt: startedAt.toISOString(),
        finishedAt: new Date().toISOString(),
        durationMs: Date.now() - startedAtMs,
      });
    });
  });
}

async function captureGitContext() {
  const head = await readText(path.join(REPO_ROOT, '.git', 'HEAD'));
  return {
    cwd: REPO_ROOT,
    platform: `${os.platform()} ${os.release()}`,
    node: process.version,
    gitHead: head.trim() || 'unknown',
  };
}

async function main() {
  const timestamp = makeTimestamp();
  const runDir = path.join(RUNS_DIR, timestamp);
  await ensureDir(runDir);

  const manifest = {
    kind: 'product-degradation-census-run',
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    dossierDir: relativeToRepo(DOSSIER_DIR),
    runDir: relativeToRepo(runDir),
    host: await captureGitContext(),
    commands: [],
  };

  for (const [index, spec] of COMMAND_SPECS.entries()) {
    const ordinal = String(index + 1).padStart(2, '0');
    const fileBase = `${ordinal}-${spec.id}`;
    process.stdout.write(`\n[product-census] ${spec.label}\n`);

    const result = await runCommand(spec);
    const status = result.timedOut ? 'timed_out' : result.code === 0 ? 'passed' : 'failed';

    const stdoutPath = path.join(runDir, `${fileBase}.stdout.log`);
    const stderrPath = path.join(runDir, `${fileBase}.stderr.log`);
    const resultPath = path.join(runDir, `${fileBase}.json`);

    await writeText(stdoutPath, result.stdout);
    await writeText(stderrPath, result.stderr);
    await writeJson(resultPath, {
      ...spec,
      cwd: relativeToRepo(spec.cwd),
      status,
      result,
      stdoutPath: relativeToRepo(stdoutPath),
      stderrPath: relativeToRepo(stderrPath),
    });

    manifest.commands.push({
      id: spec.id,
      label: spec.label,
      domain: spec.domain,
      kind: spec.kind,
      command: spec.command,
      cwd: relativeToRepo(spec.cwd),
      timeoutMs: spec.timeoutMs,
      status,
      code: result.code,
      signal: result.signal,
      durationMs: result.durationMs,
      resultPath: relativeToRepo(resultPath),
      stdoutPath: relativeToRepo(stdoutPath),
      stderrPath: relativeToRepo(stderrPath),
    });

    process.stdout.write(`  -> ${status} in ${formatDuration(result.durationMs)}\n`);
  }

  const manifestPath = path.join(runDir, 'manifest.json');
  await writeJson(manifestPath, manifest);
  await writeJson(LATEST_RUN_PATH, {
    latestRunAt: manifest.generatedAt,
    runDir: manifest.runDir,
    manifestPath: relativeToRepo(manifestPath),
  });

  const passed = manifest.commands.filter((command) => command.status === 'passed').length;
  const failed = manifest.commands.filter((command) => command.status === 'failed').length;
  const timedOut = manifest.commands.filter((command) => command.status === 'timed_out').length;

  process.stdout.write('\n[product-census] completed\n');
  process.stdout.write(`  passed: ${passed}\n`);
  process.stdout.write(`  failed: ${failed}\n`);
  process.stdout.write(`  timed out: ${timedOut}\n`);
  process.stdout.write(`  manifest: ${relativeToRepo(manifestPath)}\n`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
