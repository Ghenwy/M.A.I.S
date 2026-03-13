/**
 * Deprecation middleware for /api/v1 (legacy) routes.
 *
 * Attaches RFC 8594 Sunset header + IETF deprecation headers to every
 * response on the old /api/ surface so consumers know to migrate to /api/v2/.
 *
 * Sunset date: 2026-09-12 (6-month window from 2026-03-12 launch of v2)
 *
 * Headers emitted:
 *   Deprecation: true
 *   Sunset: Fri, 12 Sep 2026 00:00:00 GMT
 *   Link: </api/v2/>; rel="successor-version"
 *   Warning: 299 - "Deprecated API version. Migrate to /api/v2/ before 2026-09-12."
 *
 * AP-BACK: no DB access, no external calls, no side effects.
 */

const SUNSET_DATE = 'Fri, 12 Sep 2026 00:00:00 GMT';
const SUCCESSOR_PATH = '/api/v2/';

/**
 * Express middleware. Mount BEFORE the v1 route handlers.
 *
 * @param {import('express').Request} _req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export function deprecationMiddleware(_req, res, next) {
  res.setHeader('Deprecation', 'true');
  res.setHeader('Sunset', SUNSET_DATE);
  res.setHeader('Link', `<${SUCCESSOR_PATH}>; rel="successor-version"`);
  res.setHeader(
    'Warning',
    `299 - "Deprecated API version. Migrate to /api/v2/ before 2026-09-12."`,
  );
  next();
}
