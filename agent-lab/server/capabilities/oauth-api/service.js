/**
 * OAuth 2.1 + PKCE Authentication Service
 *
 * Replaces: session-based auth (cookie/server-side sessions)
 * Implements: OAuth 2.1 Authorization Code Flow with PKCE (RFC 7636 + draft-ietf-oauth-v2-1)
 *
 * Security properties:
 * - PKCE: code_verifier / code_challenge (S256) prevents authorization code interception
 * - Short-lived access tokens (15 min) + rotating refresh tokens (7 days)
 * - RS256 only -- asymmetric signing, no shared secret (FINDING-AUTH-001 fix)
 * - iss + aud + sub claims validated on every request (FINDING-AUTH-002 fix)
 * - Algorithm header validated before signature (FINDING-AUTH-003 fix)
 * - No session server-side state for access tokens (stateless JWT validation)
 * - State parameter for CSRF protection
 *
 * Environment Variables Required:
 *   OAUTH_PRIVATE_KEY_PEM  -- RS256 private key (PEM), used to sign tokens
 *   OAUTH_PUBLIC_KEY_PEM   -- RS256 public key (PEM), used to verify tokens
 *   OAUTH_ISSUER           -- Token issuer URI (e.g. https://auth.mais.dev)
 *   OAUTH_AUDIENCE         -- Token audience (e.g. https://api.mais.dev)
 *   OAUTH_CLIENT_ID        -- Registered client ID
 *   OAUTH_REDIRECT_URIS    -- Comma-separated allowed redirect URIs
 *   NODE_ENV               -- 'production' | 'development' | 'test'
 *
 * MAIS+ Security Compliance:
 *   SEC-TOKEN-001: tokens never logged or exposed in responses beyond /oauth/token
 *   AP-SEC-004: all tokens have exp claim
 *   AP-SEC-001: no eval/exec
 *   AP-SEC-002: no ssl bypass
 *   FINDING-AUTH-003: alg header validated (algorithm confusion prevention)
 *   FINDING-AUTH-001: RS256 only (no dual-algorithm risk)
 *   FINDING-AUTH-002: iss + aud validated
 */

import * as crypto from 'node:crypto';
import { verifyCodeChallenge } from './pkce.js';
import { signAccessToken, verifyAccessToken, JwtVerificationError } from './jwt.js';
import { AuthCodeStore, RefreshTokenStore } from './stores.js';

// Moved to their own modules; re-exported so callers keep importing from service.js.
export { generateCodeVerifier, computeCodeChallenge, verifyCodeChallenge, initiatePkceFlow } from './pkce.js';
export { signAccessToken, verifyAccessToken, JwtVerificationError } from './jwt.js';
export { AuthCodeStore, RefreshTokenStore } from './stores.js';

// ============================================================================
// SECTION 1: CONFIGURATION & VALIDATION
// ============================================================================

/**
 * Load and validate OAuth configuration from environment.
 * Throws with a clear message if any required variable is missing.
 * Called ONCE at server startup (GEN-CONFIG-001: fail fast).
 *
 * @returns {OAuthConfig}
 */
export function loadOAuthConfig() {
  const required = {
    OAUTH_PRIVATE_KEY_PEM: process.env.OAUTH_PRIVATE_KEY_PEM,
    OAUTH_PUBLIC_KEY_PEM:  process.env.OAUTH_PUBLIC_KEY_PEM,
    OAUTH_ISSUER:          process.env.OAUTH_ISSUER,
    OAUTH_AUDIENCE:        process.env.OAUTH_AUDIENCE,
    OAUTH_CLIENT_ID:       process.env.OAUTH_CLIENT_ID,
  };

  const missing = Object.entries(required)
    .filter(([, v]) => !v)
    .map(([k]) => k);

  if (missing.length > 0) {
    throw new Error(
      `FATAL: Missing required OAuth env vars: ${missing.join(', ')}. ` +
      'See settings.template.json for required keys.'
    );
  }

  // Validate key formats at startup (fail fast, clear error)
  try {
    crypto.createPrivateKey(required.OAUTH_PRIVATE_KEY_PEM);
  } catch {
    throw new Error('FATAL: OAUTH_PRIVATE_KEY_PEM is not a valid PEM private key.');
  }

  try {
    crypto.createPublicKey(required.OAUTH_PUBLIC_KEY_PEM);
  } catch {
    throw new Error('FATAL: OAUTH_PUBLIC_KEY_PEM is not a valid PEM public key.');
  }

  return {
    privateKeyPem:            required.OAUTH_PRIVATE_KEY_PEM,
    publicKeyPem:             required.OAUTH_PUBLIC_KEY_PEM,
    issuer:                   required.OAUTH_ISSUER,
    audience:                 required.OAUTH_AUDIENCE,
    clientId:                 required.OAUTH_CLIENT_ID,
    algorithm:                'RS256',   // Fixed -- no dual-algorithm risk (FINDING-AUTH-001)
    accessTokenTtlSeconds:    900,       // 15 minutes
    refreshTokenTtlSeconds:   604800,    // 7 days
    codeExpirySecs:           120,       // 2 minutes for authorization codes
  };
}

// ============================================================================
// SECTION 6: OAUTH 2.1 ENDPOINT HANDLERS
// ============================================================================

/**
 * POST /oauth/authorize
 *
 * Step 1 of OAuth 2.1 Authorization Code + PKCE flow.
 *
 * Validates:
 * - code_challenge_method == 'S256' (rejects 'plain')
 * - redirect_uri against registered allowlist
 * - CSRF state is present
 * - User credentials (password never logged)
 * - Authorization code is single-use, 2 minute TTL
 *
 * @param {Record<string, string>} body
 * @param {object} deps
 * @param {string} correlationId
 * @returns {Promise<{ status: number, body: object }>}
 */
export async function handleAuthorize(body, deps, correlationId) {
  const { config, codeStore, validateUserCredentials, validateRedirectUri, log } = deps;

  const {
    response_type,
    client_id,
    redirect_uri,
    code_challenge,
    code_challenge_method,
    state,
    scope,
    username,
    password,
  } = body;

  // Validate required parameters
  if (response_type !== 'code') {
    return { status: 400, body: { error: 'unsupported_response_type', error_description: 'Only response_type=code is supported' } };
  }
  if (!client_id || !redirect_uri || !code_challenge || !state) {
    return { status: 400, body: { error: 'invalid_request', error_description: 'Missing required parameters' } };
  }
  // OAuth 2.1 REQUIRES S256. 'plain' MUST be rejected.
  if (code_challenge_method !== 'S256') {
    return { status: 400, body: { error: 'invalid_request', error_description: 'code_challenge_method must be S256' } };
  }
  if (client_id !== config.clientId) {
    return { status: 401, body: { error: 'invalid_client', error_description: 'Unknown client_id' } };
  }
  if (!validateRedirectUri(client_id, redirect_uri)) {
    return { status: 400, body: { error: 'invalid_request', error_description: 'redirect_uri not registered for this client' } };
  }
  if (!username || !password) {
    return { status: 400, body: { error: 'invalid_request', error_description: 'Credentials required' } };
  }

  // Validate user credentials (password is never logged -- SEC-TOKEN-001)
  const user = await validateUserCredentials(username, password);
  if (!user) {
    log('warn', correlationId, 'oauth.authorize.failed', {
      reason:        'invalid_credentials',
      username_hint: username.length > 2 ? username.substring(0, 2) + '***' : '***',
    });
    return { status: 401, body: { error: 'access_denied', error_description: 'Invalid credentials' } };
  }

  // Generate authorization code (256 bits of entropy)
  const code = crypto.randomBytes(32).toString('base64url');

  // Store code with PKCE challenge and metadata
  codeStore.store(code, {
    codeChallenge: code_challenge,
    clientId:      client_id,
    userId:        user.userId,
    scope:         scope || 'openid',
    redirectUri:   redirect_uri,
    state,
    expiresAt:     Date.now() + config.codeExpirySecs * 1000,
    used:          false,
  });

  log('info', correlationId, 'oauth.authorize.code_issued', {
    userId: user.userId,
    scope:  scope || 'openid',
  });

  // Return code + state (client verifies state to prevent CSRF)
  return { status: 200, body: { code, state } };
}

/**
 * POST /oauth/token
 *
 * Exchange authorization code for access + refresh token,
 * OR exchange refresh token for new access token (with rotation).
 *
 * PKCE verification occurs in the authorization_code grant.
 *
 * @param {Record<string, string>} body
 * @param {object} deps
 * @param {string} correlationId
 * @returns {Promise<{ status: number, body: object }>}
 */
export async function handleToken(body, deps, correlationId) {
  const { grant_type } = body;

  if (grant_type === 'authorization_code') {
    return _handleAuthorizationCodeGrant(body, deps, correlationId);
  }
  if (grant_type === 'refresh_token') {
    return _handleRefreshTokenGrant(body, deps, correlationId);
  }

  return { status: 400, body: { error: 'unsupported_grant_type', error_description: 'Supported: authorization_code, refresh_token' } };
}

/**
 * @param {Record<string, string>} body
 * @param {object} deps
 * @param {string} correlationId
 */
async function _handleAuthorizationCodeGrant(body, deps, correlationId) {
  const { config, codeStore, refreshStore, log } = deps;
  const { code, redirect_uri, client_id, code_verifier } = body;

  if (!code || !redirect_uri || !client_id || !code_verifier) {
    return { status: 400, body: { error: 'invalid_request', error_description: 'Missing required parameters' } };
  }
  if (client_id !== config.clientId) {
    return { status: 401, body: { error: 'invalid_client', error_description: 'Unknown client_id' } };
  }

  // Consume authorization code (single-use)
  const codeRecord = codeStore.consume(code);
  if (!codeRecord) {
    log('warn', correlationId, 'oauth.token.invalid_code', { reason: 'expired_or_replayed' });
    return { status: 400, body: { error: 'invalid_grant', error_description: 'Authorization code invalid or expired' } };
  }

  // Validate redirect_uri matches the one used at authorization time
  if (codeRecord.redirectUri !== redirect_uri) {
    log('warn', correlationId, 'oauth.token.redirect_uri_mismatch', {});
    return { status: 400, body: { error: 'invalid_grant', error_description: 'redirect_uri mismatch' } };
  }

  // PKCE: verify code_verifier against stored code_challenge (core security check)
  const pkceValid = verifyCodeChallenge(code_verifier, codeRecord.codeChallenge);
  if (!pkceValid) {
    log('warn', correlationId, 'oauth.token.pkce_failed', { userId: codeRecord.userId });
    return { status: 400, body: { error: 'invalid_grant', error_description: 'PKCE verification failed' } };
  }

  // Issue access token (short-lived JWT, RS256)
  const nowSecs = Math.floor(Date.now() / 1000);
  const jti     = crypto.randomUUID();

  const accessPayload = {
    iss:   config.issuer,
    sub:   codeRecord.userId,
    aud:   config.audience,
    iat:   nowSecs,
    exp:   nowSecs + config.accessTokenTtlSeconds, // AP-SEC-004: exp always set
    jti,
    scope: codeRecord.scope,
  };

  // SEC-TOKEN-001: access_token is returned in response body ONLY. Never log.
  const accessToken   = signAccessToken(accessPayload, config.privateKeyPem);

  // Issue opaque refresh token (not a JWT -- cannot be decoded without store lookup)
  const refreshToken = crypto.randomBytes(48).toString('base64url');
  refreshStore.store(refreshToken, {
    jti,
    userId:    codeRecord.userId,
    scope:     codeRecord.scope,
    clientId:  codeRecord.clientId,
    expiresAt: Date.now() + config.refreshTokenTtlSeconds * 1000,
  });

  log('info', correlationId, 'oauth.token.issued', {
    userId: codeRecord.userId,
    jti,
    scope:  codeRecord.scope,
    grant:  'authorization_code',
    // SEC-TOKEN-001: no token values in log
  });

  return {
    status: 200,
    body: {
      access_token:  accessToken,   // Short-lived JWT (15 min)
      token_type:    'Bearer',
      expires_in:    config.accessTokenTtlSeconds,
      refresh_token: refreshToken,  // Opaque, rotating (7 days)
      scope:         codeRecord.scope,
    },
  };
}

/**
 * @param {Record<string, string>} body
 * @param {object} deps
 * @param {string} correlationId
 */
async function _handleRefreshTokenGrant(body, deps, correlationId) {
  const { config, refreshStore, log } = deps;
  const { refresh_token, client_id } = body;

  if (!refresh_token || !client_id) {
    return { status: 400, body: { error: 'invalid_request', error_description: 'Missing required parameters' } };
  }
  if (client_id !== config.clientId) {
    return { status: 401, body: { error: 'invalid_client', error_description: 'Unknown client_id' } };
  }

  // Rotate refresh token (invalidates old, detects theft via double-use check)
  const oldRecord = refreshStore.rotate(refresh_token);
  if (!oldRecord) {
    // Possible theft: token replayed or expired
    log('warn', correlationId, 'oauth.token.refresh_invalid', {
      reason: 'expired_rotated_or_theft',
    });
    return { status: 400, body: { error: 'invalid_grant', error_description: 'Refresh token invalid, expired, or already used' } };
  }

  // Issue new access token
  const nowSecs = Math.floor(Date.now() / 1000);
  const newJti  = crypto.randomUUID();

  const accessPayload = {
    iss:   config.issuer,
    sub:   oldRecord.userId,
    aud:   config.audience,
    iat:   nowSecs,
    exp:   nowSecs + config.accessTokenTtlSeconds, // AP-SEC-004
    jti:   newJti,
    scope: oldRecord.scope,
  };

  const accessToken    = signAccessToken(accessPayload, config.privateKeyPem);

  // Issue new refresh token (old one was consumed by rotate())
  const newRefreshToken = crypto.randomBytes(48).toString('base64url');
  refreshStore.store(newRefreshToken, {
    jti:       newJti,
    userId:    oldRecord.userId,
    scope:     oldRecord.scope,
    clientId:  oldRecord.clientId,
    expiresAt: Date.now() + config.refreshTokenTtlSeconds * 1000,
  });

  log('info', correlationId, 'oauth.token.refreshed', {
    userId: oldRecord.userId,
    jti:    newJti,
    grant:  'refresh_token',
    // SEC-TOKEN-001: no token values in log
  });

  return {
    status: 200,
    body: {
      access_token:  accessToken,
      token_type:    'Bearer',
      expires_in:    config.accessTokenTtlSeconds,
      refresh_token: newRefreshToken,
      scope:         oldRecord.scope,
    },
  };
}

/**
 * POST /oauth/revoke
 *
 * RFC 7009: Token Revocation.
 * Always returns 200 (even if token unknown) to prevent enumeration.
 *
 * @param {Record<string, string>} body
 * @param {object} deps
 * @param {string} correlationId
 * @returns {Promise<{ status: number, body: object }>}
 */
export async function handleRevoke(body, deps, correlationId) {
  const { token, token_type_hint } = body;

  if (!token) {
    return { status: 400, body: { error: 'invalid_request', error_description: 'token required' } };
  }

  if (token_type_hint === 'refresh_token' || !token_type_hint) {
    deps.refreshStore.revoke(token);
  }

  // Always 200 per RFC 7009 (no information leakage)
  deps.log('info', correlationId, 'oauth.revoke.called', {
    hint: token_type_hint || 'none',
  });

  return { status: 200, body: { ok: true } };
}

// ============================================================================
// SECTION 7: AUTH MIDDLEWARE (replaces session-based middleware)
// ============================================================================

/**
 * Express middleware: OAuth 2.1 Bearer token validation.
 *
 * Replaces the existing session-based auth middleware.
 * Validates access_token from Authorization: Bearer <token> header.
 *
 * Fixes:
 * - FINDING-AUTH-003: alg header validated inside verifyAccessToken()
 * - FINDING-AUTH-001: RS256 only
 * - FINDING-AUTH-002: iss + aud validated
 *
 * On success: attaches req.oauthUser = AccessTokenPayload and calls next().
 * On failure: returns 401/403 JSON response, does NOT call next().
 *
 * @param {object} config OAuthConfig
 * @returns {function} Express middleware
 */
export function createOAuthMiddleware(config) {
  return (req, res, next) => {
    const correlationId = req.headers?.['x-correlation-id'] || crypto.randomUUID();

    // Extract Bearer token from Authorization header
    const authHeader = req.headers?.authorization;
    if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      _sendJson(res, 401, { ok: false, code: 'MISSING_TOKEN', message: 'Authorization header required' });
      return;
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      _sendJson(res, 401, { ok: false, code: 'MISSING_TOKEN', message: 'Bearer token empty' });
      return;
    }

    try {
      const payload     = verifyAccessToken(token, config);
      // Attach decoded claims to request -- never log the raw token
      req.oauthUser     = payload;
      req.correlationId = correlationId;
      if (next) next();
    } catch (err) {
      if (err instanceof JwtVerificationError) {
        // Log code only (not the token) -- SEC-TOKEN-001
        process.stderr.write(JSON.stringify({
          timestamp_utc:   new Date().toISOString(),
          level:           'warn',
          correlation_id:  correlationId,
          code:            err.code,
          message:         'Token verification failed',
        }) + '\n');
        _sendJson(res, err.statusCode, { ok: false, code: 'INVALID_TOKEN', message: 'Token invalid or expired' });
        return;
      }
      // Unexpected error -- do not leak internals
      process.stderr.write(JSON.stringify({
        timestamp_utc:  new Date().toISOString(),
        level:          'error',
        correlation_id: correlationId,
        message:        `Unexpected error in OAuth middleware: ${err instanceof Error ? err.message : String(err)}`,
      }) + '\n');
      _sendJson(res, 500, { ok: false, code: 'INTERNAL_ERROR', message: 'Internal server error' });
    }
  };
}

/**
 * RBAC middleware: require specific OAuth scopes in access token.
 * MUST be composed after createOAuthMiddleware.
 *
 * @param {...string} requiredScopes One or more scopes; user must have ALL of them.
 * @returns {function} Express middleware
 */
export function requireScopes(...requiredScopes) {
  return (req, res, next) => {
    if (!req.oauthUser) {
      _sendJson(res, 401, { ok: false, code: 'MISSING_TOKEN' });
      return;
    }

    const grantedScopes = (req.oauthUser.scope || '').split(' ');
    const hasAll        = requiredScopes.every((s) => grantedScopes.includes(s));

    if (!hasAll) {
      _sendJson(res, 403, { ok: false, code: 'INSUFFICIENT_SCOPE', requiredScopes });
      return;
    }

    if (next) next();
  };
}

function _sendJson(res, statusCode, data) {
  if (res.status && typeof res.status === 'function') {
    res.status(statusCode).json(data);
  } else {
    res.writeHead(statusCode, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
  }
}

// ============================================================================
// SECTION 8: DEPENDENCY WIRING
// ============================================================================

/**
 * Build OAuth dependencies with default implementations.
 * Replace validateUserCredentials with real DB lookup + Argon2id in production.
 *
 * @param {object} config OAuthConfig from loadOAuthConfig()
 * @returns {object} OAuthDependencies
 */
export function buildOAuthDependencies(config) {
  const codeStore    = new AuthCodeStore();
  const refreshStore = new RefreshTokenStore();

  /** @type {(level: string, correlationId: string, message: string, extra?: object) => void} */
  const log = (level, correlationId, message, extra = {}) => {
    const entry = {
      timestamp_utc:   new Date().toISOString(),
      level,
      correlation_id:  correlationId,
      service:         'oauth-api',
      message,
      ...extra,
    };
    if (level === 'error' || level === 'warn') {
      process.stderr.write(JSON.stringify(entry) + '\n');
    } else if (process.env.NODE_ENV !== 'test') {
      process.stdout.write(JSON.stringify(entry) + '\n');
    }
  };

  return {
    config,
    codeStore,
    refreshStore,
    // PRODUCTION: replace with real DB lookup + Argon2id password verification
    validateUserCredentials: async (_email, _password) => {
      // STUB: implement with SELECT user WHERE email=$1 + argon2.verify(hash, password)
      return null;
    },
    // PRODUCTION: load registered URIs from DB or env config
    validateRedirectUri: (clientId, redirectUri) => {
      const allowed = (process.env.OAUTH_REDIRECT_URIS || 'http://localhost:5173/callback')
        .split(',')
        .map((u) => u.trim());
      return clientId === config.clientId && allowed.includes(redirectUri);
    },
    log,
  };
}
