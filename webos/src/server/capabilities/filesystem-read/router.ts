import type { RouteHandler } from '../_shared/context';
import { sendCapabilityError, sendJSON } from '../_shared/http';
import { exists, listDirectory, readRawFile, readTextFile, statFile } from './service';
import { ensurePathAllowed } from './policy';
import { getPathFromUrl } from './schema';

export const handleFsList: RouteHandler = async (ctx) => {
  const dirPath = getPathFromUrl(ctx) || '/';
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
  const filePath = getPathFromUrl(ctx);
  const denied = ensurePathAllowed(filePath);
  if (denied) {
    return sendCapabilityError(ctx.res, denied);
  }
  const result = await readTextFile(filePath);
  if (!result.ok) {
    return sendCapabilityError(ctx.res, result.error);
  }
  sendJSON(ctx.res, { ok: true, data: result.value });
};

export const handleFsRaw: RouteHandler = async (ctx) => {
  const filePath = getPathFromUrl(ctx);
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
  const filePath = getPathFromUrl(ctx);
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
  const filePath = getPathFromUrl(ctx);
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
