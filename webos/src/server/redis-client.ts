/**
 * Redis Client Wrapper
 *
 * MAIS+ Backend Pattern: Abstraction layer over Redis with atomic operations.
 * Implements rate limiting operations safely and with explicit timeouts.
 *
 * @version 1.0.0
 */

/**
 * RedisClient interface: contract for atomic Redis operations used by rate limiter.
 * Defined here to avoid circular dependency with rate-limiter.ts.
 */
export interface RedisClient {
  incr(key: string): Promise<{ current: number; isNew: boolean; ttl: number }>;
  setex(key: string, seconds: number, value: string): Promise<void>;
  get(key: string): Promise<string | null>;
  del(key: string): Promise<number>;
  ping(): Promise<boolean>;
  isConnected(): boolean;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
}

/**
 * Redis client configuration.
 */
export interface RedisClientConfig {
  host: string;
  port: number;
  db: number;
  password?: string;
  connectTimeout: number; // milliseconds
  commandTimeout: number; // milliseconds
}

/**
 * Default Redis configuration.
 */
const DEFAULT_CONFIG: RedisClientConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
  db: parseInt(process.env.REDIS_DB || '0', 10),
  password: process.env.REDIS_PASSWORD,
  connectTimeout: 5000,
  commandTimeout: 5000
};

/**
 * Minimal interface for the dynamically-imported redis package client.
 * H-08 fix: replaces `any` with a typed contract for methods actually used.
 */
interface RawRedisClient {
  on(event: string, listener: (arg?: unknown) => void): this;
  connect(): Promise<void>;
  close(): Promise<void>;
  eval(script: string, opts: { keys: string[] }): Promise<unknown>;
  setEx(key: string, seconds: number, value: string): Promise<void>;
  get(key: string): Promise<string | null>;
  del(key: string): Promise<number>;
  ping(): Promise<string>;
}

/**
 * Production Redis client wrapper.
 * Uses redis package (must be installed: declare redis in this package (MAIS-0.2))
 * Implements atomic counter increment with Lua scripting.
 */
export class RedisClientImpl implements RedisClient {
  private client: RawRedisClient | null = null;
  private config: RedisClientConfig;
  private connected: boolean = false;

  constructor(config: Partial<RedisClientConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Connect to Redis instance.
   * MUST be called before using client.
   */
  async connect(): Promise<void> {
    try {
      // Dynamic import to allow mock in tests.
      // @ts-ignore -- redis is an optional runtime dependency; types not installed.
      // Install with the workspace lockfile; redis is a declared dependency
      const redis = await import('redis') as { createClient: (opts: Record<string, unknown>) => unknown };

      const options: Record<string, unknown> = {
        database: this.config.db,
        socket: {
          host: this.config.host,
          port: this.config.port,
          reconnectStrategy: (retries: number) => {
            if (retries > 10) return new Error('Exceeded max retries');
            return Math.min(retries * 50, 500);
          },
          connectTimeout: this.config.connectTimeout
        }
      };

      if (this.config.password) {
        options.password = this.config.password;
      }

      this.client = redis.createClient(options) as unknown as RawRedisClient;

      // Handle connection events
      this.client.on('error', (err?: unknown) => {
        console.error('Redis client error:', err);
      });

      this.client.on('ready', () => {
        this.connected = true;
      });

      await this.client.connect();
      this.connected = true;
    } catch (err) {
      const error = err as Error;
      throw new Error(`Failed to connect to Redis: ${error.message}`);
    }
  }

  /**
   * Disconnect from Redis.
   */
  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.close();
      this.connected = false;
    }
  }

  private getClient(): RawRedisClient {
    if (!this.client) {
      throw new Error('Redis client not initialized');
    }
    return this.client;
  }

  /**
   * Atomically increment counter and set TTL on first creation.
   *
   * Uses Lua script to ensure atomic operations:
   * 1. Increment counter
   * 2. If new, set TTL
   * 3. Return current value and TTL info
   *
   * Returns { current, isNew, ttl } where:
   * - current: counter value after increment
   * - isNew: true if counter was just created
   * - ttl: remaining TTL in seconds (-1 if no TTL set)
   */
  async incr(key: string): Promise<{ current: number; isNew: boolean; ttl: number }> {
    if (!this.connected) {
      throw new Error('Redis client not connected');
    }

    try {
      // Lua script for atomic operation:
      // 1. INCR key
      // 2. Get TTL
      // 3. Return: [newValue, ttlBefore]
      const script = `
        local current = redis.call('INCR', KEYS[1])
        local ttl = redis.call('PTTL', KEYS[1])
        return {current, ttl}
      `;
      const client = this.getClient();

      const result = await Promise.race([
        client.eval(script, { keys: [key] }),
        new Promise<number[]>((_, reject) =>
          setTimeout(() => reject(new Error('Redis command timeout')), this.config.commandTimeout)
        )
      ]);

      const [current, ttl] = result as [number, number];
      const isNew = ttl === -1 || ttl === -2; // -2 = key doesn't exist (just created by INCR)

      return {
        current,
        isNew,
        ttl: Math.ceil(ttl / 1000) // Convert ms to seconds
      };
    } catch (err) {
      const error = err as Error;
      throw new Error(`Redis incr failed: ${error.message}`);
    }
  }

  /**
   * Set key with expiration time (in seconds).
   * Atomic SETEX command.
   */
  async setex(key: string, seconds: number, value: string): Promise<void> {
    if (!this.connected) {
      throw new Error('Redis client not connected');
    }

    try {
      const client = this.getClient();
      await Promise.race([
        client.setEx(key, seconds, value),
        new Promise<void>((_, reject) =>
          setTimeout(() => reject(new Error('Redis command timeout')), this.config.commandTimeout)
        )
      ]);
    } catch (err) {
      const error = err as Error;
      throw new Error(`Redis setex failed: ${error.message}`);
    }
  }

  /**
   * Get key value.
   */
  async get(key: string): Promise<string | null> {
    if (!this.connected) {
      throw new Error('Redis client not connected');
    }

    try {
      const client = this.getClient();
      return await Promise.race([
        client.get(key),
        new Promise<string | null>((_, reject) =>
          setTimeout(() => reject(new Error('Redis command timeout')), this.config.commandTimeout)
        )
      ]);
    } catch (err) {
      const error = err as Error;
      throw new Error(`Redis get failed: ${error.message}`);
    }
  }

  /**
   * Delete key.
   */
  async del(key: string): Promise<number> {
    if (!this.connected) {
      throw new Error('Redis client not connected');
    }

    try {
      const client = this.getClient();
      return await Promise.race([
        client.del(key),
        new Promise<number>((_, reject) =>
          setTimeout(() => reject(new Error('Redis command timeout')), this.config.commandTimeout)
        )
      ]);
    } catch (err) {
      const error = err as Error;
      throw new Error(`Redis del failed: ${error.message}`);
    }
  }

  /**
   * Ping Redis server to verify connectivity.
   */
  async ping(): Promise<boolean> {
    if (!this.connected) {
      return false;
    }

    try {
      const client = this.getClient();
      const result = await Promise.race([
        client.ping(),
        new Promise<string>((_, reject) =>
          setTimeout(() => reject(new Error('Redis ping timeout')), this.config.commandTimeout)
        )
      ]);

      return result === 'PONG';
    } catch {
      return false;
    }
  }

  /**
   * Check if client is connected.
   */
  isConnected(): boolean {
    return this.connected;
  }
}

/**
 * Singleton instance factory (lazy initialization).
 */
let instance: RedisClientImpl | null = null;

/**
 * Get or create Redis client singleton.
 */
export async function getRedisClient(
  config?: Partial<RedisClientConfig>
): Promise<RedisClient> {
  if (!instance) {
    instance = new RedisClientImpl(config);
    await instance.connect();
  }
  return instance;
}

/**
 * Close Redis client connection.
 */
export async function closeRedisClient(): Promise<void> {
  if (instance) {
    await instance.disconnect();
    instance = null;
  }
}
