import type { IncomingMessage, ServerResponse } from 'node:http';
import { isTrustedLocalRequest } from './trust.ts';

export interface CapabilityContext {
  request_id: string;
  correlation_id: string;
  actor: string;
  scope: string[];
  workspace_root: string;
  policy_verdict: 'allow' | 'deny';
}

export interface RequestContext {
  req: IncomingMessage;
  res: ServerResponse;
  url: URL;
  capability: CapabilityContext;
}

export type RouteHandler = (ctx: RequestContext) => Promise<void> | void;

function getHeaderValue(req: IncomingMessage, key: string): string | undefined {
  const value = req.headers[key];
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

export function createCapabilityContext(
  req: IncomingMessage,
  workspaceRoot: string
): CapabilityContext {
  const correlationId =
    getHeaderValue(req, 'x-correlation-id') ||
    `corr-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const requestId =
    getHeaderValue(req, 'x-request-id') ||
    `${correlationId}-req`;
  const actor = getHeaderValue(req, 'x-mais-actor') || 'local-dev';
  const rawScope = getHeaderValue(req, 'x-mais-scope') || 'dev';

  return {
    request_id: requestId,
    correlation_id: correlationId,
    actor,
    scope: rawScope.split(',').map((item) => item.trim()).filter(Boolean),
    workspace_root: workspaceRoot,
    policy_verdict: isTrustedLocalRequest(req) ? 'allow' : 'deny',
  };
}

export function createRequestContext(
  req: IncomingMessage,
  res: ServerResponse,
  url: URL,
  workspaceRoot: string
): RequestContext {
  return {
    req,
    res,
    url,
    capability: createCapabilityContext(req, workspaceRoot),
  };
}
