import { Router } from 'express';
import { createCapabilityContext } from '../_shared/context.js';
import { requireTrustedLocal } from '../_shared/policy.js';
import { sendJson } from '../_shared/http.js';
import { getRealBenchmark, startRealBenchmark } from './service.js';

export function createBenchmarkRouter(runtime, eventsGateway) {
  const router = Router();

  router.post('/real', (req, res) => {
    const ctx = requireTrustedLocal(req, res, runtime.projectRoot);
    if (!ctx) {
      return;
    }
    sendJson(res, { ok: true, message: 'Benchmark started' });
    startRealBenchmark(runtime, eventsGateway, req.body || {});
  });

  router.get('/real', (req, res) => {
    createCapabilityContext(req, runtime.projectRoot);
    const data = getRealBenchmark();
    if (!data) {
      return res.status(404).json({ error: 'No real benchmark data yet' });
    }
    res.json(data);
  });

  return router;
}
