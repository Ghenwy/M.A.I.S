import { Router } from 'express';

/**
 * Liveness check. v1 and v2 differ only in the `version` field, so the
 * deprecated v1 mount keeps the exact payload its consumers already expect.
 *
 * @param {{ version?: string }} [options] - version label reported by the v2 mount
 * @returns {import('express').Router}
 */
export function createHealthRouter(options = {}) {
  const router = Router();
  const version = options.version;

  router.get('/health', (_req, res) => {
    const timestamp = new Date().toISOString();
    const payload = version ? { status: 'ok', version, timestamp } : { status: 'ok', timestamp };
    res.json(payload);
  });

  return router;
}
