/**
 * OAuth 2.1: PKCE utilities (RFC 7636).
 *
 * Split out of service.js, which re-exports everything here: import from service.js.
 */

import * as crypto from 'node:crypto';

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
