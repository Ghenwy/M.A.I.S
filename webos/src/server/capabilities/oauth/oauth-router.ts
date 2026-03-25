/**
 * OAuth 2.1 Authorization Server — Express Router
 *
 * Implements OAuth 2.1 Authorization Code flow with mandatory PKCE (S256).
 *
 * Endpoints:
 *   GET  /oauth/authorize       — Authorization endpoint (redirect to login + consent)
 *   POST /oauth/token           — Token endpoint (code exchange + refresh token rotation)
 *   POST /oauth/revoke          — Token revocation endpoint (RFC 7009)
 *   GET  /oauth/.well-known/openid-configuration  — Discovery document
 *
 * OAuth 2.1 compliance:
 *   - PKCE mandatory for all clients (§3.1, §4.1)
 *   - state parameter required to prevent CSRF
 *   - Authorization codes: single-use, 10-min TTL
 *   - Access tokens: 15-min TTL (short for minimal exposure)
 *   - Refresh token rotation: enforced on every use
 *   - No implicit flow (removed from OAuth 2.1)
 *   - No password grant (removed from OAuth 2.1)
 *   - Redirect URI exact match (§4.1.2)
 *
 * Security:
 *   - AP-SEC-003: all secrets from environment variables
 *   - AP-SEC-004: all JWTs have exp claim
 *   - Rate limiting: apply rateLimitMiddleware before mounting this router
 *   - SEC-TOKEN-001: tokens never logged
 *
 * Architecture: Hexagonal — depends on OAuthTokenStore port (injected via factory).
 */

import { Router, type NextFunction, type Request, type Response } from 'express';
import * as crypto from 'node:crypto';
import { z } from 'zod';
import { verifyCodeChallenge } from './pkce';
import {
  type OAuthTokenStore,
  type AuthorizationCode,
  type AccessTokenRecord,
  generateAuthCode,
  generateOpaqueToken,
  TOKEN_TTLS,
} from './token-store';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface OAuthClientConfig {
  clientId: string;
  /** For public clients: undefined (PKCE replaces client secret in OAuth 2.1) */
  clientSecret?: string;
  /** Exact redirect URIs allowed for this client */
  allowedRedirectUris: string[];
  /** Allowed scopes */
  allowedScopes: string[];
  /** Is this a public client (SPA, native app)? Public clients use PKCE only. */
  isPublic: boolean;
}

export interface OAuthServerConfig {
  /** Issuer identifier (HTTPS URI) */
  issuer: string;
  /** JWT signing secret (min 32 chars) — from environment */
  jwtSecret: string;
  /** Registered clients */
  clients: OAuthClientConfig[];
  /** Token store adapter */
  tokenStore: OAuthTokenStore;
  /** User lookup function — returns { userId, email } or null */
  resolveUser: (userId: string) => Promise<{ userId: string; email?: string } | null>;
}

interface OAuthRequestUser {
  sub?: string;
  userId?: string;
}

interface OAuthRequest extends Request {
  correlationId?: string;
  user?: OAuthRequestUser;
}

// ---------------------------------------------------------------------------
// Validation schemas (Zod)
// ---------------------------------------------------------------------------

const AuthorizeQuerySchema = z.object({
  response_type:          z.literal('code'),
  client_id:              z.string().min(1),
  redirect_uri:           z.string().url(),
  code_challenge:         z.string().min(43).max(128),
  code_challenge_method:  z.literal('S256'),
  state:                  z.string().min(8).max(256),
  scope:                  z.string().optional().default('openid'),
  nonce:                  z.string().optional(),
});

const TokenGrantCodeSchema = z.object({
  grant_type:    z.literal('authorization_code'),
  code:          z.string().min(1),
  redirect_uri:  z.string().url(),
  client_id:     z.string().min(1),
  code_verifier: z.string().min(43).max(128),
});

const TokenGrantRefreshSchema = z.object({
  grant_type:    z.literal('refresh_token'),
  refresh_token: z.string().min(1),
  client_id:     z.string().min(1),
  scope:         z.string().optional(),
});

const RevokeSchema = z.object({
  token:           z.string().min(1),
  token_type_hint: z.enum(['access_token', 'refresh_token']).optional(),
  client_id:       z.string().min(1),
});

// ---------------------------------------------------------------------------
// Router factory
// ---------------------------------------------------------------------------

/**
 * Create the OAuth 2.1 router with the given server configuration.
 *
 * Mount at a path prefix, e.g.:
 *   app.use('/oauth', createOAuthRouter(config));
 *
 * IMPORTANT: Mount rateLimitMiddleware before this router in production.
 */
export function createOAuthRouter(config: OAuthServerConfig): Router {
  validateServerConfig(config);

  const router = Router();
  router.use((req: OAuthRequest, _res: Response, next: NextFunction) => {
    // Attach correlation ID for all OAuth requests
    const correlationHeader = req.headers['x-correlation-id'];
    req.correlationId = typeof correlationHeader === 'string'
      ? correlationHeader
      : correlationHeader?.[0] ?? crypto.randomUUID();
    next();
  });

  // GET /authorize
  router.get('/authorize', handleAuthorize(config));

  // POST /token  (form-urlencoded per OAuth 2.1 spec)
  router.post('/token', handleToken(config));

  // POST /revoke
  router.post('/revoke', handleRevoke(config));

  // GET /.well-known/openid-configuration
  router.get('/.well-known/openid-configuration', handleDiscovery(config));

  return router;
}

// ---------------------------------------------------------------------------
// GET /authorize
// ---------------------------------------------------------------------------

function handleAuthorize(config: OAuthServerConfig) {
  return async (req: OAuthRequest, res: Response): Promise<void> => {
    const correlationId = req.correlationId ?? crypto.randomUUID();

    const parsed = AuthorizeQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      oauthError(res, 400, 'invalid_request', 'Missing or invalid authorization parameters', correlationId);
      return;
    }

    const params = parsed.data;

    // Validate client
    const client = findClient(config, params.client_id);
    if (!client) {
      oauthError(res, 400, 'invalid_client', 'Unknown client_id', correlationId);
      return;
    }

    // Validate redirect URI (exact match required — OAuth 2.1 §4.1.2)
    if (!client.allowedRedirectUris.includes(params.redirect_uri)) {
      // Never redirect on redirect_uri mismatch (SSRF/open-redirect risk)
      oauthError(res, 400, 'invalid_request', 'redirect_uri not registered', correlationId);
      return;
    }

    // Validate requested scopes
    const requestedScopes = params.scope.split(' ');
    const invalidScopes = requestedScopes.filter(s => !client.allowedScopes.includes(s));
    if (invalidScopes.length > 0) {
      redirectWithError(res, params.redirect_uri, params.state, 'invalid_scope', correlationId);
      return;
    }

    // For this implementation: auto-issue code if user is already authenticated.
    // In production: redirect to login UI, then callback here.
    // The userId should come from the session/cookie of an authenticated user.
    const userId = req.user?.sub || req.user?.userId;
    if (!userId) {
      // Redirect to login, preserving OAuth params in session
      // In production: res.redirect(`/login?return_to=${encodeURIComponent(req.originalUrl)}`);
      oauthError(res, 401, 'login_required', 'User not authenticated', correlationId);
      return;
    }

    // Issue authorization code with PKCE challenge
    const codeValue = generateAuthCode();
    const authCode: AuthorizationCode = {
      code:                codeValue,
      clientId:            params.client_id,
      userId,
      redirectUri:         params.redirect_uri,
      codeChallenge:       params.code_challenge,
      codeChallengeMethod: 'S256',
      scope:               requestedScopes,
      state:               params.state,
      issuedAt:            Date.now(),
      expiresAt:           Date.now() + TOKEN_TTLS.authCode,
      consumed:            false,
    };

    await config.tokenStore.storeAuthCode(authCode);

    // Redirect back with code + state (never log the code)
    const callbackUrl = new URL(params.redirect_uri);
    callbackUrl.searchParams.set('code', codeValue);
    callbackUrl.searchParams.set('state', params.state);

    logOAuth('info', correlationId, 'oauth.authorize.code_issued', {
      client_id: params.client_id,
      user_id: userId,
      scope: requestedScopes,
    });

    res.redirect(302, callbackUrl.toString());
  };
}

// ---------------------------------------------------------------------------
// POST /token
// ---------------------------------------------------------------------------

function handleToken(config: OAuthServerConfig) {
  return async (req: OAuthRequest, res: Response): Promise<void> => {
    const correlationId = req.correlationId ?? crypto.randomUUID();
    const grantType = req.body?.grant_type;

    if (grantType === 'authorization_code') {
      await handleTokenAuthCode(config, req, res, correlationId);
    } else if (grantType === 'refresh_token') {
      await handleTokenRefresh(config, req, res, correlationId);
    } else {
      oauthError(res, 400, 'unsupported_grant_type',
        'Supported grant types: authorization_code, refresh_token', correlationId);
    }
  };
}

async function handleTokenAuthCode(
  config: OAuthServerConfig,
  req: OAuthRequest,
  res: Response,
  correlationId: string
): Promise<void> {
  const parsed = TokenGrantCodeSchema.safeParse(req.body);
  if (!parsed.success) {
    oauthError(res, 400, 'invalid_request', 'Missing required token parameters', correlationId);
    return;
  }

  const params = parsed.data;

  // Validate client
  const client = findClient(config, params.client_id);
  if (!client) {
    oauthError(res, 401, 'invalid_client', 'Unknown client_id', correlationId);
    return;
  }

  // Consume authorization code (single-use, expiry enforced in store)
  const authCode = await config.tokenStore.consumeAuthCode(params.code);
  if (!authCode) {
    oauthError(res, 400, 'invalid_grant', 'Authorization code invalid, expired, or already used', correlationId);
    return;
  }

  // Validate client_id matches code
  if (authCode.clientId !== params.client_id) {
    oauthError(res, 400, 'invalid_grant', 'client_id mismatch', correlationId);
    return;
  }

  // Validate redirect_uri (must exactly match what was used in /authorize)
  if (authCode.redirectUri !== params.redirect_uri) {
    oauthError(res, 400, 'invalid_grant', 'redirect_uri mismatch', correlationId);
    return;
  }

  // Verify PKCE code_verifier against stored code_challenge (timing-safe)
  const pkceResult = verifyCodeChallenge(params.code_verifier, authCode.codeChallenge);
  if (!pkceResult.valid) {
    logOAuth('warn', correlationId, 'oauth.token.pkce_failed', {
      client_id: params.client_id,
      reason: pkceResult.reason,
    });
    oauthError(res, 400, 'invalid_grant', 'PKCE code_verifier verification failed', correlationId);
    return;
  }

  // Issue access token + refresh token
  const tokenSet = await issueTokenPair(config, {
    clientId: params.client_id,
    userId: authCode.userId,
    scope: authCode.scope,
  });

  logOAuth('info', correlationId, 'oauth.token.issued', {
    client_id: params.client_id,
    user_id: authCode.userId,
    scope: authCode.scope,
    access_token_jti: tokenSet.accessToken.jti,
  });

  res.json(buildTokenResponse(tokenSet));
}

async function handleTokenRefresh(
  config: OAuthServerConfig,
  req: OAuthRequest,
  res: Response,
  correlationId: string
): Promise<void> {
  const parsed = TokenGrantRefreshSchema.safeParse(req.body);
  if (!parsed.success) {
    oauthError(res, 400, 'invalid_request', 'Missing required refresh token parameters', correlationId);
    return;
  }

  const params = parsed.data;

  // Validate client
  const client = findClient(config, params.client_id);
  if (!client) {
    oauthError(res, 401, 'invalid_client', 'Unknown client_id', correlationId);
    return;
  }

  // Retrieve refresh token record (includes revoked)
  const existingRefresh = await config.tokenStore.getRefreshToken(params.refresh_token);
  if (!existingRefresh) {
    oauthError(res, 400, 'invalid_grant', 'Refresh token not found', correlationId);
    return;
  }

  // Validate client_id matches token
  if (existingRefresh.clientId !== params.client_id) {
    oauthError(res, 400, 'invalid_grant', 'client_id mismatch', correlationId);
    return;
  }

  // Validate expiry
  if (Date.now() > existingRefresh.expiresAt) {
    oauthError(res, 400, 'invalid_grant', 'Refresh token expired', correlationId);
    return;
  }

  // Requested scope must be subset of original scope
  const effectiveScope = existingRefresh.scope;
  if (params.scope) {
    const requestedScopes = params.scope.split(' ');
    const overscoped = requestedScopes.filter(s => !existingRefresh.scope.includes(s));
    if (overscoped.length > 0) {
      oauthError(res, 400, 'invalid_scope', 'Requested scope exceeds original authorization', correlationId);
      return;
    }
  }

  // Rotate refresh token (OAuth 2.1 §6 — mandatory rotation)
  // If replay detected: store.rotateRefreshToken returns null + revokes all user tokens
  const newRefreshData = {
    clientId: params.client_id,
    userId: existingRefresh.userId,
    scope: effectiveScope,
    issuedAt: Date.now(),
    expiresAt: Date.now() + TOKEN_TTLS.refreshToken,
  };

  const newRefresh = await config.tokenStore.rotateRefreshToken(
    params.refresh_token,
    newRefreshData
  );

  if (!newRefresh) {
    // Replay attack or expired — all tokens for user already revoked
    logOAuth('warn', correlationId, 'oauth.token.refresh_replay_or_expired', {
      client_id: params.client_id,
      user_id: existingRefresh.userId,
    });
    oauthError(res, 400, 'invalid_grant', 'Refresh token invalid or replay detected', correlationId);
    return;
  }

  // Issue new access token
  const accessTokenRecord: AccessTokenRecord = {
    token: generateOpaqueToken(),
    clientId: params.client_id,
    userId: existingRefresh.userId,
    scope: effectiveScope,
    issuedAt: Date.now(),
    expiresAt: Date.now() + TOKEN_TTLS.accessToken,
    jti: crypto.randomUUID(),
  };
  await config.tokenStore.storeAccessToken(accessTokenRecord);

  logOAuth('info', correlationId, 'oauth.token.refreshed', {
    client_id: params.client_id,
    user_id: existingRefresh.userId,
    access_token_jti: accessTokenRecord.jti,
  });

  res.json({
    access_token: accessTokenRecord.token,
    token_type: 'Bearer',
    expires_in: Math.floor(TOKEN_TTLS.accessToken / 1000),
    refresh_token: newRefresh.token,
    scope: effectiveScope.join(' '),
  });
}

// ---------------------------------------------------------------------------
// POST /revoke
// ---------------------------------------------------------------------------

function handleRevoke(config: OAuthServerConfig) {
  return async (req: OAuthRequest, res: Response): Promise<void> => {
    const correlationId = req.correlationId ?? crypto.randomUUID();

    const parsed = RevokeSchema.safeParse(req.body);
    if (!parsed.success) {
      oauthError(res, 400, 'invalid_request', 'Missing token or client_id', correlationId);
      return;
    }

    const params = parsed.data;

    // Validate client (silent fail per RFC 7009 §2.2 — always return 200)
    const client = findClient(config, params.client_id);
    if (!client) {
      res.status(200).end(); // RFC 7009: silent success to prevent enumeration
      return;
    }

    // Try to revoke as access token, then as refresh token
    if (params.token_type_hint !== 'refresh_token') {
      await config.tokenStore.revokeAccessToken(params.token);
    }

    if (params.token_type_hint !== 'access_token') {
      const record = await config.tokenStore.getRefreshToken(params.token);
      if (record && record.clientId === params.client_id) {
        // Mark as revoked via rotate (passing a dummy new token)
        const rotated = await config.tokenStore.rotateRefreshToken(params.token, {
          clientId: params.client_id,
          userId: record.userId,
          scope: record.scope,
          issuedAt: Date.now(),
          expiresAt: Date.now(), // expires immediately
        });
        // rotated is the new token (we don't return it) — old is marked revoked
        if (rotated) {
          // Immediately revoke the new token too (we're revoking, not rotating)
          await config.tokenStore.revokeAccessToken(rotated.token);
        }
      }
    }

    logOAuth('info', correlationId, 'oauth.revoke.completed', {
      client_id: params.client_id,
    });

    res.status(200).end();
  };
}

// ---------------------------------------------------------------------------
// GET /.well-known/openid-configuration
// ---------------------------------------------------------------------------

function handleDiscovery(config: OAuthServerConfig) {
  return (_req: Request, res: Response): void => {
    res.json({
      issuer: config.issuer,
      authorization_endpoint: `${config.issuer}/oauth/authorize`,
      token_endpoint: `${config.issuer}/oauth/token`,
      revocation_endpoint: `${config.issuer}/oauth/revoke`,
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      token_endpoint_auth_methods_supported: ['none'],
      code_challenge_methods_supported: ['S256'],
      scopes_supported: ['openid', 'profile', 'email', 'offline_access'],
    });
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

interface TokenPairRequest {
  clientId: string;
  userId: string;
  scope: string[];
}

async function issueTokenPair(
  config: OAuthServerConfig,
  req: TokenPairRequest
): Promise<{ accessToken: AccessTokenRecord; refreshToken: { token: string } }> {
  const now = Date.now();

  const accessToken: AccessTokenRecord = {
    token: generateOpaqueToken(),
    clientId: req.clientId,
    userId: req.userId,
    scope: req.scope,
    issuedAt: now,
    expiresAt: now + TOKEN_TTLS.accessToken,
    jti: crypto.randomUUID(),
  };
  await config.tokenStore.storeAccessToken(accessToken);

  // Initial refresh token issuance — use storeRefreshToken directly (not rotation)
  const freshRefresh = {
    token: generateOpaqueToken(),
    clientId: req.clientId,
    userId: req.userId,
    scope: req.scope,
    issuedAt: now,
    expiresAt: now + TOKEN_TTLS.refreshToken,
    revoked: false as const,
  };
  await config.tokenStore.storeRefreshToken(freshRefresh);

  return {
    accessToken,
    refreshToken: freshRefresh,
  };
}

function buildTokenResponse(tokenSet: {
  accessToken: AccessTokenRecord;
  refreshToken: { token: string };
}): Record<string, unknown> {
  return {
    access_token: tokenSet.accessToken.token,
    token_type: 'Bearer',
    expires_in: Math.floor(TOKEN_TTLS.accessToken / 1000),
    refresh_token: tokenSet.refreshToken.token,
    scope: tokenSet.accessToken.scope.join(' '),
  };
}

function findClient(config: OAuthServerConfig, clientId: string): OAuthClientConfig | null {
  return config.clients.find(c => c.clientId === clientId) ?? null;
}

function oauthError(
  res: Response,
  status: number,
  error: string,
  description: string,
  correlationId: string
): void {
  logOAuth('warn', correlationId, `oauth.error.${error}`, { description });
  res.status(status).json({
    error,
    error_description: description,
  });
}

function redirectWithError(
  res: Response,
  redirectUri: string,
  state: string,
  error: string,
  correlationId: string
): void {
  logOAuth('warn', correlationId, `oauth.redirect_error.${error}`, { redirect_uri: redirectUri });
  const url = new URL(redirectUri);
  url.searchParams.set('error', error);
  url.searchParams.set('state', state);
  res.redirect(302, url.toString());
}

function validateServerConfig(config: OAuthServerConfig): void {
  if (!config.issuer) throw new Error('OAuth server config: issuer required');
  if (!config.jwtSecret || config.jwtSecret.length < 32) {
    throw new Error('OAuth server config: jwtSecret must be at least 32 chars');
  }
  if (!config.clients || config.clients.length === 0) {
    throw new Error('OAuth server config: at least one client required');
  }
  if (typeof config.resolveUser !== 'function') {
    throw new Error('OAuth server config: resolveUser function required');
  }
}

function logOAuth(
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
  // SEC-TOKEN-001: never log token values — only JTIs and metadata
  if (level === 'error' || level === 'warn') {
    process.stderr.write(JSON.stringify(entry) + '\n');
  } else if (process.env.NODE_ENV !== 'test') {
    process.stdout.write(JSON.stringify(entry) + '\n');
  }
}
