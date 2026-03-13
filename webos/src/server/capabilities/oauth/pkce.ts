/**
 * PKCE (Proof Key for Code Exchange) utilities — OAuth 2.1 compliant.
 *
 * RFC 7636 implementation:
 *   - code_verifier: cryptographically random 43-128 char string [A-Za-z0-9._~-]
 *   - code_challenge: BASE64URL(SHA-256(ASCII(code_verifier))) [S256 method]
 *   - No "plain" method supported (OAuth 2.1 mandates S256 only)
 *
 * Security properties:
 *   - Prevents authorization code interception attacks
 *   - Mandatory for all public clients per OAuth 2.1 (§3.1)
 *   - Uses crypto.timingSafeEqual for challenge comparison
 *
 * AP-SEC-001: no eval/exec
 * AP-SEC-003: no hardcoded secrets (verifier generated per-request)
 */

import * as crypto from 'node:crypto';

export const PKCE_VERIFIER_MIN_LENGTH = 43;
export const PKCE_VERIFIER_MAX_LENGTH = 128;
export const PKCE_ALLOWED_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';

/**
 * PKCE code verifier and challenge pair.
 */
export interface PkceChallengePair {
  codeVerifier: string;
  codeChallenge: string;
  codeChallengeMethod: 'S256';
}

/**
 * PKCE verification result.
 */
export interface PkceVerifyResult {
  valid: boolean;
  reason?: string;
}

/**
 * Generate a cryptographically secure code verifier.
 * RFC 7636 §4.1: 43-128 chars from [A-Za-z0-9._~-]
 *
 * Uses crypto.randomBytes to ensure unpredictability.
 * Length defaults to 96 for strong entropy without padding.
 *
 * @param length - Target length (43-128), default 96
 */
export function generateCodeVerifier(length: number = 96): string {
  if (length < PKCE_VERIFIER_MIN_LENGTH || length > PKCE_VERIFIER_MAX_LENGTH) {
    throw new Error(
      `code_verifier length must be ${PKCE_VERIFIER_MIN_LENGTH}-${PKCE_VERIFIER_MAX_LENGTH}, got ${length}`
    );
  }

  const charsLength = PKCE_ALLOWED_CHARS.length;
  // Rejection-sampling to eliminate modulo bias.
  // PKCE_ALLOWED_CHARS has 66 chars; 256 % 66 = 58, giving a ~33% bias for the
  // first 58 characters when using naive modulo. Rejection sampling ensures
  // each char is selected with exactly equal probability.
  // Only reject bytes >= floor(256/66)*66 = 252 (rejection rate: 4/256 ~1.5%)
  const threshold = Math.floor(256 / charsLength) * charsLength; // 252 for len=66
  let result = '';
  while (result.length < length) {
    const batch = crypto.randomBytes(length * 2); // oversample to minimise iterations
    for (let i = 0; i < batch.length && result.length < length; i++) {
      const byte = batch[i];
      if (byte < threshold) {
        result += PKCE_ALLOWED_CHARS[byte % charsLength];
      }
      // Discard bytes >= threshold (rejection sampling -- no modulo bias)
    }
  }
  return result;
}

/**
 * Compute PKCE code challenge from code verifier.
 * RFC 7636 §4.2: BASE64URL(SHA-256(ASCII(code_verifier)))
 *
 * S256 method only — plain is prohibited by OAuth 2.1.
 *
 * @param codeVerifier - The raw code verifier string
 */
export function computeCodeChallenge(codeVerifier: string): string {
  validateCodeVerifierFormat(codeVerifier);

  const hash = crypto
    .createHash('sha256')
    .update(codeVerifier, 'ascii')
    .digest();

  // BASE64URL encoding: base64 without padding, with + -> - and / -> _
  return hash
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

/**
 * Generate a PKCE challenge pair (verifier + challenge).
 * Use this on the client side to initiate an OAuth 2.1 flow.
 *
 * @param verifierLength - Length of the code verifier (43-128), default 96
 */
export function generatePkcePair(verifierLength: number = 96): PkceChallengePair {
  const codeVerifier = generateCodeVerifier(verifierLength);
  const codeChallenge = computeCodeChallenge(codeVerifier);
  return {
    codeVerifier,
    codeChallenge,
    codeChallengeMethod: 'S256',
  };
}

/**
 * Verify a PKCE code verifier against a stored code challenge.
 * Called by the authorization server during token exchange.
 *
 * Uses crypto.timingSafeEqual to prevent timing attacks.
 *
 * @param codeVerifier - The verifier submitted by the client
 * @param storedChallenge - The challenge stored at authorization time
 */
export function verifyCodeChallenge(
  codeVerifier: string,
  storedChallenge: string
): PkceVerifyResult {
  // Validate verifier format before computing challenge
  const formatCheck = validateCodeVerifierFormat(codeVerifier, { throws: false });
  if (!formatCheck.valid) {
    return { valid: false, reason: formatCheck.reason };
  }

  let computedChallenge: string;
  try {
    computedChallenge = computeCodeChallenge(codeVerifier);
  } catch {
    return { valid: false, reason: 'challenge_computation_failed' };
  }

  // Timing-safe comparison to prevent oracle attacks
  const computedBuf = Buffer.from(computedChallenge);
  const storedBuf = Buffer.from(storedChallenge);

  if (computedBuf.length !== storedBuf.length) {
    return { valid: false, reason: 'challenge_mismatch' };
  }

  const match = crypto.timingSafeEqual(computedBuf, storedBuf);
  return match
    ? { valid: true }
    : { valid: false, reason: 'challenge_mismatch' };
}

/**
 * Validate code verifier format per RFC 7636 §4.1.
 *
 * @param verifier - The verifier to validate
 * @param opts.throws - If true (default), throw on invalid; if false return result
 */
function validateCodeVerifierFormat(
  verifier: string,
  opts: { throws?: boolean } = { throws: true }
): PkceVerifyResult {
  if (typeof verifier !== 'string') {
    const r = { valid: false as const, reason: 'verifier_not_string' };
    if (opts.throws !== false) throw new Error(r.reason);
    return r;
  }
  if (verifier.length < PKCE_VERIFIER_MIN_LENGTH || verifier.length > PKCE_VERIFIER_MAX_LENGTH) {
    const r = {
      valid: false as const,
      reason: `verifier_length_invalid (got ${verifier.length}, expected ${PKCE_VERIFIER_MIN_LENGTH}-${PKCE_VERIFIER_MAX_LENGTH})`,
    };
    if (opts.throws !== false) throw new Error(r.reason);
    return r;
  }
  // Allowed charset: [A-Za-z0-9._~-]
  if (!/^[A-Za-z0-9._~-]+$/.test(verifier)) {
    const r = { valid: false as const, reason: 'verifier_invalid_chars' };
    if (opts.throws !== false) throw new Error(r.reason);
    return r;
  }
  return { valid: true };
}
