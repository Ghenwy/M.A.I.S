/**
 * Request pipeline of the WebOS server: Host check, then the API guard, then
 * the app (Vite and its plugins). Nothing reaches the app without passing the
 * other two.
 */
import type { IncomingMessage, RequestListener, ServerResponse } from 'node:http';
import type { GuardMiddleware } from './api-guard.ts';
import { sendJSON } from './capabilities/_shared/http.ts';
import { rejectForeignHost } from './host-check.ts';

export interface RequestPipeline {
  /** Hosts allowed on top of IP literals and localhost (see host-check.ts). */
  allowedHosts: readonly string[];
  guard: GuardMiddleware;
  app: (req: IncomingMessage, res: ServerResponse) => void;
}

function failRequest(res: ServerResponse, error: unknown): void {
  console.error('[webos-server] request failed in the guard:', error);
  if (res.headersSent) {
    res.destroy();
    return;
  }
  sendJSON(res, { error: 'Internal server error' }, 500);
}

export function createRequestListener(pipeline: RequestPipeline): RequestListener {
  const allowedHosts = Object.freeze([...pipeline.allowedHosts]);

  return (req, res) => {
    if (rejectForeignHost(req, res, allowedHosts)) {
      return;
    }
    const passToApp = (error?: unknown): void => {
      if (error) {
        failRequest(res, error);
        return;
      }
      pipeline.app(req, res);
    };
    const guarded = pipeline.guard(req, res, passToApp);
    guarded.catch((error: unknown) => failRequest(res, error));
  };
}
