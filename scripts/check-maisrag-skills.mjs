#!/usr/bin/env node
/**
 * CTX-16: los scripts de los skills de maisrag deben resolver
 * zod, js-yaml y chokidar tras `pnpm install --frozen-lockfile`.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skillScripts = path.join(root, '.claude', 'skills', 'mais-rag-health', 'scripts');
const checker = path.join(skillScripts, 'mtime-checker.js');
const target = path.join(root, 'README.md');
const lastVerified = '2000-01-01T00:00:00.000Z';

function fail(message) {
  process.stderr.write(message + '\n');
  process.exit(1);
}

function run(cmd, args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    const out = [];
    const err = [];
    child.stdout.on('data', (c) => out.push(c));
    child.stderr.on('data', (c) => err.push(c));
    child.on('error', reject);
    child.on('close', (code) => {
      resolve({
        code,
        stdout: Buffer.concat(out).toString('utf8'),
        stderr: Buffer.concat(err).toString('utf8'),
      });
    });
  });
}

const link = path.join(skillScripts, 'node_modules');
let linkTarget = null;
try {
  linkTarget = fs.readlinkSync(link);
} catch (error) {
  fail(`CTX-16: no hay symlink en ${link}: ${error.message}`);
}

const resolved = path.resolve(skillScripts, linkTarget);
if (!fs.existsSync(resolved)) {
  fail(`CTX-16: el destino del symlink no existe: ${link} -> ${resolved}`);
}

const importProbe = `
const names = ['zod', 'js-yaml', 'chokidar'];
for (const name of names) {
  await import(name);
  console.log('OK import ' + name);
}
`;
const probe = await run(process.execPath, ['--input-type=module', '-e', importProbe], skillScripts);
if (probe.code !== 0) {
  fail(`CTX-16: falló el import desde ${path.relative(root, skillScripts)}\n${probe.stdout}${probe.stderr}`);
}
process.stdout.write(probe.stdout);

const check = await run(process.execPath, [checker, target, lastVerified], root);
if (check.code !== 0) {
  fail(`CTX-16: mtime-checker.js salió ${check.code}\n${check.stdout}${check.stderr}`);
}
process.stdout.write(check.stdout);
process.stdout.write(JSON.stringify({
  check: 'maisrag-skills',
  ok: true,
  symlink: linkTarget,
  resolved: path.relative(root, resolved),
  exitCode: check.code,
}, null, 2) + '\n');
