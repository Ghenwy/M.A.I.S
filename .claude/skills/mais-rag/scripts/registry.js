import { z } from 'zod';
import fs from 'fs';
import path from 'path';

const DEFAULT_SETTINGS_PATH = path.join(process.cwd(), '.claude', 'settings.local.json');

const RegisterInputSchema = z.object({
  ragPath: z.string().min(1),
  ragName: z.string().min(1),
  settingsPath: z.string().optional(),
});

const UnregisterInputSchema = z.object({
  ragName: z.string().min(1),
  settingsPath: z.string().optional(),
});

/**
 * Registers a RAG path in settings.local.json under mais_rag.registrations.
 * @param {string} ragPath
 * @param {string} ragName
 * @param {string} [settingsPath]
 * @returns {Promise<{ success: true, entry: object }>}
 */
export async function register(ragPath, ragName, settingsPath) {
  const resolvedPath = settingsPath ?? DEFAULT_SETTINGS_PATH;
  const settings = await readSettings(resolvedPath);
  const indexPath = path.join(ragPath, '_index.yaml');

  if (!settings.mais_rag) {
    settings.mais_rag = { registrations: [] };
  }
  if (!Array.isArray(settings.mais_rag.registrations)) {
    settings.mais_rag.registrations = [];
  }

  const registrations = settings.mais_rag.registrations.map(normalizeEntry);
  const existing = registrations.find(r => r.name === ragName);
  if (existing) {
    existing.path = ragPath;
    existing.index = indexPath;
    existing.active = true;
    existing.registered_at = existing.registered_at || new Date().toISOString();
  } else {
    registrations.push({
      name: ragName,
      path: ragPath,
      index: indexPath,
      active: true,
      registered_at: new Date().toISOString(),
    });
  }

  settings.mais_rag.registrations = registrations;
  await writeSettings(resolvedPath, settings);
  const entry = settings.mais_rag.registrations.find(r => r.name === ragName);
  return { success: true, entry };
}

/**
 * Removes a RAG registration by name.
 * @param {string} ragName
 * @param {string} [settingsPath]
 * @returns {Promise<{ success: true, removed: boolean }>}
 */
export async function unregister(ragName, settingsPath) {
  const resolvedPath = settingsPath ?? DEFAULT_SETTINGS_PATH;
  const settings = await readSettings(resolvedPath);

  if (!settings.mais_rag?.registrations) {
    return { success: true, removed: false };
  }

  const before = settings.mais_rag.registrations.length;
  settings.mais_rag.registrations = settings.mais_rag.registrations.filter(r => r.name !== ragName);
  const removed = settings.mais_rag.registrations.length < before;

  await writeSettings(resolvedPath, settings);
  return { success: true, removed };
}

/**
 * Lists all active RAG registrations.
 * @param {string} [settingsPath]
 * @returns {Promise<Array<{name, path, index, active, registered_at}>>}
 */
export async function list(settingsPath) {
  const resolvedPath = settingsPath ?? DEFAULT_SETTINGS_PATH;
  const settings = await readSettings(resolvedPath);
  return Array.isArray(settings.mais_rag?.registrations)
    ? settings.mais_rag.registrations.map(normalizeEntry)
    : [];
}

/**
 * Returns the first active registration or null.
 * @param {string} [settingsPath]
 * @returns {Promise<object|null>}
 */
export async function getDefault(settingsPath) {
  const entries = await list(settingsPath);
  const active = entries.find(r => r.active !== false);
  return active ?? null;
}

async function readSettings(settingsPath) {
  try {
    const raw = await fs.promises.readFile(settingsPath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function normalizeEntry(entry) {
  return {
    name: entry.name,
    path: entry.path,
    index: entry.index ?? path.join(entry.path ?? '', '_index.yaml'),
    active: entry.active !== false,
    registered_at: entry.registered_at ?? entry.registered ?? new Date(0).toISOString(),
  };
}

async function writeSettings(settingsPath, data) {
  const dir = path.dirname(settingsPath);
  await fs.promises.mkdir(dir, { recursive: true });
  const tmpPath = settingsPath + '.tmp';
  await fs.promises.writeFile(tmpPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
  await fs.promises.rename(tmpPath, settingsPath);
}

// CLI entrypoint
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const op = process.argv[2];
  const arg1 = process.argv[3];
  const arg2 = process.argv[4];

  const ops = { register, unregister, list, getDefault };
  if (!ops[op]) {
    console.error(JSON.stringify({ error: `Unknown op: ${op}`, code: 'REGISTRY_ERR_001' }));
    process.exit(1);
  }

  Promise.resolve()
    .then(() => {
      if (op === 'register') return register(arg1, arg2);
      if (op === 'unregister') return unregister(arg1);
      if (op === 'list') return list();
      return getDefault();
    })
    .then(result => process.stdout.write(JSON.stringify(result) + '\n'))
    .catch(err => {
      console.error(JSON.stringify({ error: err.message, code: err.code ?? 'UNKNOWN' }));
      process.exit(1);
    });
}
