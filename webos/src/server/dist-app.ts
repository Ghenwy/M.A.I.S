/**
 * The UI layer of `pnpm start`: serves the build in dist/ without Vite.
 *
 * Files come from dist/ through serve-static (bundled with express). Any other
 * GET or HEAD gets index.html, like Vite's SPA fallback in `pnpm dev`, with
 * WEBOS_ROOT injected at serve time. Other methods get 404, and so does a missing
 * file under /assets/: index.html there would hide a broken or stale build.
 */
import * as fs from 'node:fs';
import * as http from 'node:http';
import * as path from 'node:path';
import express from 'express';
import { injectWebosRoot } from './webos-html-plugin.ts';

/** Where `vite build` writes the hashed files (build.assetsDir). */
const ASSETS_PREFIX = '/assets/';

export type DistMiddleware = (
  req: http.IncomingMessage,
  res: http.ServerResponse,
  next: (err?: unknown) => void,
) => void;

export interface DistAppOptions {
  distDir: string;
  maisRoot: string;
}

export class MissingBuildError extends Error {
  constructor(indexFile: string) {
    super(`No build found at ${indexFile}. Run \`pnpm build\` before \`pnpm start\`.`);
    this.name = 'MissingBuildError';
  }
}

function readIndexHtml(distDir: string): string {
  const indexFile = path.join(distDir, 'index.html');
  const exists = fs.existsSync(indexFile);
  if (!exists) {
    throw new MissingBuildError(indexFile);
  }
  return fs.readFileSync(indexFile, 'utf8');
}

function sendIndex(req: http.IncomingMessage, res: http.ServerResponse, html: string): void {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  const isHead = req.method === 'HEAD';
  if (isHead) {
    res.end();
    return;
  }
  res.end(html);
}

function sendNotFound(res: http.ServerResponse): void {
  res.statusCode = 404;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.end('Not found');
}

/** Builds the middleware; throws MissingBuildError when dist/ has no index.html. */
export function createDistApp(options: DistAppOptions): DistMiddleware {
  const rawIndex = readIndexHtml(options.distDir);
  const indexHtml = injectWebosRoot(rawIndex, options.maisRoot);
  const serveFiles = express.static(options.distDir, { index: false });

  return (req, res, next) => {
    const pathname = (req.url ?? '/').split('?')[0];
    const isIndexFile = pathname === '/index.html';
    if (isIndexFile) {
      sendIndex(req, res, indexHtml);
      return;
    }
    const fallback = (err?: unknown): void => {
      if (err) {
        next(err);
        return;
      }
      const isReadMethod = req.method === 'GET' || req.method === 'HEAD';
      const isBuiltAsset = pathname.startsWith(ASSETS_PREFIX);
      if (!isReadMethod || isBuiltAsset) {
        sendNotFound(res);
        return;
      }
      sendIndex(req, res, indexHtml);
    };
    serveFiles(req as express.Request, res as express.Response, fallback);
  };
}
