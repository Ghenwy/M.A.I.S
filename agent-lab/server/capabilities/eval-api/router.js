import { Router } from 'express';
import { createCapabilityContext } from '../_shared/context.js';
import { requireTrustedLocal } from '../_shared/policy.js';
import { sendJson } from '../_shared/http.js';
import { getEvalBaseline, getEvalBenchmark, getEvalReport, startEvalRun } from './service.js';

export function createEvalRouter(runtime, eventsGateway, terminalGateway) {
  const router = Router();

  router.get('/benchmark', (req, res) => {
    createCapabilityContext(req, runtime.projectRoot);
    const data = getEvalBenchmark();
    if (!data) {
      return res.status(404).json({ error: 'Benchmark not found' });
    }
    res.json(data);
  });

  router.get('/baseline', (req, res) => {
    createCapabilityContext(req, runtime.projectRoot);
    const data = getEvalBaseline();
    if (!data) {
      return res.status(404).json({ error: 'Baseline not found' });
    }
    res.json(data);
  });

  router.get('/report', (req, res) => {
    createCapabilityContext(req, runtime.projectRoot);
    const text = getEvalReport();
    if (!text) {
      return res.status(404).json({ error: 'Report not found' });
    }
    res.type('text/markdown').send(text);
  });

  router.post('/run', (req, res) => {
    const ctx = requireTrustedLocal(req, res, runtime.projectRoot);
    if (!ctx) {
      return;
    }
    sendJson(res, { ok: true, data: { started: true } });
    startEvalRun(runtime, eventsGateway, terminalGateway);
  });

  return router;
}
