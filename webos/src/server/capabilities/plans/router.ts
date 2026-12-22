import * as path from 'node:path';
import type { RouteHandler } from '../_shared/context.ts';
import { capabilityError } from '../_shared/errors.ts';
import { parseBody, sendCapabilityError, sendJSON } from '../_shared/http.ts';
import { markPlanAccess } from './policy.ts';
import {
  archiveStalePlans,
  deletePlan,
  getExecutorStatusPayload,
  getPlanAnalyticsPayload,
  getPlanListPayload,
  getPlanValidators,
  getPlanWorkloadPayload,
  writeStatusOverride,
} from './service.ts';

const { planArchiveStaleSchema, planDeleteSchema, planStatusPatchSchema } = getPlanValidators();

function getMaisRoot(): string {
  return path.resolve('..');
}

export const handlePlanList: RouteHandler = async (ctx) => {
  markPlanAccess(ctx);
  try {
    sendJSON(ctx.res, { ok: true, data: await getPlanListPayload(getMaisRoot()) });
  } catch (error) {
    sendJSON(ctx.res, { ok: false, error: String(error) }, 500);
  }
};

export const handlePlanAnalytics: RouteHandler = async (ctx) => {
  markPlanAccess(ctx);
  try {
    sendJSON(ctx.res, { ok: true, data: await getPlanAnalyticsPayload(getMaisRoot()) });
  } catch (error) {
    sendJSON(ctx.res, { ok: false, error: String(error) }, 500);
  }
};

export const handlePlanWorkload: RouteHandler = async (ctx) => {
  markPlanAccess(ctx);
  try {
    const payload = await getPlanWorkloadPayload(getMaisRoot());
    sendJSON(ctx.res, { ok: true, ...payload });
  } catch (error) {
    sendJSON(ctx.res, { ok: false, error: String(error) }, 500);
  }
};

export const handlePlanStatusPatch: RouteHandler = async (ctx) => {
  markPlanAccess(ctx);
  if (ctx.req.method !== 'PATCH') {
    return sendJSON(ctx.res, { ok: false, error: 'PATCH required' }, 405);
  }
  try {
    const body = await parseBody(ctx.req);
    const parsed = planStatusPatchSchema.safeParse(body);
    if (!parsed.success) {
      return sendJSON(ctx.res, { ok: false, error: 'Validation failed', details: parsed.error.issues }, 400);
    }
    await writeStatusOverride(getMaisRoot(), parsed.data.planId, parsed.data.status);
    sendJSON(ctx.res, { ok: true });
  } catch (error) {
    sendCapabilityError(
      ctx.res,
      capabilityError('PLAN_STATUS_PATCH_FAILED', 500, String(error))
    );
  }
};

export const handlePlanArchiveStale: RouteHandler = async (ctx) => {
  markPlanAccess(ctx);
  if (ctx.req.method !== 'POST') {
    return sendJSON(ctx.res, { ok: false, error: 'POST required' }, 405);
  }
  try {
    const body = await parseBody(ctx.req);
    const parsed = planArchiveStaleSchema.safeParse(body);
    if (!parsed.success) {
      return sendJSON(ctx.res, { ok: false, error: 'Validation failed', details: parsed.error.issues }, 400);
    }
    sendJSON(ctx.res, { ok: true, ...(await archiveStalePlans(getMaisRoot(), parsed.data.thresholdDays)) });
  } catch (error) {
    sendCapabilityError(ctx.res, capabilityError('PLAN_ARCHIVE_FAILED', 500, String(error)));
  }
};

export const handleExecutorStatus: RouteHandler = async (ctx) => {
  markPlanAccess(ctx);
  try {
    sendJSON(ctx.res, { ok: true, ...(await getExecutorStatusPayload(getMaisRoot())) });
  } catch (error) {
    sendCapabilityError(ctx.res, capabilityError('PLAN_EXECUTOR_STATUS_FAILED', 500, String(error)));
  }
};

export const handlePlanDelete: RouteHandler = async (ctx) => {
  markPlanAccess(ctx);
  if (ctx.req.method !== 'DELETE') {
    return sendJSON(ctx.res, { ok: false, error: 'DELETE required' }, 405);
  }
  try {
    const body = await parseBody(ctx.req);
    const parsed = planDeleteSchema.safeParse(body);
    if (!parsed.success) {
      return sendJSON(ctx.res, { ok: false, error: 'Validation failed', details: parsed.error.issues }, 400);
    }
    await deletePlan(getMaisRoot(), parsed.data.planId);
    sendJSON(ctx.res, { ok: true, planId: parsed.data.planId });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const status = message === 'Plan file not found' ? 404 : 500;
    sendCapabilityError(ctx.res, capabilityError('PLAN_DELETE_FAILED', status, message));
  }
};
