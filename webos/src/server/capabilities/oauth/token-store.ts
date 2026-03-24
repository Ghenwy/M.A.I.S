/**
 * OAuth 2.1 Token Store — Ports + Adapters (Hexagonal Architecture)
 *
 * PORT: OAuthTokenStore interface (domain contract)
 * ADAPTER: InMemoryOAuthTokenStore (development/test)
 *
 * Stores:
 *   - Authorization codes (short-lived, single-use, with PKCE challenge)
 *   - Access tokens (bearer, with expiry)
 *   - Refresh tokens (rotated on each use — OAuth 2.1 §6)
 *
 * OAuth 2.1 security requirements:
 *   - Authorization codes: single-use, max 10 minutes TTL (§4.1.2)
 *   - Refresh tokens: rotation mandatory on each use (§6)
 *   - Refresh token reuse detection: revoke all tokens for user on replay attack
 *   - No implicit flow (removed from OAuth 2.1)
 *
 * Replace InMemoryOAuthTokenStore with RedisOAuthTokenStore for production.
 * The port contract is identical — no caller changes required.
 */

import * as crypto from 'node:crypto';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface AuthorizationCode {
  code: string;
  clientId: string;
  userId: string;
  redirectUri: string;
  codeChallenge: string;
  codeChallengeMethod: 'S256';
  scope: string[];
  state: string;
  issuedAt: number;     // epoch ms
  expiresAt: number;    // epoch ms
  consumed: boolean;
}

export interface AccessTokenRecord {
  token: string;
  clientId: string;
  userId: string;
  scope: string[];
  issuedAt: number;
  expiresAt: number;
  jti: string;
}

export interface RefreshTokenRecord {
  token: string;
  clientId: string;
  userId: string;
  scope: string[];
  issuedAt: number;
  expiresAt: number;
  previousToken?: string;  // for rotation audit trail
  revoked: boolean;
}

export interface TokenSet {
  accessToken: AccessTokenRecord;
  refreshToken: RefreshTokenRecord;
}

// ---------------------------------------------------------------------------
// Port: OAuthTokenStore interface
// ---------------------------------------------------------------------------

export interface OAuthTokenStore {
  /** Store an authorization code with its PKCE challenge. */
  storeAuthCode(code: AuthorizationCode): Promise<void>;

  /** Retrieve and consume an authorization code (single-use). Returns null if not found or expired. */
  consumeAuthCode(code: string): Promise<AuthorizationCode | null>;

  /** Store an access token record. */
  storeAccessToken(token: AccessTokenRecord): Promise<void>;

  /** Retrieve access token record. Returns null if not found or expired. */
  getAccessToken(token: string): Promise<AccessTokenRecord | null>;

  /** Revoke an access token. */
  revokeAccessToken(token: string): Promise<void>;

  /** Store a refresh token record. */
  storeRefreshToken(token: RefreshTokenRecord): Promise<void>;

  /** Retrieve refresh token record (including revoked). */
  getRefreshToken(token: string): Promise<RefreshTokenRecord | null>;

  /**
   * Rotate a refresh token.
   * OAuth 2.1 §6: each use MUST issue a new refresh token and revoke the old one.
   * On replay detected (token already revoked): revoke all tokens for that userId.
   *
   * @returns new RefreshTokenRecord or null if rotation failed
   */
  rotateRefreshToken(
    oldToken: string,
    newTokenData: Omit<RefreshTokenRecord, 'token' | 'previousToken' | 'revoked'>
  ): Promise<RefreshTokenRecord | null>;

  /** Revoke all tokens (access + refresh) for a given userId. */
  revokeAllUserTokens(userId: string): Promise<void>;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const AUTH_CODE_TTL_MS = 10 * 60 * 1000;      // 10 minutes (RFC 6749 §4.1.2 recommendation)
const ACCESS_TOKEN_TTL_MS = 15 * 60 * 1000;   // 15 minutes
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// ---------------------------------------------------------------------------
// Adapter: InMemoryOAuthTokenStore
// ---------------------------------------------------------------------------

/**
 * In-memory implementation of OAuthTokenStore.
 * Suitable for development and unit tests.
 * Replace with RedisOAuthTokenStore for production horizontal scaling.
 *
 * Security: tokens are stored as opaque random strings (not JWTs) in this store.
 * Periodic cleanup removes expired entries to prevent memory growth.
 */
export class InMemoryOAuthTokenStore implements OAuthTokenStore {
  private readonly authCodes = new Map<string, AuthorizationCode>();
  private readonly accessTokens = new Map<string, AccessTokenRecord>();
  private readonly refreshTokens = new Map<string, RefreshTokenRecord>();
  private readonly userRefreshTokenIndex = new Map<string, Set<string>>();
  private cleanupTimer: ReturnType<typeof setInterval> | null = null;

  constructor(private readonly cleanupIntervalMs: number = 5 * 60 * 1000) {
    // Periodic cleanup of expired entries (every 5 minutes by default)
    this.cleanupTimer = setInterval(() => this.cleanup(), cleanupIntervalMs);
    // Allow process to exit even if timer is active
    if (this.cleanupTimer.unref) {
      this.cleanupTimer.unref();
    }
  }

  /**
   * Graceful shutdown: clear cleanup timer.
   * Call this in server shutdown hook.
   */
  destroy(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
  }

  async storeAuthCode(code: AuthorizationCode): Promise<void> {
    this.authCodes.set(code.code, { ...code, consumed: false });
  }

  async consumeAuthCode(code: string): Promise<AuthorizationCode | null> {
    const record = this.authCodes.get(code);
    if (!record) return null;

    const now = Date.now();

    // Single-use enforcement
    if (record.consumed) return null;

    // Expiry check
    if (now > record.expiresAt) {
      this.authCodes.delete(code);
      return null;
    }

    // Mark as consumed (single-use)
    record.consumed = true;
    this.authCodes.set(code, record);

    return { ...record };
  }

  async storeAccessToken(token: AccessTokenRecord): Promise<void> {
    this.accessTokens.set(token.token, { ...token });
  }

  async getAccessToken(token: string): Promise<AccessTokenRecord | null> {
    const record = this.accessTokens.get(token);
    if (!record) return null;

    if (Date.now() > record.expiresAt) {
      this.accessTokens.delete(token);
      return null;
    }
    return { ...record };
  }

  async revokeAccessToken(token: string): Promise<void> {
    this.accessTokens.delete(token);
  }

  async storeRefreshToken(token: RefreshTokenRecord): Promise<void> {
    this.refreshTokens.set(token.token, { ...token });

    // Track by userId for revoke-all
    const tokensForUser = this.userRefreshTokenIndex.get(token.userId) ?? new Set<string>();
    this.userRefreshTokenIndex.set(token.userId, tokensForUser);
    tokensForUser.add(token.token);
  }

  async getRefreshToken(token: string): Promise<RefreshTokenRecord | null> {
    const record = this.refreshTokens.get(token);
    if (!record) return null;
    return { ...record };
  }

  async rotateRefreshToken(
    oldToken: string,
    newTokenData: Omit<RefreshTokenRecord, 'token' | 'previousToken' | 'revoked'>
  ): Promise<RefreshTokenRecord | null> {
    const old = this.refreshTokens.get(oldToken);
    if (!old) return null;

    // Replay attack detection: if already revoked, revoke ALL tokens for this user
    if (old.revoked) {
      await this.revokeAllUserTokens(old.userId);
      return null;
    }

    // Expiry check
    if (Date.now() > old.expiresAt) {
      old.revoked = true;
      this.refreshTokens.set(oldToken, old);
      return null;
    }

    // Revoke old token
    old.revoked = true;
    this.refreshTokens.set(oldToken, old);

    // Issue new refresh token
    const newToken: RefreshTokenRecord = {
      ...newTokenData,
      token: generateOpaqueToken(),
      previousToken: oldToken,
      revoked: false,
    };

    await this.storeRefreshToken(newToken);
    return { ...newToken };
  }

  async revokeAllUserTokens(userId: string): Promise<void> {
    // Revoke all refresh tokens for user
    const tokens = this.userRefreshTokenIndex.get(userId);
    if (tokens) {
      for (const token of tokens) {
        const record = this.refreshTokens.get(token);
        if (record) {
          record.revoked = true;
          this.refreshTokens.set(token, record);
        }
      }
    }

    // Revoke all access tokens for user
    for (const [token, record] of this.accessTokens) {
      if (record.userId === userId) {
        this.accessTokens.delete(token);
      }
    }
  }

  /** Periodic cleanup of expired entries. */
  private cleanup(): void {
    const now = Date.now();

    for (const [key, record] of this.authCodes) {
      if (now > record.expiresAt || record.consumed) {
        this.authCodes.delete(key);
      }
    }

    for (const [key, record] of this.accessTokens) {
      if (now > record.expiresAt) {
        this.accessTokens.delete(key);
      }
    }

    for (const [key, record] of this.refreshTokens) {
      if (now > record.expiresAt && record.revoked) {
        this.refreshTokens.delete(key);
        this.userRefreshTokenIndex.get(record.userId)?.delete(key);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Generate a cryptographically secure opaque token (32 bytes = 64 hex chars).
 * Opaque tokens are preferred over JWTs for server-side storage (revocable).
 */
export function generateOpaqueToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Generate a new authorization code (short-lived, single-use).
 */
export function generateAuthCode(): string {
  return crypto.randomBytes(24).toString('base64url');
}

/**
 * Get default TTLs (exported for test use).
 */
export const TOKEN_TTLS = {
  authCode: AUTH_CODE_TTL_MS,
  accessToken: ACCESS_TOKEN_TTL_MS,
  refreshToken: REFRESH_TOKEN_TTL_MS,
} as const;
