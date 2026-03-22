import type { RouteHandler } from '../_shared/context';
import { parseBody, sendJSON, sendCapabilityError } from '../_shared/http';
import { createLogger } from '../_shared/logger';
import { capabilityError } from '../_shared/errors';
import { CreateUserSchema } from './schema';
import { createUser } from './service';

const logger = createLogger('users-router');

/**
 * POST /api/users
 * Create a new user with validation and error handling
 * Request body: { name: string, email: valid email, age: number >= 18 }
 * Response: 201 with User { id, name, email, age, created_at } on success
 * Response: 400 with validation errors on failure
 */
export const handleCreateUser: RouteHandler = async (ctx) => {
  // AbortController timeout for external/async operations
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second hard timeout
  const parseTimeoutId: ReturnType<typeof setTimeout> | null = null;

  try {
    const correlationId = ctx.capability.correlation_id;

    // Parse request body with explicit timeout
    let requestBody: unknown;
    try {
      requestBody = await Promise.race([
        parseBody(ctx.req),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Request body parsing timeout')), 5000)
        ),
      ]);
    } catch (error) {
      logger.warn({
        timestamp_utc: new Date().toISOString(),
        correlation_id: correlationId,
        message: 'Failed to parse request body',
        error: String(error),
      });
      return sendCapabilityError(
        ctx.res,
        capabilityError('INVALID_JSON', 400, 'Request body must be valid JSON')
      );
    }

    // Schema validation
    const validation = CreateUserSchema.safeParse(requestBody);

    if (!validation.success) {
      const validationErrors = validation.error.issues.map((err) => ({
        field: err.path.map(String).join('.') || 'unknown',
        message: err.message,
      }));

      logger.warn({
        timestamp_utc: new Date().toISOString(),
        correlation_id: correlationId,
        message: 'Validation failed',
        error_count: validationErrors.length,
        errors: validationErrors,
      });

      return sendCapabilityError(
        ctx.res,
        capabilityError('VALIDATION_ERROR', 400, 'Invalid request body', {
          errors: validationErrors,
        })
      );
    }

    // Create user with service layer
    const user = await createUser(validation.data, correlationId);

    logger.info({
      timestamp_utc: new Date().toISOString(),
      correlation_id: correlationId,
      message: 'User creation request completed successfully',
      user_id: user.id,
      request_id: ctx.capability.request_id,
    });

    sendJSON(
      ctx.res,
      {
        ok: true,
        data: user,
      },
      201
    );
  } catch (error) {
    // Centralized error handling
    clearTimeout(timeoutId);

    if (error instanceof Error && error.name === 'AbortError') {
      logger.error({
        timestamp_utc: new Date().toISOString(),
        correlation_id: ctx.capability.correlation_id,
        message: 'Request timeout',
        error: 'Request exceeded 10 second timeout',
      });
      return sendCapabilityError(ctx.res, capabilityError('REQUEST_TIMEOUT', 504, 'Request timeout'));
    }

    // If error is already a capability error, send it
    if (error && typeof error === 'object' && 'http_status' in error) {
      return sendCapabilityError(ctx.res, error as Parameters<typeof sendCapabilityError>[1]);
    }

    // Unknown error
    logger.error({
      timestamp_utc: new Date().toISOString(),
      correlation_id: ctx.capability.correlation_id,
      message: 'Unexpected error in user creation',
      error: String(error),
    });

    return sendCapabilityError(
      ctx.res,
      capabilityError('INTERNAL_ERROR', 500, 'An unexpected error occurred')
    );
  } finally {
    clearTimeout(timeoutId);
  }
};
