import { existsSync, readFileSync, mkdirSync, appendFileSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import {
  readVersionedJsonFile,
  writeVersionedJsonFile
} from './versioned-storage.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const appRoot = dirname(__dirname);

const { CLAUDECODE: _CC, ...CLEAN_ENV } = process.env;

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
  claudeBin: '/home/eco-user/.local/bin/claude',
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

RUNTIME.readJsonFile = readJsonFile;
RUNTIME.readTextFile = readTextFile;
RUNTIME.writeJsonFile = writeJsonFile;
RUNTIME.writeTextFile = writeTextFile;
