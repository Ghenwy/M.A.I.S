import { randomUUID } from 'node:crypto';
import { createLogger } from '../_shared/logger';
import { capabilityError } from '../_shared/errors';
import { insertUser } from './db';
import type { CreateUserRequest, User } from './schema';

const logger = createLogger('users-service');

const QUERY_TIMEOUT_MS = 5000; // 5 second timeout for all database operations

/**
 * Create a new user with validation and parameterized DB insertion
 * @param request - Validated CreateUserRequest (already schema-validated)
 * @param correlationId - Correlation ID for request tracing
 * @returns User object with ID and created_at timestamp
 */
export async function createUser(request: CreateUserRequest, correlationId: string): Promise<User> {
  const userId = randomUUID();

  try {
    const user = await insertUser(userId, request.name, request.email, request.age, QUERY_TIMEOUT_MS);

    logger.info({
      timestamp_utc: new Date().toISOString(),
      level: 'info',
      correlation_id: correlationId,
      message: 'User created successfully',
      user_id: userId,
      email_domain: request.email.split('@')[1], // Log domain only, not full email (privacy)
    });

    return user;
  } catch (error) {
    logger.error({
      timestamp_utc: new Date().toISOString(),
      level: 'error',
      correlation_id: correlationId,
      message: 'Failed to create user',
      error: String(error),
      user_id: userId,
    });

    if (error instanceof Error && error.message.includes('timeout')) {
      throw capabilityError('DB_TIMEOUT', 504, 'Database operation timed out');
    }

    throw capabilityError('DB_ERROR', 500, 'Failed to create user', {
      code: 'INTERNAL_DB_ERROR',
    });
  }
}
