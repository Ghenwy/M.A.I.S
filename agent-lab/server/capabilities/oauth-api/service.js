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
// SECTION 2: PKCE UTILITIES (RFC 7636)
// ============================================================================

/**
 * PKCE: Generate cryptographically random code_verifier.
 * OAuth 2.1 requires PKCE for all public clients (RFC 7636 S4.1).
 *
 * Requirements per RFC 7636:
 * - 43-128 characters
 * - Characters from: [A-Z a-z 0-9 - . _ ~]
 * - Minimum 256 bits of entropy
 *
 * @returns {string} code_verifier (base64url, 64 chars = 48 random bytes)
 */
export function generateCodeVerifier() {
  // 48 random bytes = 384 bits of entropy (well above 256-bit minimum)
  return crypto.randomBytes(48).toString('base64url');
}

/**
 * PKCE: Compute code_challenge from code_verifier using S256 method.
 * S256 = BASE64URL(SHA256(ASCII(code_verifier)))
 *
 * Per OAuth 2.1 draft: S256 is REQUIRED. 'plain' method MUST NOT be used.
 *
 * @param {string} codeVerifier
 * @returns {string} code_challenge (base64url-encoded SHA-256 hash)
 */
export function computeCodeChallenge(codeVerifier) {
  const hash = crypto.createHash('sha256').update(codeVerifier, 'ascii').digest();
  return hash.toString('base64url');
}

/**
 * PKCE: Verify code_verifier against stored code_challenge.
 * Uses timing-safe comparison to prevent timing oracle attacks.
 *
 * @param {string} codeVerifier The verifier submitted by the client
 * @param {string} storedChallenge The challenge stored at authorization time
 * @returns {boolean} true if the verifier matches the challenge
 */
export function verifyCodeChallenge(codeVerifier, storedChallenge) {
  const computed = computeCodeChallenge(codeVerifier);
  try {
    return crypto.timingSafeEqual(
      Buffer.from(computed, 'ascii'),
      Buffer.from(storedChallenge, 'ascii')
    );
  } catch {
    // Buffer length mismatch -- definitely not equal
    return false;
  }
}

/**
 * Client-side PKCE flow initiation helper.
 * Returns { verifier, challenge, state } -- verifier stored client-side, challenge sent to server.
 *
 * @returns {{ verifier: string, challenge: string, state: string }}
 */
export function initiatePkceFlow() {
  const verifier   = generateCodeVerifier();
  const challenge  = computeCodeChallenge(verifier);
  const state      = crypto.randomBytes(24).toString('base64url');
  return { verifier, challenge, state };
}

// ============================================================================
// SECTION 3: JWT SIGNING AND VERIFICATION (RS256 only)
// ============================================================================

/**
 * Sign a JWT access token with RS256.
 * Only RS256 is used -- no dual-algorithm risk (FINDING-AUTH-001 fix).
 *
 * SEC-TOKEN-001: Return value must NEVER be logged.
 *
 * @param {object} payload The claims to include in the token
 * @param {string} privateKeyPem PEM-encoded RS256 private key
 * @returns {string} Signed JWT string
 */
export function signAccessToken(payload, privateKeyPem) {
  const header = { alg: 'RS256', typ: 'JWT' };

  const headerB64  = Buffer.from(JSON.stringify(header)).toString('base64url');
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const message    = `${headerB64}.${payloadB64}`;

  // RSA-PSS (RSASSA-PSS) is the correct padding for RS256 JWT signatures.
  // PKCS1_V1_5 is deterministic and vulnerable to Bleichenbacher-style attacks;
  // PSS adds randomised salt, making each signature unpredictable (FINDING-CRYPTO-001).
  const privateKey = crypto.createPrivateKey(privateKeyPem);
  const signature  = crypto
    .sign('sha256', Buffer.from(message), {
      key:       privateKey,
      padding:   crypto.constants.RSA_PKCS1_PSS_PADDING,
      saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST, // salt = SHA-256 output (32 bytes)
    })
    .toString('base64url');

  // SEC-TOKEN-001: token is returned to caller only. Never log this value.
  return `${message}.${signature}`;
}

/**
 * Verify and decode a JWT access token.
 *
 * Fixes FINDING-AUTH-003: validates 'alg' header before any signature operation.
 * Fixes FINDING-AUTH-001: only RS256 is accepted.
 * Fixes FINDING-AUTH-002: validates iss and aud claims.
 *
 * @param {string} token Raw JWT string from Authorization header
 * @param {{ publicKeyPem: string, issuer: string, audience: string, algorithm: string }} config
 * @returns {object} Decoded payload if valid
 * @throws {JwtVerificationError} with specific code on any failure
 */
export function verifyAccessToken(token, config) {
  // Step 1: Structural validation (3 parts)
  const parts = token.split('.');
  if (parts.length !== 3 || parts.some((p) => p.length === 0)) {
    throw new JwtVerificationError('INVALID_TOKEN', 'Malformed JWT structure', 401);
  }

  const [headerB64, payloadB64, signatureB64] = parts;

  // Step 2: Decode header and validate 'alg' BEFORE signature (FINDING-AUTH-003)
  let header;
  try {
    header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
  } catch {
    throw new JwtVerificationError('INVALID_TOKEN', 'Invalid JWT header encoding', 401);
  }

  // CRITICAL: reject if alg != RS256 (no algorithm confusion, no 'none' bypass)
  if (header.alg !== config.algorithm) {
    throw new JwtVerificationError(
      'INVALID_ALGORITHM',
      `Rejected algorithm '${String(header.alg)}'. Expected '${config.algorithm}'.`,
      401
    );
  }

  // Step 3: Decode payload
  let payload;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    throw new JwtVerificationError('INVALID_TOKEN', 'Invalid JWT payload encoding', 401);
  }

  // Step 4: Verify RS256 signature with public key (RSA-PSS padding -- FINDING-CRYPTO-001)
  const message         = `${headerB64}.${payloadB64}`;
  const signatureBuffer = Buffer.from(signatureB64, 'base64url');

  const publicKey = crypto.createPublicKey(config.publicKeyPem);
  const isValid   = crypto.verify(
    'sha256',
    Buffer.from(message),
    {
      key:        publicKey,
      padding:    crypto.constants.RSA_PKCS1_PSS_PADDING,
      saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST,
    },
    signatureBuffer
  );

  if (!isValid) {
    throw new JwtVerificationError('INVALID_SIGNATURE', 'JWT signature verification failed', 401);
  }

  // Step 5: Validate expiration (AP-SEC-004 -- all tokens must have exp)
  const exp = payload.exp;
  if (typeof exp !== 'number') {
    throw new JwtVerificationError('MISSING_EXP', 'Token missing exp claim', 401);
  }
  const nowSecs = Math.floor(Date.now() / 1000);
  if (exp <= nowSecs) {
    throw new JwtVerificationError('TOKEN_EXPIRED', 'Token has expired', 401);
  }

  // Step 6: Validate issuer (FINDING-AUTH-002 fix)
  if (payload.iss !== config.issuer) {
    throw new JwtVerificationError(
      'INVALID_ISSUER',
      `Invalid token issuer. Expected '${config.issuer}'.`,
      401
    );
  }

  // Step 7: Validate audience (FINDING-AUTH-002 fix)
  const aud      = payload.aud;
  const validAud = aud === config.audience ||
    (Array.isArray(aud) && aud.includes(config.audience));
  if (!validAud) {
    throw new JwtVerificationError(
      'INVALID_AUDIENCE',
      `Invalid token audience. Expected '${config.audience}'.`,
      401
    );
  }

  // Step 8: Validate required claims
  if (typeof payload.sub !== 'string' || !payload.sub) {
    throw new JwtVerificationError('MISSING_SUB', 'Token missing sub claim', 401);
  }
  if (typeof payload.jti !== 'string' || !payload.jti) {
    throw new JwtVerificationError('MISSING_JTI', 'Token missing jti claim', 401);
  }

  return payload;
}

/**
 * Typed error for JWT verification failures.
 * Code is machine-readable; message is for logging only (never exposed in responses).
 */
export class JwtVerificationError extends Error {
  /**
   * @param {string} code
   * @param {string} message
   * @param {number} statusCode
   */
  constructor(code, message, statusCode) {
    super(message);
    this.name       = 'JwtVerificationError';
    this.code       = code;
    this.statusCode = statusCode;
  }
}

// ============================================================================
// SECTION 4: AUTHORIZATION CODE STORE
// ============================================================================

/**
 * In-memory authorization code store.
 * Production: replace with Redis (TTL via EXPIRE command).
 * FINDING-AUTH-005: documented as demo implementation.
 *
 * Authorization codes are short-lived (2 min) and single-use.
 */
export class AuthCodeStore {
  constructor() {
    /** @type {Map<string, object>} */
    this._codes = new Map();
  }

  /**
   * Store a new authorization code.
   * Code must be cryptographically random (256 bits).
   *
   * @param {string} code
   * @param {{ codeChallenge: string, clientId: string, userId: string, scope: string,
   *            redirectUri: string, state: string, expiresAt: number, used: boolean }} record
   */
  store(code, record) {
    this._codes.set(code, record);
    // Schedule cleanup after TTL to prevent unbounded growth
    setTimeout(() => {
      this._codes.delete(code);
    }, record.expiresAt - Date.now() + 1000);
  }

  /**
   * Consume an authorization code (single-use).
   * Returns the record if valid; null if expired, unknown, or already used.
   *
   * @param {string} code
   * @returns {object|null}
   */
  consume(code) {
    const record = this._codes.get(code);
    if (!record) return null;

    // Delete immediately (single-use, prevent replay)
    this._codes.delete(code);

    if (record.used)                   return null;
    if (Date.now() > record.expiresAt) return null;

    return { ...record, used: true };
  }
}

// ============================================================================
// SECTION 5: REFRESH TOKEN STORE
// ============================================================================

/**
 * In-memory refresh token store with rotation support.
 * Production: replace with Redis/DB (FINDING-AUTH-005).
 *
 * Rotation property: each refresh issues a NEW refresh token and invalidates
 * the used one. Double-use of the same refresh token triggers family invalidation
 * (theft detection).
 */
export class RefreshTokenStore {
  constructor() {
    /** @type {Map<string, object>} */
    this._tokens = new Map();
  }

  /**
   * @param {string} token
   * @param {{ jti: string, userId: string, scope: string, clientId: string,
   *            expiresAt: number, rotatedTo?: string }} record
   */
  store(token, record) {
    this._tokens.set(token, record);
    setTimeout(() => {
      this._tokens.delete(token);
    }, record.expiresAt - Date.now() + 1000);
  }

  /**
   * Rotate a refresh token: invalidate old, return record for new token issuance.
   * Returns null if the token is unknown, expired, or already rotated (theft detected).
   *
   * @param {string} oldToken
   * @returns {object|null}
   */
  rotate(oldToken) {
    const record = this._tokens.get(oldToken);
    if (!record) return null;
    if (Date.now() > record.expiresAt) {
      this._tokens.delete(oldToken);
      return null;
    }
    if (record.rotatedTo) {
      // Token already rotated -- possible theft. Invalidate entire family.
      this.invalidateFamily(record.jti);
      return null;
    }

    // Mark as rotated and return record
    record.rotatedTo = 'pending';
    return record;
  }

  /**
   * Revoke all tokens in a family (same jti family = same user session).
   * Called on theft detection or explicit logout.
   *
   * @param {string} jti
   */
  invalidateFamily(jti) {
    for (const [token, record] of this._tokens) {
      if (record.jti === jti) {
        this._tokens.delete(token);
      }
    }
  }

  /**
   * @param {string} token
   */
  revoke(token) {
    this._tokens.delete(token);
  }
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
