/**
 * OAuth 2.1: RS256 access-token signing and verification.
 *
 * Split out of service.js, which re-exports everything here: import from service.js.
 */

import * as crypto from 'node:crypto';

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
