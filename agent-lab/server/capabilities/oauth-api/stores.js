/**
 * OAuth 2.1: in-memory authorization-code and refresh-token stores.
 *
 * Split out of service.js, which re-exports everything here: import from service.js.
 */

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
