import { existsSync, readFileSync, mkdirSync, appendFileSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';
import {
  readVersionedJsonFile,
  writeVersionedJsonFile
} from './versioned-storage.js';
import { resolveClaudeBin } from './claude-bin.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const appRoot = dirname(__dirname);

// HF-SEC-2b-01b: el token local de agent-lab no pasa a ningún proceso hijo.
const { CLAUDECODE: _CC, AGENT_LAB_API_KEY: _LOCAL_TOKEN, ...CLEAN_ENV } = process.env;

let projectRoot = appRoot;
while (projectRoot !== '/' && !existsSync(resolve(projectRoot, '.claude'))) {
  projectRoot = dirname(projectRoot);
}

export const RUNTIME = {
  projectRoot,
  appRoot,
  reportsDir: resolve(projectRoot, '.claude', 'Framework', 'reports', 'agent-eval'),
  hardeningDir: resolve(projectRoot, '.claude', 'core', 'scripts', 'hardening'),
  promptsDir: resolve(appRoot, 'prompts'),
  claudeBin: resolveClaudeBin(),
  cleanEnv: CLEAN_ENV,
  port: process.env.PORT || 4175,
  existsSync,
};

export function readJsonFile(filePath) {
  return readVersionedJsonFile(filePath);
}

export function readTextFile(filePath) {
  try {
    if (!existsSync(filePath)) return null;
    return readFileSync(filePath, 'utf8');
  } catch {
    return null;
  }
}

export function ensureDir(dirPath) {
  if (!existsSync(dirPath)) {
    mkdirSync(dirPath, { recursive: true });
  }
}

export function appendTextLine(filePath, line) {
  appendFileSync(filePath, `${line}\n`, 'utf8');
}

export function writeJsonFile(filePath, value) {
  writeVersionedJsonFile(filePath, value, { producer: 'agent-lab-runtime' });
}

export function writeTextFile(filePath, value) {
  writeFileSync(filePath, value, 'utf8');
}

export function runNodeScript(runtime, scriptPath, args = [], options = {}) {
  const result = spawnSync('node', [scriptPath, ...args], {
    cwd: options.cwd ?? runtime.projectRoot,
    env: options.env ?? runtime.cleanEnv ?? process.env,
    encoding: 'utf8',
    timeout: options.timeout ?? 30_000,
    shell: false,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    const details = result.stderr?.trim() || result.stdout?.trim();
    const message = details || `Node script exited with status ${result.status ?? 'unknown'}`;
    throw new Error(message);
  }

  return result.stdout ?? '';
}

RUNTIME.readJsonFile = readJsonFile;
RUNTIME.readTextFile = readTextFile;
RUNTIME.writeJsonFile = writeJsonFile;
RUNTIME.writeTextFile = writeTextFile;
RUNTIME.runNodeScript = runNodeScript;
