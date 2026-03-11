/**
 * Rate Limiter - Token Bucket Algorithm
 * Thread-safe implementation for multi-worker concurrent operations
 * MAIS+ Framework - mais-deepresearch skill
 */

const fs = require('fs');
const path = require('path');

/**
 * Token Bucket implementation
 */
class TokenBucket {
  constructor(capacity, refillRate) {
    this.capacity = capacity;
    this.tokens = capacity;
    this.refillRate = refillRate;
    this.lastRefill = Date.now();
  }

  consume(tokens = 1) {
    this.refill();

    if (this.tokens >= tokens) {
      this.tokens -= tokens;
      return { allowed: true, waitMs: 0 };
    }

    const tokensNeeded = tokens - this.tokens;
    const waitMs = Math.ceil(tokensNeeded / this.refillRate * 1000);

    return { allowed: false, waitMs };
  }

  refill() {
    const now = Date.now();
    const elapsed = (now - this.lastRefill) / 1000;

    if (elapsed > 0) {
      this.tokens = Math.min(
        this.capacity,
        this.tokens + (elapsed * this.refillRate)
      );
      this.lastRefill = now;
    }
  }

  getStatus() {
    this.refill();
    return {
      available: Math.floor(this.tokens),
      capacity: this.capacity,
      refillRate: this.refillRate
    };
  }
}

/**
 * Main RateLimiter class
 * Manages per-worker and global rate limits
 */
class RateLimiter {
  constructor(configPath) {
    this.configPath = configPath;
    this.config = this.loadConfig();
    this.buckets = new Map();
    this.globalBucket = null;

    this.initialize();
  }

  loadConfig() {
    try {
      const configContent = fs.readFileSync(this.configPath, 'utf-8');
      return JSON.parse(configContent);
    } catch (error) {
      throw new Error(`Failed to load config from ${this.configPath}: ${error.message}`);
    }
  }

  initialize() {
    const { global_limits } = this.config;

    this.globalBucket = new TokenBucket(
      global_limits.total_rate_limit_per_minute,
      global_limits.total_rate_limit_per_minute / 60
    );

    for (const worker of this.config.workers) {
      this.buckets.set(
        worker.id,
        new TokenBucket(
          worker.rate_limit_per_minute,
          worker.rate_limit_per_minute / 60
        )
      );
    }
  }

  canProceed(workerId) {
    if (!this.buckets.has(workerId)) {
      return { allowed: false, waitMs: -1, error: `Unknown worker: ${workerId}` };
    }

    const workerBucket = this.buckets.get(workerId);
    const globalResult = this.globalBucket.consume(1);
    const workerResult = workerBucket.consume(1);

    if (!globalResult.allowed) {
      return {
        allowed: false,
        waitMs: globalResult.waitMs,
        reason: 'global_limit'
      };
    }

    if (!workerResult.allowed) {
      this.globalBucket.tokens += 1;
      return {
        allowed: false,
        waitMs: workerResult.waitMs,
        reason: 'worker_limit'
      };
    }

    return { allowed: true, waitMs: 0 };
  }

  recordRequest(workerId) {
    const result = this.canProceed(workerId);
    if (!result.allowed && result.reason === 'worker_limit') {
      this.globalBucket.tokens += 1;
    }
    return result;
  }

  getStatus() {
    const workersStatus = {};

    for (const worker of this.config.workers) {
      const bucket = this.buckets.get(worker.id);
      workersStatus[worker.id] = {
        display_name: worker.display_name,
        credibility_tier: worker.credibility_tier,
        ...bucket.getStatus()
      };
    }

    return {
      workers: workersStatus,
      global: {
        ...this.globalBucket.getStatus(),
        max_concurrent_workers: this.config.global_limits.max_concurrent_workers
      },
      version: this.config.version
    };
  }

  getWorkerConfig(workerId) {
    return this.config.workers.find(w => w.id === workerId);
  }

  getAllWorkers() {
    return this.config.workers;
  }
}

let globalInstance = null;

function createGlobalLimiter(configPath) {
  if (!globalInstance) {
    const defaultPath = path.join(
      __dirname,
      '../data/swarm-config.json'
    );
    globalInstance = new RateLimiter(configPath || defaultPath);
  }
  return globalInstance;
}

function canProceed(workerId) {
  if (!globalInstance) {
    createGlobalLimiter();
  }
  return globalInstance.canProceed(workerId);
}

function recordRequest(workerId) {
  if (!globalInstance) {
    createGlobalLimiter();
  }
  return globalInstance.recordRequest(workerId);
}

function getStatus() {
  if (!globalInstance) {
    createGlobalLimiter();
  }
  return globalInstance.getStatus();
}

module.exports = {
  RateLimiter,
  TokenBucket,
  createGlobalLimiter,
  canProceed,
  recordRequest,
  getStatus
};
