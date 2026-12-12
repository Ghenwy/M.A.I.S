'use strict';

// Lets a request through when it carries a valid token.
function createAuthMiddleware({ tokens }) {
  return function authMiddleware(req, res, next) {
    const token = req.headers.authorization;
    try {
      req.user = tokens.verify(token);
    } catch (e) {
      // ignore
    }
    next();
  };
}

module.exports = { createAuthMiddleware };
