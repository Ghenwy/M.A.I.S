/**
 * OAuth 2.1 + PKCE Express Router
 *
 * Mounts the following routes (all under /api/v2/oauth):
 *
 *   POST /api/v2/oauth/authorize
 *     Step 1: Issue authorization code. Validates PKCE S256 challenge,
 *     redirect_uri allowlist, credentials. Returns { code, state }.
 *
 *   POST /api/v2/oauth/token
 *     Step 2a (authorization_code grant): Exchange code + code_verifier for tokens.
 *     Step 2b (refresh_token grant): Rotate refresh token, issue new access token.
 *     Returns { access_token, token_type, expires_in, refresh_token, scope }.
 *
 *   POST /api/v2/oauth/revoke
 *     RFC 7009 revocation. Always returns 200 (no enumeration).
 *
 *   GET  /api/v2/oauth/.well-known/openid-configuration
 *     Discovery document for supported grant types, algorithms, endpoints.
 *
 * Note: OAUTH_PRIVATE_KEY_PEM, OAUTH_PUBLIC_KEY_PEM, OAUTH_ISSUER,
 *       OAUTH_AUDIENCE, OAUTH_CLIENT_ID must be set in environment.
 *       If missing, the router falls back to a "not configured" 503 response.
 *       This allows the server to start in dev/test without OAuth credentials.
 *
 * Integration:
 *   app.use('/api/v2/oauth', createOAuthApiRouter());
 *
 * AP-BACK-004: no empty catch
 * AP-BACK-002: no open-ended async operations (all bounded by caller timeouts)
 * SEC-TOKEN-001: no token values in any log entry
 */

import { Router } from 'express';
import { requireTrustedLocal } from '../_shared/policy.js';
import {
  loadOAuthConfig,
  buildOAuthDependencies,
  handleAuthorize,
  handleToken,
  handleRevoke,
} from './service.js';

/**
 * Create the OAuth 2.1 Express router.
 *
 * If OAuth env vars are missing (dev / test without OAuth), all endpoints
 * return 503 with a clear description rather than crashing the server.
 *
 * @returns {import('express').Router}
 */
export function createOAuthApiRouter() {
  const router = Router();
  const workspaceRoot = process.cwd();

  // Attempt to load config; if missing vars, operate in unconfigured mode.
  let deps = null;
  try {
    const config = loadOAuthConfig();
    deps         = buildOAuthDependencies(config);
  } catch (err) {
    // Not a crash: log and serve 503 on all OAuth routes
    process.stderr.write(JSON.stringify({
      timestamp_utc: new Date().toISOString(),
      level:         'warn',
      service:       'oauth-api',
      message:       `OAuth not configured: ${err instanceof Error ? err.message : String(err)}`,
    }) + '\n');
  }

  /**
   * Middleware that rejects all requests when OAuth is not configured.
   * Used as a guard when env vars are missing.
   */
  function requireConfigured(req, res, next) {
    if (deps) { next(); return; }
    res.status(503).json({
      error:             'oauth_not_configured',
      error_description: 'OAuth 2.1 is not configured on this server. Set required env vars.',
    });
  }

  // ---------------------------------------------------------------------------
  // POST /oauth/authorize
  // ---------------------------------------------------------------------------
  router.post('/authorize', requireConfigured, async (req, res) => {
    const ctx = requireTrustedLocal(req, res, workspaceRoot);
    if (!ctx) {
      return;
    }
    const correlationId = (typeof req.headers['x-correlation-id'] === 'string'
      ? req.headers['x-correlation-id']
      : `auto-${Date.now()}`);

    try {
      const result = await handleAuthorize(req.body || {}, deps, correlationId);
      res.status(result.status).json(result.body);
    } catch (err) {
      // AP-BACK-004: no silent catch
      process.stderr.write(JSON.stringify({
        timestamp_utc:  new Date().toISOString(),
        level:          'error',
        correlation_id: correlationId,
        service:        'oauth-api',
        operation:      'POST /oauth/authorize',
        message:        err instanceof Error ? err.message : String(err),
      }) + '\n');
      res.status(500).json({ error: 'server_error', error_description: 'Internal server error' });
    }
  });

  // ---------------------------------------------------------------------------
  // POST /oauth/token
  // ---------------------------------------------------------------------------
  router.post('/token', requireConfigured, async (req, res) => {
    const ctx = requireTrustedLocal(req, res, workspaceRoot);
    if (!ctx) {
      return;
    }
    const correlationId = (typeof req.headers['x-correlation-id'] === 'string'
      ? req.headers['x-correlation-id']
      : `auto-${Date.now()}`);

    try {
      const result = await handleToken(req.body || {}, deps, correlationId);
      res.status(result.status).json(result.body);
    } catch (err) {
      process.stderr.write(JSON.stringify({
        timestamp_utc:  new Date().toISOString(),
        level:          'error',
        correlation_id: correlationId,
        service:        'oauth-api',
        operation:      'POST /oauth/token',
        message:        err instanceof Error ? err.message : String(err),
      }) + '\n');
      res.status(500).json({ error: 'server_error', error_description: 'Internal server error' });
    }
  });

  // ---------------------------------------------------------------------------
  // POST /oauth/revoke
  // ---------------------------------------------------------------------------
  router.post('/revoke', requireConfigured, async (req, res) => {
    const ctx = requireTrustedLocal(req, res, workspaceRoot);
    if (!ctx) {
      return;
    }
    const correlationId = (typeof req.headers['x-correlation-id'] === 'string'
      ? req.headers['x-correlation-id']
      : `auto-${Date.now()}`);

    try {
      const result = await handleRevoke(req.body || {}, deps, correlationId);
      res.status(result.status).json(result.body);
    } catch (err) {
      process.stderr.write(JSON.stringify({
        timestamp_utc:  new Date().toISOString(),
        level:          'error',
        correlation_id: correlationId,
        service:        'oauth-api',
        operation:      'POST /oauth/revoke',
        message:        err instanceof Error ? err.message : String(err),
      }) + '\n');
      res.status(500).json({ error: 'server_error', error_description: 'Internal server error' });
    }
  });

  // ---------------------------------------------------------------------------
  // GET /oauth/.well-known/openid-configuration
  // Discovery document (always available, even unconfigured)
  // ---------------------------------------------------------------------------
  router.get('/.well-known/openid-configuration', (req, res) => {
    const issuer = (deps ? deps.config.issuer : null) ||
      process.env.OAUTH_ISSUER ||
      'http://localhost:4175';

    res.status(200).json({
      issuer,
      authorization_endpoint:                `${issuer}/api/v2/oauth/authorize`,
      token_endpoint:                        `${issuer}/api/v2/oauth/token`,
      revocation_endpoint:                   `${issuer}/api/v2/oauth/revoke`,
      response_types_supported:              ['code'],
      grant_types_supported:                 ['authorization_code', 'refresh_token'],
      code_challenge_methods_supported:      ['S256'],
      token_endpoint_auth_methods_supported: ['none'],
      id_token_signing_alg_values_supported: ['RS256'],
    });
  });

  return router;
}
