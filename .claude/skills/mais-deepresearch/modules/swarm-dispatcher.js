/**
 * Swarm Dispatcher - Parallel worker orchestration for mais-deepresearch
 * @version 1.0.0
 * @license MIT
 */

const fs = require('fs');
const path = require('path');
const rateLimiter = require('./rate-limiter');

// Constants
const MAX_WORKERS = 4;
const WORKER_TIMEOUT_MS = 60000; // 60 seconds per worker
const MAX_RETRIES = 2;
const FALLBACK_SEQUENTIAL = true;

// Paths
const SWARM_CONFIG_PATH = path.join(__dirname, '../data/swarm-config.json');

/**
 * Load worker configurations from swarm-config.json
 * @returns {Array<{id:string, display_name:string, search_patterns:string[], credibility_tier:string, rate_limit_per_minute:number, description:string}>} Worker configs
 */
function loadWorkerConfigs() {
  try {
    const configRaw = fs.readFileSync(SWARM_CONFIG_PATH, 'utf8');
    const config = JSON.parse(configRaw);
    return config.workers || [];
  } catch (error) {
    console.error(`[SWARM-DISPATCHER] Failed to load swarm-config.json: ${error.message}`);
    return [];
  }
}

/**
 * Build search queries from topic and worker patterns
 * @param {string} topic - Research topic
 * @param {string[]} patterns - Search patterns from worker config
 * @returns {string[]} Formatted search queries
 */
function buildSearchQueries(topic, patterns) {
  return patterns.map(pattern =>
    pattern.replace(/\{topic\}/g, topic)
  );
}

/**
 * Create worker prompt for Agent tool dispatch
 * @param {Object} worker - Worker configuration
 * @param {string} topic - Research topic
 * @returns {string} Formatted prompt for agent
 */
function createWorkerPrompt(worker, topic) {
  const queries = buildSearchQueries(topic, worker.search_patterns);

  return `You are a ${worker.display_name} researcher.

Topic: ${topic}

Search queries to execute:
${queries.map((q, i) => `${i + 1}. ${q}`).join('\n')}

For each source found, return a JSON object with:
1. url: Full URL
2. title: Source title
3. date: Publication date (ISO format or "unknown")
4. snippet: Key points摘要 (2-3 sentences)
5. source_type: One of: official, community, academic, news
6. credibility_score: A (official/academic), B (news/vendor), C (community/forum), D (unverified)

Return as JSON array. Focus on ${worker.credibility_tier}-tier sources.

Example output format:
[
  {
    "url": "https://example.com/docs",
    "title": "Official Documentation",
    "date": "2025-01-15",
    "snippet": "Key feature description here...",
    "source_type": "official",
    "credibility_score": "A"
  }
]`;
}

/**
 * Aggregate results from multiple workers
 * @param {Array<{worker_id:string, results:any[], error:string|null}>} workerResults - Results from each worker
 * @returns {{results:any[], metrics:{by_worker:Object, by_tier:Object}}}
 */
function aggregateResults(workerResults) {
  const allResults = [];
  const byWorker = {};
  const byTier = { A: [], B: [], C: [], D: [] };

  for (const workerResult of workerResults) {
    byWorker[workerResult.worker_id] = {
      count: workerResult.results ? workerResult.results.length : 0,
      error: workerResult.error
    };

    if (workerResult.results && Array.isArray(workerResult.results)) {
      for (const item of workerResult.results) {
        allResults.push({
          ...item,
          _worker_id: workerResult.worker_id
        });

        if (item.credibility_score && byTier[item.credibility_score] !== undefined) {
          byTier[item.credibility_score].push(item);
        }
      }
    }
  }

  return {
    results: allResults,
    metrics: {
      by_worker: byWorker,
      by_tier: byTier
    }
  };
}

/**
 * Estimate dispatch duration based on worker count
 * @param {number} workerCount - Number of workers
 * @returns {number} Estimated duration in milliseconds
 */
function estimateDuration(workerCount) {
  // Parallel dispatch: ~60s per worker max, but estimated based on actual count
  const baseTimeMs = 15000; // 15s base overhead
  const perWorkerMs = 20000; // 20s per worker (parallel)
  return baseTimeMs + (workerCount * perWorkerMs);
}

/**
 * Dispatch single worker with retry logic
 * @param {Object} worker - Worker configuration
 * @param {string} topic - Research topic
 * @param {Object} agentTool - Agent tool instance
 * @param {number} attempt - Current attempt number
 * @returns {Promise<{worker_id:string, results:any[], error:string|null}>}
 */
async function dispatchSingleWorker(worker, topic, agentTool, attempt = 0) {
  const workerId = worker.id;

  try {
    // Check rate limit before dispatch
    const canProceed = await rateLimiter.checkRateLimit(workerId);
    if (!canProceed) {
      const waitTime = await rateLimiter.getWaitTime(workerId);
      throw new Error(`Rate limit exceeded. Must wait ${waitTime}ms`);
    }

    // Build prompt
    const prompt = createWorkerPrompt(worker, topic);

    // Dispatch via Agent tool
    const result = await agentTool({
      subagent_type: 'general-purpose',
      message: prompt
    });

    // Parse result (expecting JSON array or JSON within text)
    let parsedResults = [];
    if (result && result.output) {
      const output = result.output;

      // Try to extract JSON from output
      const jsonMatch = output.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        try {
          parsedResults = JSON.parse(jsonMatch[0]);
        } catch (parseError) {
          // If JSON parse fails, return as-is
          parsedResults = [{ raw_output: output, _parse_error: true }];
        }
      } else {
        parsedResults = [{ raw_output: output, _no_json: true }];
      }
    }

    return {
      worker_id: workerId,
      results: parsedResults,
      error: null
    };

  } catch (error) {
    if (attempt < MAX_RETRIES) {
      // Retry with exponential backoff
      const backoffMs = Math.pow(2, attempt) * 1000;
      await new Promise(resolve => setTimeout(resolve, backoffMs));
      return dispatchSingleWorker(worker, topic, agentTool, attempt + 1);
    }

    return {
      worker_id: workerId,
      results: [],
      error: error.message
    };
  }
}

/**
 * Main dispatch function - orchestrate parallel swarm research
 * @param {string} topic - Research topic
 * @param {Object} options - Dispatch options
 * @param {Object} options.agentTool - Agent tool instance for dispatch
 * @param {number} options.maxWorkers - Maximum workers to dispatch (default: 4)
 * @param {boolean} options.sequentialFallback - Use sequential mode if rate limit hit (default: true)
 * @returns {Promise<{results:any[], metrics:{duration:number, workers_used:number, rate_limit_hits:number, by_worker:Object, by_tier:Object}}>}
 */
async function dispatchSwarm(topic, options = {}) {
  const startTime = Date.now();
  const {
    agentTool = null,
    maxWorkers = MAX_WORKERS,
    sequentialFallback = FALLBACK_SEQUENTIAL
  } = options;

  if (!agentTool) {
    throw new Error('dispatchSwarm requires agentTool in options');
  }

  // Load worker configurations
  const workers = loadWorkerConfigs();
  if (workers.length === 0) {
    throw new Error('No workers configured in swarm-config.json');
  }

  // Limit workers to maxWorkers
  const activeWorkers = workers.slice(0, Math.min(maxWorkers, workers.length));

  // Check rate limits for all workers
  let rateLimitHits = 0;
  const availableWorkers = [];

  for (const worker of activeWorkers) {
    const canProceed = await rateLimiter.checkRateLimit(worker.id);
    if (canProceed) {
      availableWorkers.push(worker);
    } else {
      rateLimitHits++;
    }
  }

  // If rate limits hit, fallback to sequential if enabled
  const useSequential = rateLimitHits > 0 && sequentialFallback;

  let workerResults = [];

  if (useSequential) {
    // Sequential dispatch
    for (const worker of availableWorkers) {
      const result = await dispatchSingleWorker(worker, topic, agentTool);
      workerResults.push(result);
    }
  } else {
    // Parallel dispatch
    const dispatchPromises = availableWorkers.map(worker =>
      Promise.race([
        dispatchSingleWorker(worker, topic, agentTool),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Worker timeout')), WORKER_TIMEOUT_MS)
        )
      ]).catch(error => ({
        worker_id: worker.id,
        results: [],
        error: error.message
      }))
    );

    workerResults = await Promise.all(dispatchPromises);
  }

  // Aggregate results
  const aggregated = aggregateResults(workerResults);

  const duration = Date.now() - startTime;

  return {
    results: aggregated.results,
    metrics: {
      duration,
      workers_used: availableWorkers.length,
      rate_limit_hits: rateLimitHits,
      by_worker: aggregated.metrics.by_worker,
      by_tier: aggregated.metrics.by_tier
    }
  };
}

/**
 * Estimate duration for parallel execution
 * @param {number} workerCount - Number of workers
 * @returns {number} Estimated duration in ms
 */
function estimateDuration(workerCount) {
  // Base time per worker + coordination overhead
  const baseTimePerWorker = 30000; // 30s average
  const coordinationOverhead = 2000; // 2s overhead
  return baseTimePerWorker + coordinationOverhead;
}

/**
 * Aggregate results from multiple workers
 * @param {Array} workerResults - Results from each worker
 * @returns {object} Aggregated results with metrics
 */
function aggregateResults(workerResults) {
  const allResults = [];
  const metrics = {
    by_worker: {},
    by_tier: { A: 0, B: 0, C: 0, D: 0 },
    total_sources: 0,
    errors: []
  };

  for (const workerResult of workerResults) {
    if (workerResult.error) {
      metrics.errors.push({
        worker_id: workerResult.worker_id,
        error: workerResult.error
      });
      continue;
    }

    const sources = workerResult.results || [];
    metrics.by_worker[workerResult.worker_id] = sources.length;
    metrics.total_sources += sources.length;

    for (const source of sources) {
      if (source.credibility_score) {
        metrics.by_tier[source.credibility_score]++;
      }
      allResults.push(source);
    }
  }

  // Deduplicate by URL
  const seen = new Set();
  const dedupedResults = allResults.filter(r => {
    if (seen.has(r.url)) return false;
    seen.add(r.url);
    return true;
  });

  return {
    results: dedupedResults,
    metrics: {
      ...metrics,
      unique_sources: dedupedResults.length,
      deduplication_rate: allResults.length > 0
        ? ((allResults.length - dedupedResults.length) / allResults.length).toFixed(2)
        : 0
    }
  };
}

/**
 * Dispatch a single worker (simulated for testing without Agent tool)
 * @param {object} worker - Worker config
 * @param {string} topic - Research topic
 * @param {object} agentTool - Agent tool reference (null for simulation)
 * @returns {Promise<object>} Worker result
 */
async function dispatchSingleWorker(worker, topic, agentTool) {
  // If no agent tool, return simulated result for testing
  if (!agentTool) {
    return {
      worker_id: worker.id,
      results: [],
      simulated: true,
      prompt: createWorkerPrompt(worker, topic)
    };
  }

  // Real dispatch would go here with Agent tool
  // For now, return simulated
  return {
    worker_id: worker.id,
    results: [],
    prompt: createWorkerPrompt(worker, topic)
  };
}

/**
 * Main dispatch function for parallel research
 * @param {string} topic - Research topic
 * @param {object} options - {maxWorkers, sequentialFallback}
 * @returns {Promise<object>} Dispatch results with metrics
 */
async function dispatchSwarm(topic, options = {}) {
  const startTime = Date.now();
  const maxWorkers = options.maxWorkers || MAX_WORKERS;
  const sequentialFallback = options.sequentialFallback ?? FALLBACK_SEQUENTIAL;

  const workers = loadWorkerConfigs();
  if (workers.length === 0) {
    return {
      results: [],
      metrics: { error: 'No workers configured' },
      duration: 0
    };
  }

  // Limit workers
  const activeWorkers = workers.slice(0, Math.min(maxWorkers, workers.length));

  // Simulated parallel dispatch (actual Agent tool integration would be async)
  const workerResults = [];
  for (const worker of activeWorkers) {
    const result = await dispatchSingleWorker(worker, topic, null);
    workerResults.push(result);
  }

  // Aggregate results
  const aggregated = aggregateResults(workerResults);
  const duration = Date.now() - startTime;

  return {
    results: aggregated.results,
    metrics: {
      duration,
      workers_used: activeWorkers.length,
      rate_limit_hits: 0,
      by_worker: aggregated.metrics.by_worker,
      by_tier: aggregated.metrics.by_tier,
      total_sources: aggregated.metrics.total_sources,
      unique_sources: aggregated.metrics.unique_sources
    }
  };
}

module.exports = {
  // Main dispatch
  dispatchSwarm,

  // Worker management
  loadWorkerConfigs,
  createWorkerPrompt,

  // Aggregation
  aggregateResults,

  // Utilities
  buildSearchQueries,
  estimateDuration,

  // Constants
  MAX_WORKERS,
  WORKER_TIMEOUT_MS,
  MAX_RETRIES,
  FALLBACK_SEQUENTIAL
};
