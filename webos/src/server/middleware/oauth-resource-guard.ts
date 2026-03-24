/**
 * OAuth 2.1 Resource Server Guard
 *
 * Validates opaque Bearer tokens issued by the OAuth 2.1 authorization server.
 * Replaces the session-based authentication approach.
 *
 * Architecture: Adapter on top of the OAuthTokenStore port.
 *   - Validates token existence and expiry via token store lookup.
 *   - Attaches token claims (userId, scope, clientId) to req.oauthToken.
 *   - Enforces scope requirements when provided.
 *
 * Security:
 *   - SEC-TOKEN-001: never logs token values
 *   - AP-SEC-004: tokens always have exp (enforced in token store)
 *   - Timing-safe: no early exit differences that leak token existence
 *   - No JWT verification needed for opaque tokens (introspection pattern)
 *
 * Usage:
 *   app.use('/api', oauthResourceGuard(tokenStore));
 *   app.get('/api/data', requireScope('read'), handler);
 */

import type { IncomingMessage, ServerResponse } from 'node:http';
import * as crypto from 'node:crypto';
import type { OAuthTokenStore, AccessTokenRecord } from '../capabilities/oauth/token-store';

interface OAuthRequest extends IncomingMessage {
  oauthToken?: OAuthTokenContext;
  correlationId?: string;
}

interface OAuthResponse {
  status(code: number): OAuthResponse;
  json(data: unknown): OAuthResponse;
  writeHead(code: number, headers: Record<string, string>): void;
  end(data?: string): void;
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Attached to req.oauthToken after successful validation */
export interface OAuthTokenContext {
  userId: string;
  clientId: string;
  scope: string[];
  jti: string;
  expiresAt: number;
}

function normalizeHeaderValue(header: string | string[] | undefined): string | undefined {
  if (typeof header === 'string') {
    return header;
  }
  if (Array.isArray(header)) {
    return header[0];
  }
  return undefined;
}

declare module 'http' {
  interface IncomingMessage {
    oauthToken?: OAuthTokenContext;
    correlationId?: string;
  }
}


// ---------------------------------------------------------------------------
// Middleware factories
// ---------------------------------------------------------------------------

/**
 * Create OAuth 2.1 resource guard middleware.
 *
 * Validates the Bearer token from the Authorization header against the token store.
 * On success: attaches req.oauthToken and calls next().
 * On failure: returns 401 JSON with error code.
 *
 * @param tokenStore - The same store used by the authorization server
 */
export function oauthResourceGuard(tokenStore: OAuthTokenStore) {
  return async (req: OAuthRequest, res: OAuthResponse, next?: () => void): Promise<void> => {
    const correlationId = req.correlationId
      || normalizeHeaderValue(req.headers?.['x-correlation-id'])
      || crypto.randomUUID();
    req.correlationId = correlationId;

    // Extract Bearer token
    const authHeader = normalizeHeaderValue(req.headers?.authorization);

    const token = extractBearerToken(authHeader);

    if (!token) {
      logGuard('warn', correlationId, 'oauth.resource.missing_token', {});
      sendJson(res, 401, {
        ok: false,
        code: 'MISSING_TOKEN',
        message: 'Authorization header missing or invalid',
      });
      return;
    }

    // Look up token in store
    let tokenRecord: AccessTokenRecord | null;
    try {
      tokenRecord = await tokenStore.getAccessToken(token);
    } catch (err) {
      logGuard('error', correlationId, 'oauth.resource.store_error', {
        error: err instanceof Error ? err.message : String(err),
      });
      sendJson(res, 500, { ok: false, code: 'INTERNAL_ERROR', message: 'Token validation failed' });
      return;
    }

    if (!tokenRecord) {
      logGuard('warn', correlationId, 'oauth.resource.invalid_token', {});
      sendJson(res, 401, {
        ok: false,
        code: 'INVALID_TOKEN',
        message: 'Token not found or expired',
      });
      return;
    }

    // Attach token context to request
    req.oauthToken = {
      userId: tokenRecord.userId,
      clientId: tokenRecord.clientId,
      scope: tokenRecord.scope,
      jti: tokenRecord.jti,
      expiresAt: tokenRecord.expiresAt,
    } satisfies OAuthTokenContext;

    logGuard('info', correlationId, 'oauth.resource.token_valid', {
      user_id: tokenRecord.userId,
      client_id: tokenRecord.clientId,
      jti: tokenRecord.jti,
    });

    if (next) next();
  };
}

/**
 * Scope enforcement middleware.
 * MUST be composed after oauthResourceGuard.
 *
 * Returns 403 if req.oauthToken does not contain ALL required scopes.
 *
 * @param requiredScopes - One or more scope strings that must ALL be present
 */
export function requireScope(...requiredScopes: string[]) {
  return (req: OAuthRequest, res: OAuthResponse, next?: () => void): void => {
    const correlationId = req.correlationId || crypto.randomUUID();

    if (!req.oauthToken) {
      sendJson(res, 401, { ok: false, code: 'MISSING_TOKEN', message: 'Not authenticated' });
      return;
    }

    const tokenScopes: string[] = req.oauthToken.scope;
    const missing = requiredScopes.filter(s => !tokenScopes.includes(s));

    if (missing.length > 0) {
      logGuard('warn', correlationId, 'oauth.resource.insufficient_scope', {
        required: requiredScopes,
        granted: tokenScopes,
        missing,
      });
      sendJson(res, 403, {
        ok: false,
        code: 'INSUFFICIENT_SCOPE',
        message: `Required scopes: ${requiredScopes.join(', ')}`,
      });
      return;
    }

    if (next) next();
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function extractBearerToken(authHeader?: string): string | null {
  if (!authHeader) return null;
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

function sendJson(res: OAuthResponse, status: number, data: unknown): void {
  if ('status' in res && typeof res.status === 'function') {
    res.status(status).json(data);
  } else {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
  }
}

function logGuard(
  level: 'info' | 'warn' | 'error',
  correlationId: string,
  message: string,
  extra: Record<string, unknown>
): void {
  const entry = {
    timestamp_utc: new Date().toISOString(),
    level,
    correlation_id: correlationId,
    message,
    ...extra,
  };
  if (level === 'error' || level === 'warn') {
    process.stderr.write(JSON.stringify(entry) + '\n');
  } else if (process.env.NODE_ENV !== 'test') {
    process.stdout.write(JSON.stringify(entry) + '\n');
  }
}
