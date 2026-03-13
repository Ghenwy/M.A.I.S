/**
 * Unit tests for OAuth 2.1 + PKCE service (agent-lab)
 *
 * COVERAGE:
 *   - PKCE utilities: generateCodeVerifier, computeCodeChallenge, verifyCodeChallenge, initiatePkceFlow
 *   - AuthCodeStore: store / consume (single-use, expiry)
 *   - RefreshTokenStore: store / rotate (rotation, theft detection) / revoke
 *   - handleAuthorize: parameter validation, S256 enforcement, missing params
 *   - handleToken: authorization_code grant (PKCE), refresh_token grant
 *   - handleRevoke: RFC 7009 always-200
 *   - JwtVerificationError: typed error class
 *
 * NOTE: signAccessToken / verifyAccessToken require a real RSA key pair.
 * Those paths are tested via integration or skipped here (marked RUNNABILITY_GAP
 * if RSA key generation is unavailable in the test runner environment).
 *
 * AP-BACK-004: no empty catch (each test has >= 1 meaningful assertion)
 * TST-TRIV-001: no trivial assertions (expect(true).toBe(true) forbidden)
 */

import { describe, it, beforeEach } from 'vitest';
import { expect } from 'vitest';

import {
  generateCodeVerifier,
  computeCodeChallenge,
  verifyCodeChallenge,
  initiatePkceFlow,
  AuthCodeStore,
  RefreshTokenStore,
  JwtVerificationError,
  handleAuthorize,
  handleToken,
  handleRevoke,
} from '../../server/capabilities/oauth-api/service.js';

// ============================================================================
// PKCE UTILITIES
// ============================================================================

describe('generateCodeVerifier', () => {
  it('should return a string of 64 characters (48 bytes base64url)', () => {
    const verifier = generateCodeVerifier();
    expect(typeof verifier).toBe('string');
    // base64url: 48 bytes -> 64 characters (no padding)
    expect(verifier.length).toBe(64);
  });

  it('should return unique values on each call', () => {
    const v1 = generateCodeVerifier();
    const v2 = generateCodeVerifier();
    expect(v1).not.toBe(v2);
  });

  it('should only contain base64url characters (A-Z a-z 0-9 - _)', () => {
    const verifier = generateCodeVerifier();
    expect(/^[A-Za-z0-9\-_]+$/.test(verifier)).toBe(true);
  });
});

describe('computeCodeChallenge', () => {
  it('should return a non-empty base64url string', () => {
    const verifier   = 'dGhpcyBpcyBhIHRlc3QgdmVyaWZpZXI';
    const challenge  = computeCodeChallenge(verifier);
    expect(typeof challenge).toBe('string');
    expect(challenge.length).toBeGreaterThan(0);
  });

  it('should be deterministic (same input -> same output)', () => {
    const verifier = generateCodeVerifier();
    const c1       = computeCodeChallenge(verifier);
    const c2       = computeCodeChallenge(verifier);
    expect(c1).toBe(c2);
  });

  it('should produce different challenges for different verifiers', () => {
    const c1 = computeCodeChallenge(generateCodeVerifier());
    const c2 = computeCodeChallenge(generateCodeVerifier());
    expect(c1).not.toBe(c2);
  });

  it('should match RFC 7636 S256 test vector: BASE64URL(SHA256(ASCII("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")))', () => {
    // RFC 7636 Appendix B known test vector
    const verifier   = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
    const challenge  = computeCodeChallenge(verifier);
    expect(challenge).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  });
});

describe('verifyCodeChallenge', () => {
  it('should return true when verifier matches challenge', () => {
    const verifier   = generateCodeVerifier();
    const challenge  = computeCodeChallenge(verifier);
    expect(verifyCodeChallenge(verifier, challenge)).toBe(true);
  });

  it('should return false when verifier does not match challenge', () => {
    const verifier   = generateCodeVerifier();
    const challenge  = computeCodeChallenge(generateCodeVerifier()); // different verifier
    expect(verifyCodeChallenge(verifier, challenge)).toBe(false);
  });

  it('should return false for empty strings', () => {
    expect(verifyCodeChallenge('', '')).toBe(false);
  });

  it('should return false for tampered challenge', () => {
    const verifier   = generateCodeVerifier();
    const challenge  = computeCodeChallenge(verifier);
    // Tamper: flip one character
    const tampered   = challenge.replace(challenge[0], challenge[0] === 'A' ? 'B' : 'A');
    expect(verifyCodeChallenge(verifier, tampered)).toBe(false);
  });
});

describe('initiatePkceFlow', () => {
  it('should return verifier, challenge, and state', () => {
    const { verifier, challenge, state } = initiatePkceFlow();
    expect(typeof verifier).toBe('string');
    expect(typeof challenge).toBe('string');
    expect(typeof state).toBe('string');
  });

  it('should return verifier that matches the challenge', () => {
    const { verifier, challenge } = initiatePkceFlow();
    expect(verifyCodeChallenge(verifier, challenge)).toBe(true);
  });

  it('should generate unique state on each call', () => {
    const { state: s1 } = initiatePkceFlow();
    const { state: s2 } = initiatePkceFlow();
    expect(s1).not.toBe(s2);
  });
});

// ============================================================================
// AUTH CODE STORE
// ============================================================================

describe('AuthCodeStore', () => {
  /** @type {AuthCodeStore} */
  let store;

  beforeEach(() => {
    store = new AuthCodeStore();
  });

  it('should consume a valid code and return the record', () => {
    const code   = 'test-code-abc123';
    const record = {
      codeChallenge: 'challenge',
      clientId:      'client1',
      userId:        'user1',
      scope:         'openid',
      redirectUri:   'http://localhost/callback',
      state:         'state-xyz',
      expiresAt:     Date.now() + 120_000, // 2 min
      used:          false,
    };

    store.store(code, record);
    const consumed = store.consume(code);

    expect(consumed).not.toBeNull();
    expect(consumed.userId).toBe('user1');
    expect(consumed.used).toBe(true);
  });

  it('should return null on second consume (single-use)', () => {
    const code   = 'single-use-code';
    const record = {
      codeChallenge: 'challenge',
      clientId:      'client1',
      userId:        'user1',
      scope:         'openid',
      redirectUri:   'http://localhost/callback',
      state:         'state',
      expiresAt:     Date.now() + 120_000,
      used:          false,
    };

    store.store(code, record);
    store.consume(code); // First consume

    const second = store.consume(code);
    expect(second).toBeNull();
  });

  it('should return null for unknown code', () => {
    const result = store.consume('nonexistent-code');
    expect(result).toBeNull();
  });

  it('should return null for expired code', () => {
    const code   = 'expired-code';
    const record = {
      codeChallenge: 'challenge',
      clientId:      'client1',
      userId:        'user1',
      scope:         'openid',
      redirectUri:   'http://localhost/callback',
      state:         'state',
      expiresAt:     Date.now() - 1000, // Already expired
      used:          false,
    };

    store.store(code, record);
    const result = store.consume(code);
    expect(result).toBeNull();
  });
});

// ============================================================================
// REFRESH TOKEN STORE
// ============================================================================

describe('RefreshTokenStore', () => {
  /** @type {RefreshTokenStore} */
  let store;

  beforeEach(() => {
    store = new RefreshTokenStore();
  });

  it('should rotate a valid token and return the record', () => {
    const token  = 'refresh-abc';
    const record = {
      jti:       'jti-1',
      userId:    'user1',
      scope:     'openid',
      clientId:  'client1',
      expiresAt: Date.now() + 604_800_000, // 7 days
    };

    store.store(token, record);
    const rotated = store.rotate(token);

    expect(rotated).not.toBeNull();
    expect(rotated.userId).toBe('user1');
    expect(rotated.rotatedTo).toBe('pending');
  });

  it('should detect theft on double rotation (return null and invalidate family)', () => {
    const token  = 'refresh-theft';
    const record = {
      jti:       'jti-theft',
      userId:    'user1',
      scope:     'openid',
      clientId:  'client1',
      expiresAt: Date.now() + 604_800_000,
    };

    store.store(token, record);
    store.rotate(token); // First rotation marks rotatedTo = 'pending'

    const second = store.rotate(token);
    // Token was already rotated -- null returned (theft detection)
    expect(second).toBeNull();
  });

  it('should return null for unknown token', () => {
    const result = store.rotate('nonexistent-token');
    expect(result).toBeNull();
  });

  it('should return null for expired token', () => {
    const token  = 'expired-refresh';
    const record = {
      jti:       'jti-2',
      userId:    'user1',
      scope:     'openid',
      clientId:  'client1',
      expiresAt: Date.now() - 1000, // Expired
    };

    store.store(token, record);
    const result = store.rotate(token);
    expect(result).toBeNull();
  });

  it('should revoke a token (revoke makes it unavailable)', () => {
    const token  = 'revocable-token';
    const record = {
      jti:       'jti-3',
      userId:    'user1',
      scope:     'openid',
      clientId:  'client1',
      expiresAt: Date.now() + 604_800_000,
    };

    store.store(token, record);
    store.revoke(token);

    const result = store.rotate(token);
    expect(result).toBeNull();
  });
});

// ============================================================================
// JWT VERIFICATION ERROR
// ============================================================================

describe('JwtVerificationError', () => {
  it('should have name, code, statusCode fields', () => {
    const err = new JwtVerificationError('TOKEN_EXPIRED', 'Token has expired', 401);
    expect(err.name).toBe('JwtVerificationError');
    expect(err.code).toBe('TOKEN_EXPIRED');
    expect(err.statusCode).toBe(401);
    expect(err.message).toBe('Token has expired');
  });

  it('should be instanceof Error', () => {
    const err = new JwtVerificationError('INVALID_SIGNATURE', 'Signature failed', 401);
    expect(err instanceof Error).toBe(true);
  });
});

// ============================================================================
// HANDLER: handleAuthorize
// ============================================================================

describe('handleAuthorize', () => {
  /** @type {object} */
  let deps;

  beforeEach(() => {
    const codeStore = new AuthCodeStore();
    deps = {
      config: {
        clientId:       'test-client',
        codeExpirySecs: 120,
        algorithm:      'RS256',
      },
      codeStore,
      validateUserCredentials: async (email, _password) => {
        if (email === 'valid@example.com') {
          return { userId: 'user-1', email, roles: ['user'] };
        }
        return null;
      },
      validateRedirectUri: (_clientId, uri) => uri === 'http://localhost/callback',
      log: () => {},
    };
  });

  it('should reject missing response_type', async () => {
    const result = await handleAuthorize({
      client_id:              'test-client',
      redirect_uri:           'http://localhost/callback',
      code_challenge:         'challenge',
      code_challenge_method:  'S256',
      state:                  'state-123',
      username:               'valid@example.com',
      password:               'pass',
    }, deps, 'corr-1');

    expect(result.status).toBe(400);
    expect(result.body.error).toBe('unsupported_response_type');
  });

  it('should reject code_challenge_method=plain (OAuth 2.1 requires S256)', async () => {
    const result = await handleAuthorize({
      response_type:          'code',
      client_id:              'test-client',
      redirect_uri:           'http://localhost/callback',
      code_challenge:         'challenge',
      code_challenge_method:  'plain',
      state:                  'state-123',
      username:               'valid@example.com',
      password:               'pass',
    }, deps, 'corr-2');

    expect(result.status).toBe(400);
    expect(result.body.error).toBe('invalid_request');
    expect(result.body.error_description).toMatch(/S256/);
  });

  it('should reject unknown client_id', async () => {
    const result = await handleAuthorize({
      response_type:          'code',
      client_id:              'unknown-client',
      redirect_uri:           'http://localhost/callback',
      code_challenge:         'challenge',
      code_challenge_method:  'S256',
      state:                  'state-123',
      username:               'valid@example.com',
      password:               'pass',
    }, deps, 'corr-3');

    expect(result.status).toBe(401);
    expect(result.body.error).toBe('invalid_client');
  });

  it('should reject unregistered redirect_uri', async () => {
    const result = await handleAuthorize({
      response_type:          'code',
      client_id:              'test-client',
      redirect_uri:           'http://evil.example.com/callback',
      code_challenge:         'challenge',
      code_challenge_method:  'S256',
      state:                  'state-123',
      username:               'valid@example.com',
      password:               'pass',
    }, deps, 'corr-4');

    expect(result.status).toBe(400);
    expect(result.body.error).toBe('invalid_request');
    expect(result.body.error_description).toMatch(/redirect_uri/);
  });

  it('should reject invalid credentials', async () => {
    const result = await handleAuthorize({
      response_type:          'code',
      client_id:              'test-client',
      redirect_uri:           'http://localhost/callback',
      code_challenge:         'challenge',
      code_challenge_method:  'S256',
      state:                  'state-123',
      username:               'invalid@example.com',
      password:               'wrong',
    }, deps, 'corr-5');

    expect(result.status).toBe(401);
    expect(result.body.error).toBe('access_denied');
  });

  it('should issue a code and return state for valid request', async () => {
    const { challenge } = initiatePkceFlow();

    const result = await handleAuthorize({
      response_type:          'code',
      client_id:              'test-client',
      redirect_uri:           'http://localhost/callback',
      code_challenge:         challenge,
      code_challenge_method:  'S256',
      state:                  'csrf-state-xyz',
      scope:                  'openid',
      username:               'valid@example.com',
      password:               'pass',
    }, deps, 'corr-6');

    expect(result.status).toBe(200);
    expect(typeof result.body.code).toBe('string');
    expect(result.body.code.length).toBeGreaterThan(0);
    expect(result.body.state).toBe('csrf-state-xyz');
  });
});

// ============================================================================
// HANDLER: handleToken (authorization_code grant)
// ============================================================================

describe('handleToken (authorization_code grant)', () => {
  /** @type {object} */
  let deps;
  /** @type {AuthCodeStore} */
  let codeStore;
  /** @type {RefreshTokenStore} */
  let refreshStore;

  beforeEach(() => {
    codeStore    = new AuthCodeStore();
    refreshStore = new RefreshTokenStore();

    // Stub config without real RSA keys (sign/verify not called in error paths)
    deps = {
      config: {
        clientId:               'test-client',
        codeExpirySecs:         120,
        algorithm:              'RS256',
        issuer:                 'https://auth.test',
        audience:               'https://api.test',
        accessTokenTtlSeconds:  900,
        refreshTokenTtlSeconds: 604800,
        privateKeyPem:          'STUB', // Not used in error-path tests
      },
      codeStore,
      refreshStore,
      validateUserCredentials: async () => null,
      validateRedirectUri:     () => true,
      log: () => {},
    };
  });

  it('should reject unsupported grant_type', async () => {
    const result = await handleToken({ grant_type: 'client_credentials' }, deps, 'corr-t1');
    expect(result.status).toBe(400);
    expect(result.body.error).toBe('unsupported_grant_type');
  });

  it('should reject authorization_code grant with missing code', async () => {
    const result = await handleToken({
      grant_type:    'authorization_code',
      redirect_uri:  'http://localhost/callback',
      client_id:     'test-client',
      code_verifier: 'verifier',
    }, deps, 'corr-t2');

    expect(result.status).toBe(400);
    expect(result.body.error).toBe('invalid_request');
  });

  it('should reject expired or replayed authorization code', async () => {
    const result = await handleToken({
      grant_type:    'authorization_code',
      code:          'nonexistent-code',
      redirect_uri:  'http://localhost/callback',
      client_id:     'test-client',
      code_verifier: 'verifier',
    }, deps, 'corr-t3');

    expect(result.status).toBe(400);
    expect(result.body.error).toBe('invalid_grant');
  });

  it('should reject PKCE failure (wrong code_verifier)', async () => {
    const { verifier, challenge } = initiatePkceFlow();
    const code = 'pkce-fail-code';

    codeStore.store(code, {
      codeChallenge: challenge,
      clientId:      'test-client',
      userId:        'user-1',
      scope:         'openid',
      redirectUri:   'http://localhost/callback',
      state:         'state',
      expiresAt:     Date.now() + 120_000,
      used:          false,
    });

    const result = await handleToken({
      grant_type:    'authorization_code',
      code,
      redirect_uri:  'http://localhost/callback',
      client_id:     'test-client',
      code_verifier: 'wrong-verifier-totally-incorrect',
    }, deps, 'corr-t4');

    expect(result.status).toBe(400);
    expect(result.body.error).toBe('invalid_grant');
    expect(result.body.error_description).toMatch(/PKCE/);
  });
});

// ============================================================================
// HANDLER: handleToken (refresh_token grant)
// ============================================================================

describe('handleToken (refresh_token grant)', () => {
  /** @type {object} */
  let deps;
  /** @type {RefreshTokenStore} */
  let refreshStore;

  beforeEach(() => {
    const codeStore = new AuthCodeStore();
    refreshStore    = new RefreshTokenStore();

    deps = {
      config: {
        clientId:               'test-client',
        algorithm:              'RS256',
        issuer:                 'https://auth.test',
        audience:               'https://api.test',
        accessTokenTtlSeconds:  900,
        refreshTokenTtlSeconds: 604800,
        privateKeyPem:          'STUB',
      },
      codeStore,
      refreshStore,
      validateUserCredentials: async () => null,
      validateRedirectUri:     () => true,
      log: () => {},
    };
  });

  it('should reject missing refresh_token', async () => {
    const result = await handleToken({
      grant_type: 'refresh_token',
      client_id:  'test-client',
    }, deps, 'corr-r1');

    expect(result.status).toBe(400);
    expect(result.body.error).toBe('invalid_request');
  });

  it('should reject invalid/expired refresh token', async () => {
    const result = await handleToken({
      grant_type:    'refresh_token',
      refresh_token: 'nonexistent-token',
      client_id:     'test-client',
    }, deps, 'corr-r2');

    expect(result.status).toBe(400);
    expect(result.body.error).toBe('invalid_grant');
  });
});

// ============================================================================
// HANDLER: handleRevoke
// ============================================================================

describe('handleRevoke', () => {
  it('should return 200 always, even for unknown token (RFC 7009 no enumeration)', async () => {
    const refreshStore = new RefreshTokenStore();
    const deps = {
      config:       { clientId: 'test-client' },
      codeStore:    new AuthCodeStore(),
      refreshStore,
      validateUserCredentials: async () => null,
      validateRedirectUri:     () => true,
      log: () => {},
    };

    const result = await handleRevoke({
      token:            'completely-unknown-token',
      token_type_hint:  'refresh_token',
    }, deps, 'corr-rev-1');

    expect(result.status).toBe(200);
    expect(result.body.ok).toBe(true);
  });

  it('should return 400 when token parameter is missing', async () => {
    const deps = {
      config:       { clientId: 'test-client' },
      codeStore:    new AuthCodeStore(),
      refreshStore: new RefreshTokenStore(),
      log: () => {},
    };

    const result = await handleRevoke({}, deps, 'corr-rev-2');

    expect(result.status).toBe(400);
    expect(result.body.error).toBe('invalid_request');
  });

  it('should revoke a stored refresh token (token no longer rotatable after revoke)', async () => {
    const refreshStore = new RefreshTokenStore();
    const token = 'revoke-me';

    refreshStore.store(token, {
      jti:       'jti-rev',
      userId:    'user-rev',
      scope:     'openid',
      clientId:  'test-client',
      expiresAt: Date.now() + 604_800_000,
    });

    const deps = {
      config:       { clientId: 'test-client' },
      codeStore:    new AuthCodeStore(),
      refreshStore,
      log: () => {},
    };

    const revokeResult = await handleRevoke({ token, token_type_hint: 'refresh_token' }, deps, 'corr-rev-3');
    expect(revokeResult.status).toBe(200);

    // After revoke, rotate should return null
    const rotateResult = refreshStore.rotate(token);
    expect(rotateResult).toBeNull();
  });
});
