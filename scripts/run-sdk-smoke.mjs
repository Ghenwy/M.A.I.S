#!/usr/bin/env node
/**
 * Puerta S-01: fuerza MAIS_SDK_SMOKE=1 y trata un skip como fallo.
 * No propaga claves reales: fija una clave falsa en el proceso hijo.
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const testFile = path.join(root, '.claude', 'core', 'test', 'sdk-init-smoke.test.js');

const childEnv = { ...process.env };
childEnv.MAIS_SDK_SMOKE = '1';
childEnv.MAIS_SDK_SMOKE_GATE = '1';
childEnv.ANTHROPIC_API_KEY = 'sk-ant-fake-mais-s01';
delete childEnv.GITHUB_TOKEN_MAIS;
delete childEnv.GITHUB_TOKEN;
delete childEnv.GH_TOKEN;
delete childEnv.CLAUDECODE;

const child = spawn(process.execPath, [testFile], {
  cwd: root,
  stdio: 'inherit',
  env: childEnv,
});

child.on('exit', (code, signal) => {
  if (signal) process.exit(1);
  process.exit(code ?? 1);
});
