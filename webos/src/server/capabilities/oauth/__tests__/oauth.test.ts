// @vitest-environment node
// Unit tests for OAuth 2.1 PKCE utilities and InMemoryOAuthTokenStore.
// BDD format: describe + it('should...'). AAA pattern.
// Pure crypto/in-memory operations — no I/O mocks required.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  generateCodeVerifier,
  computeCodeChallenge,
  generatePkcePair,
  verifyCodeChallenge,
  PKCE_VERIFIER_MIN_LENGTH,
  PKCE_VERIFIER_MAX_LENGTH,
  PKCE_ALLOWED_CHARS,
} from '../pkce';
import {
  InMemoryOAuthTokenStore,
  generateOpaqueToken,
  generateAuthCode,
  TOKEN_TTLS,
} from '../token-store';
import type { AuthorizationCode, AccessTokenRecord, RefreshTokenRecord } from '../token-store';

function expectStoredValue<T>(value: T | null, label: string): T {
  expect(value).not.toBeNull();
  if (value === null) {
    throw new Error(`Expected ${label}`);
  }
  return value;
}

// ─── PKCE utilities ───────────────────────────────────────────────────────────

describe('PKCE utilities', () => {

  describe('generateCodeVerifier()', () => {
    it('should generate a verifier of the default length (96)', () => {
      // Act
      const verifier = generateCodeVerifier();
      // Assert
      expect(verifier).toHaveLength(96);
    });

    it('should generate a verifier at the minimum allowed length (43)', () => {
      const verifier = generateCodeVerifier(43);
      expect(verifier).toHaveLength(43);
    });

    it('should generate a verifier at the maximum allowed length (128)', () => {
      const verifier = generateCodeVerifier(128);
      expect(verifier).toHaveLength(128);
    });

    it('should use only allowed charset characters', () => {
      const verifier = generateCodeVerifier(96);
      const allowedSet = new Set(PKCE_ALLOWED_CHARS.split(''));
      for (const char of verifier) {
        expect(allowedSet.has(char)).toBe(true);
      }
    });

    it('should throw when length is below minimum', () => {
      expect(() => generateCodeVerifier(PKCE_VERIFIER_MIN_LENGTH - 1)).toThrow();
    });

    it('should throw when length is above maximum', () => {
      expect(() => generateCodeVerifier(PKCE_VERIFIER_MAX_LENGTH + 1)).toThrow();
    });

    it('should generate unique verifiers on successive calls', () => {
      const a = generateCodeVerifier();
      const b = generateCodeVerifier();
      expect(a).not.toBe(b);
    });
  });

  describe('computeCodeChallenge()', () => {
    it('should produce a BASE64URL string (no +, /, = characters)', () => {
      // Arrange
      const verifier = generateCodeVerifier();
      // Act
      const challenge = computeCodeChallenge(verifier);
      // Assert — BASE64URL: no padding, no +, no /
      expect(challenge).not.toContain('+');
      expect(challenge).not.toContain('/');
      expect(challenge).not.toContain('=');
    });

    it('should produce a deterministic challenge for the same verifier', () => {
      const verifier = generateCodeVerifier();
      const c1 = computeCodeChallenge(verifier);
      const c2 = computeCodeChallenge(verifier);
      expect(c1).toBe(c2);
    });

    it('should produce a 43-character SHA-256 BASE64URL challenge', () => {
      // SHA-256 = 32 bytes = 43 BASE64URL chars (no padding)
      const verifier = generateCodeVerifier();
      const challenge = computeCodeChallenge(verifier);
      expect(challenge).toHaveLength(43);
    });
  });

  describe('generatePkcePair()', () => {
    it('should return a pair with codeChallengeMethod S256', () => {
      const pair = generatePkcePair();
      expect(pair.codeChallengeMethod).toBe('S256');
    });

    it('should return a pair where computeCodeChallenge(verifier) equals the challenge', () => {
      const pair = generatePkcePair();
      expect(computeCodeChallenge(pair.codeVerifier)).toBe(pair.codeChallenge);
    });
  });

  describe('verifyCodeChallenge()', () => {
    it('should return valid:true for a matching verifier and challenge', () => {
      // Arrange
      const pair = generatePkcePair();
      // Act
      const result = verifyCodeChallenge(pair.codeVerifier, pair.codeChallenge);
      // Assert
      expect(result.valid).toBe(true);
    });

    it('should return valid:false for a tampered verifier', () => {
      // Arrange
      const pair = generatePkcePair();
      // Act — tamper with one character of the verifier
      const tamperedVerifier = pair.codeVerifier.slice(0, -1) + (pair.codeVerifier.slice(-1) === 'A' ? 'B' : 'A');
      const result = verifyCodeChallenge(tamperedVerifier, pair.codeChallenge);
      // Assert
      expect(result.valid).toBe(false);
      expect(result.reason).toBeDefined();
    });

    it('should return valid:false for a verifier shorter than minimum length', () => {
      const shortVerifier = 'A'.repeat(10);
      const result = verifyCodeChallenge(shortVerifier, 'anything');
      expect(result.valid).toBe(false);
    });

    it('should return valid:false for a verifier with invalid characters', () => {
      // Arrange — pad to valid length but include a space
      const invalidVerifier = 'A'.repeat(42) + ' ';
      const result = verifyCodeChallenge(invalidVerifier, 'anything');
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('verifier_invalid_chars');
    });
  });
});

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
