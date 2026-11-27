#!/usr/bin/env node
/**
 * Comprobación de arranque de node-pty (MAIS-0.2).
 * Falla si el addon no carga o no puede abrir una PTY breve.
 * No arranca webos ni Vite.
 */
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packages = [
  { name: 'mais-webos', manifest: path.join(root, 'webos', 'package.json') },
  { name: 'mais-agent-lab', manifest: path.join(root, 'agent-lab', 'package.json') },
];

function loadPty(manifest) {
  const req = createRequire(manifest);
  return req('node-pty');
}

function spawnAndExit(pty, label) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      try { proc.kill(); } catch { /* ignore */ }
      reject(new Error(`${label}: la PTY no terminó en 5 s`));
    }, 5000);

    let proc;
    try {
      proc = pty.spawn('bash', ['-lc', 'exit 0'], {
        name: 'xterm',
        cols: 80,
        rows: 24,
        cwd: os.tmpdir(),
        env: { PATH: process.env.PATH, HOME: os.tmpdir(), TERM: 'xterm' },
      });
    } catch (error) {
      clearTimeout(timer);
      reject(error);
      return;
    }

    proc.onExit(({ exitCode }) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (exitCode === 0 || exitCode == null) resolve();
      else reject(new Error(`${label}: PTY salió con código ${exitCode}`));
    });
  });
}

const report = [];
for (const pkg of packages) {
  const pty = loadPty(pkg.manifest);
  if (typeof pty.spawn !== 'function') {
    throw new Error(`${pkg.name}: node-pty no exporta spawn`);
  }
  await spawnAndExit(pty, pkg.name);
  report.push({ package: pkg.name, ok: true, version: pty.moduleName || 'node-pty' });
  process.stdout.write(`OK node-pty carga y abre PTY en ${pkg.name}\n`);
}

process.stdout.write(JSON.stringify({ check: 'node-pty', ok: true, results: report }, null, 2) + '\n');
