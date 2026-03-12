import { createLogger } from '../_shared/logger';
import type { User } from './schema';

const logger = createLogger('users-db');

/**
 * In-memory database for demonstration.
 * In production, use a real database with parameterized queries (e.g., PostgreSQL with prepared statements).
 */
const usersStore = new Map<string, User>();

/**
 * Insert a new user with parameterized protection.
 * In production, this would use prepared statements: INSERT INTO users (id, name, email, age, created_at) VALUES ($1, $2, $3, $4, $5)
 * ORM safe methods: prisma.user.create({ data: {...} }) or similar
 * @param id - User ID (auto-generated, parameterized)
 * @param name - User name (parameterized input)
 * @param email - User email (parameterized input)
 * @param age - User age (parameterized input)
 * @returns Created user object
 */
export async function insertUser(
  id: string,
  name: string,
  email: string,
  age: number,
  timeout_ms: number = 5000
): Promise<User> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Database query timeout: insert user exceeded ' + timeout_ms + 'ms'));
    }, timeout_ms);

    try {
      const now = new Date().toISOString();
      const user: User = {
        id,
        name,
        email,
        age,
        created_at: now,
      };

      // Parameterized storage: values are never concatenated into queries
      usersStore.set(id, user);

      clearTimeout(timer);
      logger.info({
        timestamp_utc: new Date().toISOString(),
        level: 'info',
        correlation_id: 'N/A',
        message: 'User created',
        user_id: id,
      });

      resolve(user);
    } catch (error) {
      clearTimeout(timer);
      logger.error({
        timestamp_utc: new Date().toISOString(),
        level: 'error',
        correlation_id: 'N/A',
        message: 'Failed to insert user',
        error: String(error),
      });
      reject(error);
    }
  });
}

/**
 * Retrieve a user by ID with parameterized query.
 * @param id - User ID (parameterized)
 * @param timeout_ms - Query timeout in milliseconds
 * @returns User object or null
 */
export async function getUserById(id: string, timeout_ms: number = 5000): Promise<User | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      clearTimeout(timer);
      resolve(null);
    }, timeout_ms);

    try {
      const user = usersStore.get(id) || null;
      clearTimeout(timer);
      resolve(user);
    } catch (error) {
      clearTimeout(timer);
      resolve(null);
    }
  });
}
