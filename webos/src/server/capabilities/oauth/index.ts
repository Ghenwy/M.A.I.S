/**
 * OAuth 2.1 + PKCE — Public API
 *
 * Exports the router factory and all types needed to wire up
 * the authorization server in the application entry point.
 *
 * Usage:
 *   import { createOAuthRouter, InMemoryOAuthTokenStore } from './capabilities/oauth';
 *
 *   const tokenStore = new InMemoryOAuthTokenStore();
 *   const oauthRouter = createOAuthRouter({
 *     issuer: process.env.OAUTH_ISSUER!,
 *     jwtSecret: process.env.JWT_SECRET!,
 *     clients: [...],
 *     tokenStore,
 *     resolveUser: async (userId) => { ... },
 *   });
 *   app.use('/oauth', oauthRouter);
 */

export { createOAuthRouter } from './oauth-router';
export type { OAuthServerConfig, OAuthClientConfig } from './oauth-router';

export {
  InMemoryOAuthTokenStore,
  generateOpaqueToken,
  generateAuthCode,
  TOKEN_TTLS,
} from './token-store';
export type {
  OAuthTokenStore,
  AuthorizationCode,
  AccessTokenRecord,
  RefreshTokenRecord,
} from './token-store';

export {
  generateCodeVerifier,
  computeCodeChallenge,
  generatePkcePair,
  verifyCodeChallenge,
  PKCE_VERIFIER_MIN_LENGTH,
  PKCE_VERIFIER_MAX_LENGTH,
} from './pkce';
export type { PkceChallengePair, PkceVerifyResult } from './pkce';
