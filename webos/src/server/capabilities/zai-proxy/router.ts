// Z.AI proxy — avoids CORS by calling api.z.ai from Node server-side.
// POST /api/zai/messages  — proxies SSE stream from Z.AI Anthropic-compat API.
// GET  /api/zai/health    — health probe (GET /v1/models).

import * as fs from 'node:fs';
import * as path from 'node:path';
import type { RouteHandler } from '../_shared/context.ts';
import { sendJSON } from '../_shared/http.ts';
import { createLogger } from '../_shared/logger.ts';

const logger = createLogger('zai-proxy');

// Log file path for model tracking — override via ZAI_LOG_PATH env var.
const ZAI_LOG_PATH = process.env.ZAI_LOG_PATH ?? '/tmp/zai-model.log';
const LOG_FILE = path.resolve(ZAI_LOG_PATH);

// settings.local.json lives one level up from webos/ (i.e. the MAIS project root).
const SETTINGS_LOCAL_PATH = path.resolve(process.cwd(), '..', '.claude', 'settings.local.json');

// Env var keys that are swapped when patching to Z.AI GLM.
const BACKUP_KEY = '_zai_backup';
const MODEL_VARS = [
  'ANTHROPIC_DEFAULT_HAIKU_MODEL',
  'ANTHROPIC_DEFAULT_SONNET_MODEL',
  'ANTHROPIC_DEFAULT_OPUS_MODEL',
  'ANTHROPIC_MODEL',
] as const;
const ZAI_MODEL_VARS = ['ANTHROPIC_BASE_URL', 'ANTHROPIC_AUTH_TOKEN'] as const;

// Z.AI API base URL — override via ZAI_API_BASE env var.
const Z_AI_BASE = process.env.ZAI_API_BASE ?? 'https://api.z.ai/api/anthropic';
const ANTHROPIC_VERSION = '2023-06-01';
const CONNECT_TIMEOUT_MS = 5_000;
const READ_TIMEOUT_MS = 90_000;

// C-06 fix: 1 MB body size limit to prevent DoS via unbounded accumulation.
const MAX_BODY_SIZE = 1024 * 1024;

function readBody(req: Parameters<RouteHandler>[0]['req']): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = '';
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_SIZE) {
        req.destroy();
        reject(Object.assign(new Error('Request body too large'), { code: 'BODY_TOO_LARGE' }));
        return;
      }
      data += chunk.toString();
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

export const handleZaiMessages: RouteHandler = async (ctx) => {
  let body: { apiKey?: string; payload?: Record<string, unknown> };
  try {
    body = JSON.parse(await readBody(ctx.req)) as typeof body;
  } catch {
    sendJSON(ctx.res, { error: 'Invalid JSON body' }, 400);
    return;
  }

  if (!body.apiKey || !body.payload) {
    sendJSON(ctx.res, { error: 'Missing apiKey or payload' }, 400);
    return;
  }

  const controller = new AbortController();
  const connectTimer = setTimeout(() => controller.abort(), CONNECT_TIMEOUT_MS);
  const readTimer = setTimeout(() => controller.abort(), READ_TIMEOUT_MS);

  try {
    const upstream = await fetch(`${Z_AI_BASE}/v1/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': body.apiKey,
        'anthropic-version': ANTHROPIC_VERSION,
      },
      body: JSON.stringify(body.payload),
      signal: controller.signal,
    });

    clearTimeout(connectTimer);

    if (!upstream.ok) {
      clearTimeout(readTimer);
      const errText = await upstream.text().catch(() => upstream.statusText);
      sendJSON(ctx.res, { error: `Z.AI HTTP ${upstream.status}: ${errText}` }, upstream.status);
      return;
    }

    if (!upstream.body) {
      clearTimeout(readTimer);
      sendJSON(ctx.res, { error: 'No body from Z.AI' }, 502);
      return;
    }

    // Pipe raw SSE bytes from Z.AI directly to the client.
    ctx.res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    (ctx.res as { flushHeaders?: () => void }).flushHeaders?.();

    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    let modelLogged = false;
    let lineBuffer = '';
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        ctx.res.write(value);

        // Extract actual model from message_start (first SSE event).
        if (!modelLogged) {
          lineBuffer += decoder.decode(value, { stream: true });
          const dataMatch = lineBuffer.match(/data:\s*(\{[^\n]+\})/);
          if (dataMatch) {
            try {
              const evt = JSON.parse(dataMatch[1]) as { type?: string; message?: { model?: string } };
              if (evt.type === 'message_start' && evt.message?.model) {
                const entry = `${new Date().toISOString()} model_actual="${evt.message.model}" requested="${body.payload?.['model']}"\n`;
                logger.info({ message: entry.trim() });
                fs.appendFileSync(LOG_FILE, entry);
                modelLogged = true;
              }
            } catch { /* ignore parse errors */ }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    ctx.res.end();
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (!ctx.res.headersSent) {
      sendJSON(ctx.res, { error: msg }, 502);
    }
  } finally {
    clearTimeout(connectTimer);
    clearTimeout(readTimer);
  }
};

export const handleZaiHealth: RouteHandler = async (ctx) => {
  const authHeader = ctx.req.headers.authorization ?? '';
  const apiKey = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';

  if (!apiKey) {
    sendJSON(ctx.res, { ok: false, error: 'Missing Authorization: Bearer <key> header' }, 400);
    return;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CONNECT_TIMEOUT_MS);
  const start = Date.now();

  try {
    const res = await fetch(`${Z_AI_BASE}/v1/models`, {
      method: 'GET',
      headers: { 'x-api-key': apiKey, 'anthropic-version': ANTHROPIC_VERSION },
      signal: controller.signal,
    });

    clearTimeout(timer);
    const latencyMs = Date.now() - start;

    if (!res.ok) {
      sendJSON(ctx.res, { ok: false, latencyMs, error: `HTTP ${res.status}` });
      return;
    }

    sendJSON(ctx.res, { ok: true, latencyMs });
  } catch (err: unknown) {
    clearTimeout(timer);
    const latencyMs = Date.now() - start;
    const msg = err instanceof Error ? err.message : String(err);
    sendJSON(ctx.res, { ok: false, latencyMs, error: msg });
  }
};

// POST /api/zai/patch-cli-settings
// Patches (or restores) the ANTHROPIC_* env vars in settings.local.json so that
// the Claude CLI OAuth session routes through Z.AI instead of real Anthropic.
//
// Body { mode: 'glm', apiKey: string } — backup originals + set Z.AI vars.
// Body { mode: 'restore' }             — restore originals + remove Z.AI vars.
export const handleZaiPatchCliSettings: RouteHandler = async (ctx) => {
  let body: { mode: 'glm'; apiKey: string } | { mode: 'restore' };
  try {
    body = JSON.parse(await readBody(ctx.req)) as typeof body;
  } catch {
    sendJSON(ctx.res, { error: 'Invalid JSON body' }, 400);
    return;
  }

  if (body.mode !== 'glm' && body.mode !== 'restore') {
    sendJSON(ctx.res, { error: 'mode must be "glm" or "restore"' }, 400);
    return;
  }
  if (body.mode === 'glm' && !body.apiKey) {
    sendJSON(ctx.res, { error: 'apiKey required for mode=glm' }, 400);
    return;
  }
  // H-07 fix: validate apiKey format before writing to settings.local.json.
  // Reject keys that are clearly invalid (empty, too short, or too long).
  if (body.mode === 'glm') {
    const key = body.apiKey.trim();
    if (key.length < 8 || key.length > 512 || !/^[\x21-\x7E]+$/.test(key)) {
      sendJSON(ctx.res, { error: 'apiKey format invalid' }, 400);
      return;
    }
  }

  let settings: Record<string, unknown>;
  try {
    settings = JSON.parse(fs.readFileSync(SETTINGS_LOCAL_PATH, 'utf8')) as typeof settings;
  } catch {
    sendJSON(ctx.res, { error: 'Could not read settings.local.json' }, 500);
    return;
  }

  const env = (settings['env'] ?? {}) as Record<string, string>;

  if (body.mode === 'glm') {
    // Backup the 4 Anthropic model vars (only once — do not overwrite existing backup).
    if (!settings[BACKUP_KEY]) {
      settings[BACKUP_KEY] = {
        ANTHROPIC_DEFAULT_HAIKU_MODEL: env['ANTHROPIC_DEFAULT_HAIKU_MODEL'],
        ANTHROPIC_DEFAULT_SONNET_MODEL: env['ANTHROPIC_DEFAULT_SONNET_MODEL'],
        ANTHROPIC_DEFAULT_OPUS_MODEL: env['ANTHROPIC_DEFAULT_OPUS_MODEL'],
        ANTHROPIC_MODEL: env['ANTHROPIC_MODEL'],
      };
    }
    env['ANTHROPIC_DEFAULT_HAIKU_MODEL'] = 'GLM-4.7';
    env['ANTHROPIC_DEFAULT_SONNET_MODEL'] = 'GLM-5-Turbo';
    env['ANTHROPIC_DEFAULT_OPUS_MODEL'] = 'GLM-5-Turbo';
    env['ANTHROPIC_MODEL'] = 'GLM-5-Turbo';
    env['ANTHROPIC_BASE_URL'] = 'https://api.z.ai/api/anthropic';
    env['ANTHROPIC_AUTH_TOKEN'] = body.apiKey;
  } else {
    // Restore what was there before. A variable that was not set is removed, so
    // Claude Code goes back to its own default instead of an outdated model id.
    const backup = settings[BACKUP_KEY] as Record<string, string | undefined> | undefined;
    for (const key of MODEL_VARS) {
      const previous = backup?.[key];
      if (previous === undefined) {
        delete env[key];
      } else {
        env[key] = previous;
      }
    }
    for (const key of ZAI_MODEL_VARS) {
      delete env[key];
    }
    delete settings[BACKUP_KEY];
  }

  settings['env'] = env;

  try {
    fs.writeFileSync(SETTINGS_LOCAL_PATH, JSON.stringify(settings, null, 2) + '\n', 'utf8');
    sendJSON(ctx.res, { ok: true, mode: body.mode });
  } catch {
    sendJSON(ctx.res, { error: 'Could not write settings.local.json' }, 500);
  }
};
