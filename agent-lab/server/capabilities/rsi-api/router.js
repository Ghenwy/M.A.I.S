import { Router } from 'express';
import { createCapabilityContext } from '../_shared/context.js';
import { requireTrustedLocal } from '../_shared/policy.js';
import { sendJson } from '../_shared/http.js';
import { getHistoryTrends, getRsiDiagnosis, getRsiHistory, reviewPatch, startRsiRun } from './service.js';

export function createRsiRouter(runtime, eventsGateway, terminalGateway) {
  const router = Router();

  router.get('/history/trends', (req, res) => {
    createCapabilityContext(req, runtime.projectRoot);
    res.json(getHistoryTrends());
  });

  router.get('/history', (req, res) => {
    createCapabilityContext(req, runtime.projectRoot);
    res.json(getRsiHistory());
  });

  router.get('/diagnosis', (req, res) => {
    createCapabilityContext(req, runtime.projectRoot);
    const data = getRsiDiagnosis();
    if (!data) {
      return res.status(404).json({ error: 'Diagnosis not found' });
    }
    res.json(data);
  });

  router.post('/run', (req, res) => {
    const ctx = requireTrustedLocal(req, res, runtime.projectRoot);
    if (!ctx) {
      return;
    }
    const { mode, agent } = req.body || {};
    const responseMode = mode === 'diagnose' ? 'diagnose' : 'rsi';
    sendJson(res, { ok: true, data: { started: true, mode: responseMode } });
    startRsiRun(runtime, eventsGateway, terminalGateway, mode, agent);
  });

  router.post('/patch/review', (req, res) => {
    const ctx = requireTrustedLocal(req, res, runtime.projectRoot);
    if (!ctx) {
      return;
    }
    res.json(reviewPatch(req.body || {}));
  });

  return router;
}
