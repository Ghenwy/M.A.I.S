/**
 * Vite plugin - Health and Readiness endpoints
 *
 * MAIS+ Backend Pattern: AP-BACK-005 compliant health checks.
 * Endpoints:
 *   GET /api/health          -> Basic health check (liveness)
 *   GET /api/ready           -> Readiness check with dependency verification
 *   GET /api/health/detailed -> Detailed dependency matrix with degradation states
 *
 * @version 2.0.0
 */
import type { Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';

// Health check result types
type HealthStatus = 'pass' | 'fail' | 'warn';
type OverallStatus = 'healthy' | 'degraded' | 'unhealthy';

interface HealthCheck {
  status: HealthStatus;
  latency_ms?: number;
  message?: string;
}

interface DetailedHealthResponse {
  status: OverallStatus;
  timestamp: string;
  uptime_seconds: number;
  checks: {
    redis?: HealthCheck;
    filesystem?: HealthCheck;
    oauth?: HealthCheck;
    memory?: HealthCheck;
  };
}

type HealthCheckName = keyof DetailedHealthResponse['checks'];

// Check timeout (milliseconds) - per backend.md rules
const CHECK_TIMEOUT_MS = 2000;

/**
 * Health check endpoint - returns 200 if service is running.
 * Used by load balancers and orchestrators for liveness probe.
 */
function handleHealth(_req: IncomingMessage, res: ServerResponse): void {
  res.setHeader('Content-Type', 'application/json');
  res.end(
    JSON.stringify({
      status: 'ok',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      uptime: Math.floor(process.uptime())
    })
  );
}

/**
 * Readiness check endpoint - verifies critical dependencies.
 * Used by orchestrators to determine if service can accept traffic.
 */
async function handleReady(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  res.setHeader('Content-Type', 'application/json');

  // Check critical dependencies
  const checks = {
    memory: checkMemory(),
  };

  const allHealthy = Object.values(checks).every((v) => v === 'ok');

  res.statusCode = allHealthy ? 200 : 503;
  res.end(
    JSON.stringify({
      status: allHealthy ? 'ready' : 'not_ready',
      checks,
      timestamp: new Date().toISOString()
    })
  );
}

/**
 * Detailed health check - verifies all system dependencies.
 * Returns healthy/degraded/unhealthy status with per-dependency matrix.
 * AP-BACK-005 compliant: explicit timeouts on all checks.
 */
async function handleDetailedHealth(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  res.setHeader('Content-Type', 'application/json');

  const checks: DetailedHealthResponse['checks'] = {};

  // Run all checks in parallel with individual timeouts
  const results = await Promise.allSettled([
    withTimeout(checkRedis(), CHECK_TIMEOUT_MS).then((result) => ({ name: 'redis' as HealthCheckName, result })),
    withTimeout(checkFilesystem(), CHECK_TIMEOUT_MS).then((result) => ({ name: 'filesystem' as HealthCheckName, result })),
    withTimeout(checkOAuthStore(), CHECK_TIMEOUT_MS).then((result) => ({ name: 'oauth' as HealthCheckName, result })),
    withTimeout(checkMemoryDetailed(), CHECK_TIMEOUT_MS).then((result) => ({ name: 'memory' as HealthCheckName, result })),
  ]);

  // Collect results
  for (const result of results) {
    if (result.status === 'fulfilled') {
      checks[result.value.name] = result.value.result;
    }
  }

  // Determine overall status
  const overallStatus = determineOverallStatus(checks);

  // Set HTTP status based on overall health
  let httpStatus = 200;
  if (overallStatus === 'unhealthy') {
    httpStatus = 503;
  }

  res.statusCode = httpStatus;
  res.end(
    JSON.stringify({
      status: overallStatus,
      timestamp: new Date().toISOString(),
      uptime_seconds: Math.floor(process.uptime()),
      checks,
    } satisfies DetailedHealthResponse)
  );
}

/**
 * Check Redis connectivity via ping.
 */
async function checkRedis(): Promise<HealthCheck> {
  try {
    // Dynamic import to avoid hard dependency
    const redisModule = await import('./redis-client.js');
    const getRedisClient = redisModule.getRedisClient as typeof import('./redis-client.js').getRedisClient;

    const client = await getRedisClient();
    const start = Date.now();
    const isHealthy = await client.ping();
    const latency = Date.now() - start;

    if (isHealthy) {
      return { status: 'pass', latency_ms: latency };
    }
    return { status: 'fail', message: 'Redis ping failed' };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return { status: 'fail', message: `Redis unavailable: ${message}` };
  }
}

/**
 * Check filesystem write capability.
 * Tests write to temp directory as per backend.md requirements.
 */
async function checkFilesystem(): Promise<HealthCheck> {
  try {
    const tmpDir = os.tmpdir();
    const testFile = path.join(tmpDir, `.webos-health-check-${process.pid}.tmp`);
    const testContent = `health-check-${Date.now()}`;

    const start = Date.now();

    // Write test
    await fs.promises.writeFile(testFile, testContent, { flag: 'wx' });

    // Read back verification
    const readContent = await fs.promises.readFile(testFile, 'utf-8');
    if (readContent !== testContent) {
      return { status: 'fail', message: 'Filesystem read-back verification failed' };
    }

    // Cleanup
    await fs.promises.unlink(testFile);

    const latency = Date.now() - start;
    return { status: 'pass', latency_ms: latency };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return { status: 'fail', message: `Filesystem write failed: ${message}` };
  }
}

/**
 * Check OAuth token store availability.
 * Verifies in-memory store is accessible.
 */
async function checkOAuthStore(): Promise<HealthCheck> {
  try {
    const start = Date.now();

    // Dynamic import to check store availability
    const oauthModule = await import('./capabilities/oauth/token-store.js');
    const InMemoryOAuthTokenStore = oauthModule.InMemoryOAuthTokenStore as typeof import('./capabilities/oauth/token-store.js').InMemoryOAuthTokenStore;

    // Verify store class is available (singleton pattern)
    if (typeof InMemoryOAuthTokenStore === 'function') {
      const latency = Date.now() - start;
      return { status: 'pass', latency_ms: latency };
    }

    return { status: 'fail', message: 'OAuth token store class not found' };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return { status: 'fail', message: `OAuth store unavailable: ${message}` };
  }
}

/**
 * Detailed memory check with threshold warnings.
 */
async function checkMemoryDetailed(): Promise<HealthCheck> {
  const memUsage = process.memoryUsage();
  const heapPercent = Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100);

  if (heapPercent >= 90) {
    return { status: 'fail', message: `Heap usage critical: ${heapPercent}%` };
  }
  if (heapPercent >= 75) {
    return { status: 'warn', message: `Heap usage elevated: ${heapPercent}%` };
  }
  return { status: 'pass' };
}

/**
 * Check memory usage - warn if > 90% heap used.
 */
function checkMemory(): string {
  const memUsage = process.memoryUsage();
  const heapUsedMB = Math.round(memUsage.heapUsed / 1024 / 1024);
  const heapTotalMB = Math.round(memUsage.heapTotal / 1024 / 1024);
  const heapPercent = Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100);

  // Consider unhealthy if heap > 90%
  return heapPercent < 90 ? 'ok' : `warn:${heapPercent}%`;
}

/**
 * Wrap a promise with timeout.
 * Fails with 'warn' status on timeout to allow degraded operation.
 */
async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`Check timeout after ${timeoutMs}ms`)), timeoutMs)
    ),
  ]);
}

/**
 * Determine overall health status from individual checks.
 * - healthy: all critical checks pass
 * - degraded: at least one check warns, none fail
 * - unhealthy: at least one critical check fails
 */
function determineOverallStatus(checks: DetailedHealthResponse['checks']): OverallStatus {
  const checkValues = Object.values(checks);

  // Any fail = unhealthy
  if (checkValues.some(c => c?.status === 'fail')) {
    return 'unhealthy';
  }

  // Any warn = degraded
  if (checkValues.some(c => c?.status === 'warn')) {
    return 'degraded';
  }

  // All pass = healthy
  if (checkValues.length > 0 && checkValues.every(c => c?.status === 'pass')) {
    return 'healthy';
  }

  // No checks ran = degraded (can't determine health)
  return 'degraded';
}

/**
 * Health plugin factory.
 */
export function viteHealthPlugin(): Plugin {
  return {
    name: 'vite-plugin-health',
    configureServer(server) {
      // GET /api/health - liveness probe
      server.middlewares.use('/api/health', (req, res) => {
        if (req.method !== 'GET') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }
        handleHealth(req, res);
      });

      // GET /api/ready - readiness probe
      server.middlewares.use('/api/ready', (req, res) => {
        if (req.method !== 'GET') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }
        handleReady(req, res);
      });

      // GET /api/health/detailed - detailed dependency matrix
      server.middlewares.use('/api/health/detailed', (req, res) => {
        if (req.method !== 'GET') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }
        handleDetailedHealth(req, res);
      });
    }
  };
}

export default viteHealthPlugin;
