import type { RouteHandler } from '../_shared/context.ts';
import { parseBody, sendCapabilityError, sendJSON } from '../_shared/http.ts';
import { exists, listDirectory, readRawFile, readTextFile, statFile, batchReadTextFiles, readTailLines } from './service.ts';
import { ensurePathAllowed } from './policy.ts';
import { isOptionalRead, validateFsReadInput } from './schema.ts';
import { capabilityError } from '../_shared/errors.ts';

export const handleFsList: RouteHandler = async (ctx) => {
  // C-05 fix: validate input before any filesystem operation
  const validated = validateFsReadInput(ctx);
  if ('error' in validated) {
    return sendCapabilityError(ctx.res, validated.error);
  }
  const dirPath = validated.path || '/';
  const denied = ensurePathAllowed(dirPath);
  if (denied) {
    return sendCapabilityError(ctx.res, denied);
  }
  const result = await listDirectory(dirPath);
  if (!result.ok) {
    return sendCapabilityError(ctx.res, result.error);
  }
  sendJSON(ctx.res, { ok: true, data: result.value });
};

export const handleFsRead: RouteHandler = async (ctx) => {
  const validated = validateFsReadInput(ctx);
  if ('error' in validated) {
    return sendCapabilityError(ctx.res, validated.error);
  }
  const filePath = validated.path;
  const denied = ensurePathAllowed(filePath);
  if (denied) {
    return sendCapabilityError(ctx.res, denied);
  }
  const result = await readTextFile(filePath);
  if (!result.ok) {
    const absenceIsExpected = isOptionalRead(ctx) && result.error.code === 'FS_NOT_FOUND';
    if (absenceIsExpected) {
      // Same envelope as the 404, but with HTTP 200: the caller asked for a
      // file that may not exist yet, so its absence is not a failed request.
      const expectedAbsence = { ...result.error, http_status: 200 };
      return sendCapabilityError(ctx.res, expectedAbsence);
    }
    return sendCapabilityError(ctx.res, result.error);
  }
  sendJSON(ctx.res, { ok: true, data: result.value });
};

export const handleFsRaw: RouteHandler = async (ctx) => {
  const validated = validateFsReadInput(ctx);
  if ('error' in validated) {
    return sendCapabilityError(ctx.res, validated.error);
  }
  const filePath = validated.path;
  const denied = ensurePathAllowed(filePath);
  if (denied) {
    return sendCapabilityError(ctx.res, denied);
  }
  const result = await readRawFile(filePath);
  if (!result.ok) {
    return sendCapabilityError(ctx.res, result.error);
  }

  ctx.res.writeHead(200, {
    'Content-Type': result.value.contentType,
    'Content-Length': result.value.stat.size,
    'Cache-Control': 'no-cache',
  });
  result.value.stream.pipe(ctx.res);
};

export const handleFsStat: RouteHandler = async (ctx) => {
  const validated = validateFsReadInput(ctx);
  if ('error' in validated) {
    return sendCapabilityError(ctx.res, validated.error);
  }
  const filePath = validated.path;
  const denied = ensurePathAllowed(filePath);
  if (denied) {
    return sendCapabilityError(ctx.res, denied);
  }
  const result = await statFile(filePath);
  if (!result.ok) {
    return sendCapabilityError(ctx.res, result.error);
  }
  sendJSON(ctx.res, { ok: true, data: result.value });
};

export const handleFsExists: RouteHandler = async (ctx) => {
  const validated = validateFsReadInput(ctx);
  if ('error' in validated) {
    return sendJSON(ctx.res, { ok: false, data: false }, 400);
  }
  const filePath = validated.path;
  const denied = ensurePathAllowed(filePath);
  if (denied) {
    return sendJSON(ctx.res, { ok: false, data: false }, 403);
  }
  const result = exists(filePath);
  if (!result.ok) {
    sendJSON(ctx.res, { ok: true, data: false });
    return;
  }
  sendJSON(ctx.res, { ok: true, data: result.value });
};

export const handleFsReadTail: RouteHandler = async (ctx) => {
  if (ctx.req.method !== 'GET') {
    return sendCapabilityError(ctx.res, capabilityError('METHOD_NOT_ALLOWED', 405, 'GET only'));
  }

  const url = new URL(ctx.req.url ?? '/', 'http://localhost');
  const filePath = url.searchParams.get('path');
  const linesParam = url.searchParams.get('lines');
  const lines = Math.min(parseInt(linesParam ?? '100', 10) || 100, 1000); // max 1000

  if (!filePath) {
    return sendCapabilityError(ctx.res, capabilityError('FS_INVALID_PATH', 400, 'path required'));
  }

  const allowed = ensurePathAllowed(filePath);
  if (allowed) return sendCapabilityError(ctx.res, allowed);

  const result = await readTailLines(filePath, lines);
  if (!result.ok) return sendCapabilityError(ctx.res, result.error);

  ctx.res.setHeader('Content-Type', 'application/json');
  ctx.res.end(JSON.stringify({ ok: true, data: result.value }));
};

const MAX_BATCH_PATHS = 200;

/**
 * POST /api/fs/batch-read
 * Body: { paths: string[] }
 * Reads multiple files in parallel and returns per-file results.
 * Semantically a read — no CSRF required (consistent with GET read endpoints).
 * Used by SessionManager.listSessions() to collapse N+1 requests into 2 (P2-5).
 */
export const handleFsBatchRead: RouteHandler = async (ctx) => {
  if (ctx.req.method !== 'POST') {
    return sendCapabilityError(ctx.res, capabilityError('FS_INVALID_METHOD', 405, 'Method not allowed'));
  }

  let body: Record<string, unknown>;
  try {
    body = await parseBody(ctx.req);
  } catch {
    return sendCapabilityError(ctx.res, capabilityError('FS_INVALID_INPUT', 400, 'Invalid request body'));
  }

  const { paths } = body;
  if (!Array.isArray(paths)) {
    return sendCapabilityError(ctx.res, capabilityError('FS_INVALID_INPUT', 400, 'paths must be an array'));
  }
  if ((paths as unknown[]).length > MAX_BATCH_PATHS) {
    return sendCapabilityError(ctx.res, capabilityError('FS_INVALID_INPUT', 400, `paths array exceeds maximum of ${MAX_BATCH_PATHS}`));
  }
  if ((paths as unknown[]).length === 0) {
    return sendJSON(ctx.res, { ok: true, data: [] });
  }

  const stringPaths: string[] = [];
  for (const p of paths as unknown[]) {
    if (typeof p !== 'string') {
      return sendCapabilityError(ctx.res, capabilityError('FS_INVALID_INPUT', 400, 'All paths must be strings'));
    }
    const denied = ensurePathAllowed(p);
    if (denied) return sendCapabilityError(ctx.res, denied);
    stringPaths.push(p);
  }

  const results = await batchReadTextFiles(stringPaths);
  sendJSON(ctx.res, { ok: true, data: results });
};
