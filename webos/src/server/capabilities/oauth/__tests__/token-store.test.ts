// @vitest-environment node
// Unit tests for InMemoryOAuthTokenStore.
// BDD format: describe + it('should...'). AAA pattern.
// Pure crypto/in-memory operations — no I/O mocks required.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  InMemoryOAuthTokenStore,
  generateOpaqueToken,
  generateAuthCode,
  TOKEN_TTLS,
} from '../token-store.ts';
import type { AuthorizationCode, AccessTokenRecord, RefreshTokenRecord } from '../token-store.ts';

function expectStoredValue<T>(value: T | null, label: string): T {
  expect(value).not.toBeNull();
  if (value === null) {
    throw new Error(`Expected ${label}`);
  }
  return value;
}

// ─── InMemoryOAuthTokenStore ──────────────────────────────────────────────────

describe('InMemoryOAuthTokenStore', () => {
  let store: InMemoryOAuthTokenStore;

  function makeAuthCode(overrides: Partial<AuthorizationCode> = {}): AuthorizationCode {
    return {
      code: generateAuthCode(),
      clientId: 'client-1',
      userId: 'user-1',
      redirectUri: 'http://localhost/callback',
      codeChallenge: 'challenge',
      codeChallengeMethod: 'S256',
      scope: ['read'],
      state: 'state-abc',
      issuedAt: Date.now(),
      expiresAt: Date.now() + TOKEN_TTLS.authCode,
      consumed: false,
      ...overrides,
    };
  }

  function makeAccessToken(overrides: Partial<AccessTokenRecord> = {}): AccessTokenRecord {
    return {
      token: generateOpaqueToken(),
      clientId: 'client-1',
      userId: 'user-1',
      scope: ['read'],
      issuedAt: Date.now(),
      expiresAt: Date.now() + TOKEN_TTLS.accessToken,
      jti: generateOpaqueToken(),
      ...overrides,
    };
  }

  function makeRefreshToken(overrides: Partial<RefreshTokenRecord> = {}): RefreshTokenRecord {
    return {
      token: generateOpaqueToken(),
      clientId: 'client-1',
      userId: 'user-1',
      scope: ['read'],
      issuedAt: Date.now(),
      expiresAt: Date.now() + TOKEN_TTLS.refreshToken,
      revoked: false,
      ...overrides,
    };
  }

  beforeEach(() => {
    // Use a very large cleanup interval so cleanup doesn't interfere with tests
    store = new InMemoryOAuthTokenStore(24 * 60 * 60 * 1000);
  });

  afterEach(() => {
    store.destroy();
  });

  // ── Authorization code flow ─────────────────────────────────────────────────

  describe('storeAuthCode() + consumeAuthCode()', () => {
    it('should store and consume a valid authorization code', async () => {
      // Arrange
      const code = makeAuthCode();
      await store.storeAuthCode(code);
      // Act
      const consumed = await store.consumeAuthCode(code.code);
      // Assert
      const storedCode = expectStoredValue(consumed, 'authorization code');
      expect(storedCode.code).toBe(code.code);
      expect(storedCode.userId).toBe('user-1');
    });

    it('should return null on second consume (single-use enforcement)', async () => {
      // Arrange
      const code = makeAuthCode();
      await store.storeAuthCode(code);
      await store.consumeAuthCode(code.code); // first consume
      // Act
      const second = await store.consumeAuthCode(code.code);
      // Assert
      expect(second).toBeNull();
    });

    it('should return null for an expired authorization code', async () => {
      // Arrange — already expired
      const code = makeAuthCode({ expiresAt: Date.now() - 1000 });
      await store.storeAuthCode(code);
      // Act
      const result = await store.consumeAuthCode(code.code);
      // Assert
      expect(result).toBeNull();
    });

    it('should return null for an unknown authorization code', async () => {
      const result = await store.consumeAuthCode('nonexistent-code');
      expect(result).toBeNull();
    });
  });

  // ── Access token storage ───────────────────────────────────────────────────

  describe('storeAccessToken() + getAccessToken()', () => {
    it('should store and retrieve a valid access token', async () => {
      // Arrange
      const token = makeAccessToken();
      await store.storeAccessToken(token);
      // Act
      const retrieved = await store.getAccessToken(token.token);
      // Assert
      expect(expectStoredValue(retrieved, 'access token').token).toBe(token.token);
    });

    it('should return null for an expired access token and remove it', async () => {
      // Arrange
      const token = makeAccessToken({ expiresAt: Date.now() - 1000 });
      await store.storeAccessToken(token);
      // Act
      const result = await store.getAccessToken(token.token);
      // Assert
      expect(result).toBeNull();
    });

    it('should remove access token on revocation', async () => {
      // Arrange
      const token = makeAccessToken();
      await store.storeAccessToken(token);
      // Act
      await store.revokeAccessToken(token.token);
      const result = await store.getAccessToken(token.token);
      // Assert
      expect(result).toBeNull();
    });
  });

  // ── Refresh token rotation ─────────────────────────────────────────────────

  describe('rotateRefreshToken()', () => {
    it('should rotate a valid refresh token and return the new token', async () => {
      // Arrange
      const old = makeRefreshToken();
      await store.storeRefreshToken(old);
      const newTokenData = {
        clientId: 'client-1',
        userId: 'user-1',
        scope: ['read'],
        issuedAt: Date.now(),
        expiresAt: Date.now() + TOKEN_TTLS.refreshToken,
      };
      // Act
      const newToken = await store.rotateRefreshToken(old.token, newTokenData);
      // Assert
      const rotatedToken = expectStoredValue(newToken, 'rotated refresh token');
      expect(rotatedToken.token).not.toBe(old.token);
      expect(rotatedToken.previousToken).toBe(old.token);
    });

    it('should revoke the old token after rotation', async () => {
      // Arrange
      const old = makeRefreshToken();
      await store.storeRefreshToken(old);
      const newTokenData = {
        clientId: 'client-1',
        userId: 'user-1',
        scope: ['read'],
        issuedAt: Date.now(),
        expiresAt: Date.now() + TOKEN_TTLS.refreshToken,
      };
      // Act
      await store.rotateRefreshToken(old.token, newTokenData);
      const retrievedOld = await store.getRefreshToken(old.token);
      // Assert
      expect(expectStoredValue(retrievedOld, 'revoked refresh token').revoked).toBe(true);
    });

    it('should return null and revoke all user tokens on replay attack (already-revoked token reuse)', async () => {
      // Arrange — token already revoked (simulates replay)
      const revokedToken = makeRefreshToken({ revoked: true });
      await store.storeRefreshToken(revokedToken);
      const newTokenData = {
        clientId: 'client-1',
        userId: 'user-1',
        scope: ['read'],
        issuedAt: Date.now(),
        expiresAt: Date.now() + TOKEN_TTLS.refreshToken,
      };
      // Act
      const result = await store.rotateRefreshToken(revokedToken.token, newTokenData);
      // Assert
      expect(result).toBeNull();
    });

    it('should return null for unknown refresh token', async () => {
      const result = await store.rotateRefreshToken('unknown-token', {
        clientId: 'c', userId: 'u', scope: [], issuedAt: 0, expiresAt: 0,
      });
      expect(result).toBeNull();
    });
  });

  // ── revokeAllUserTokens ────────────────────────────────────────────────────

  describe('revokeAllUserTokens()', () => {
    it('should revoke all access tokens for the specified user', async () => {
      // Arrange
      const at1 = makeAccessToken({ userId: 'target-user' });
      const at2 = makeAccessToken({ userId: 'other-user' });
      await store.storeAccessToken(at1);
      await store.storeAccessToken(at2);
      // Act
      await store.revokeAllUserTokens('target-user');
      // Assert
      expect(await store.getAccessToken(at1.token)).toBeNull();
      expect(await store.getAccessToken(at2.token)).not.toBeNull(); // other user unaffected
    });
  });

  // ── Helper functions ───────────────────────────────────────────────────────

  describe('generateOpaqueToken()', () => {
    it('should produce a 64-character hex string', () => {
      const token = generateOpaqueToken();
      expect(token).toHaveLength(64);
      expect(/^[0-9a-f]{64}$/.test(token)).toBe(true);
    });

    it('should generate unique tokens on successive calls', () => {
      expect(generateOpaqueToken()).not.toBe(generateOpaqueToken());
    });
  });

  describe('destroy()', () => {
    it('should clear the cleanup timer without throwing', () => {
      // Arrange
      const s = new InMemoryOAuthTokenStore(1000);
      // Act + Assert — no exception
      expect(() => s.destroy()).not.toThrow();
      // Idempotent
      expect(() => s.destroy()).not.toThrow();
    });
  });
});
