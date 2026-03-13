import * as path from 'node:path';
import type { RouteHandler } from '../_shared/context';
import { sendJSON } from '../_shared/http';
import { buildAgentStudioSummaryPayload } from './service';

function getMaisRoot(): string {
  return path.resolve('..');
}

export const handleAgentStudioSummary: RouteHandler = async (ctx) => {
  try {
    sendJSON(ctx.res, { ok: true, data: buildAgentStudioSummaryPayload(getMaisRoot()) });
  } catch (error) {
    sendJSON(ctx.res, { ok: false, error: String(error) }, 500);
  }
};
