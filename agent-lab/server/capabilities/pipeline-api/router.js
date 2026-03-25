import { Router } from 'express';
import { createCapabilityContext } from '../_shared/context.js';
import { capabilityError } from '../_shared/errors.js';
import { sendCapabilityError, sendJson } from '../_shared/http.js';
import { requireTrustedLocal } from '../_shared/policy.js';
import { getPipelineHistory, runPipeline } from './service.js';

export function createPipelineRouter(runtime, eventsGateway, terminalGateway) {
  const router = Router();

  router.get('/history', (req, res) => {
    createCapabilityContext(req, runtime.projectRoot);
    res.json(getPipelineHistory());
  });

  router.post('/run', async (req, res) => {
    const ctx = requireTrustedLocal(req, res, runtime.projectRoot);
    if (!ctx) {
      return;
    }
    const { agent } = req.body || {};
    if (!agent) {
      return sendCapabilityError(res, capabilityError('PIPELINE_AGENT_REQUIRED', 400, 'agent required'));
    }
    sendJson(res, { ok: true, message: `Pipeline started for ${agent}` });
    await runPipeline(runtime, eventsGateway, terminalGateway, agent);
  });

  return router;
}
