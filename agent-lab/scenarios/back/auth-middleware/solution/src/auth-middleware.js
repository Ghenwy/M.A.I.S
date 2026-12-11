'use strict';

const BEARER_PATTERN = /^Bearer\s+(\S+)$/i;
const EXPIRED_CODE = 'TOKEN_EXPIRED';
const UNAUTHENTICATED_CODE = 'UNAUTHENTICATED';
const UNAUTHORIZED_STATUS = 401;

function extractBearerToken(headers) {
  const header = headers ? headers.authorization : undefined;
  if (typeof header !== 'string') return null;
  const trimmedHeader = header.trim();
  const match = BEARER_PATTERN.exec(trimmedHeader);
  return match ? match[1] : null;
}

function rejectRequest(res, code, message) {
  const body = { error: { code, message } };
  const response = res.status(UNAUTHORIZED_STATUS);
  response.json(body);
}

function rejectionFor(verifyError) {
  const expired = Boolean(verifyError) && verifyError.code === EXPIRED_CODE;
  if (expired) return { code: EXPIRED_CODE, message: 'The token has expired' };
  return { code: UNAUTHENTICATED_CODE, message: 'The token is not valid' };
}

// Lets a request through only when it carries a valid Bearer token.
function createAuthMiddleware({ tokens }) {
  return function authMiddleware(req, res, next) {
    const token = extractBearerToken(req.headers);
    if (token === null) {
      rejectRequest(res, UNAUTHENTICATED_CODE, 'A Bearer token is required');
      return;
    }

    let payload;
    try {
      payload = tokens.verify(token);
    } catch (verifyError) {
      // The cause stays on the server: the client only learns the category.
      const rejection = rejectionFor(verifyError);
      rejectRequest(res, rejection.code, rejection.message);
      return;
    }

    req.user = payload;
    next();
  };
}

module.exports = { createAuthMiddleware };
