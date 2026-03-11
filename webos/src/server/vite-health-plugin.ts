/**
 * Vite plugin - Health and Readiness endpoints
 *
 * MAIS+ Backend Pattern: AP-BACK-005 compliant health checks.
 * Endpoints:
 *   GET /api/health -> Basic health check (liveness)
 *   GET /api/ready  -> Readiness check with dependency verification
 *
 * @version 1.0.0
 */
import type { Plugin } from 'vite';

/**
 * Health check endpoint - returns 200 if service is running.
 * Used by load balancers and orchestrators for liveness probe.
 */
function handleHealth(_req: any, res: any): void {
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
async function handleReady(_req: any, res: any): Promise<void> {
  res.setHeader('Content-Type', 'application/json');

  // Check critical dependencies
  const checks = {
    memory: checkMemory(),
    // Future: add database, external API checks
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
    }
  };
}

export default viteHealthPlugin;
