'use strict';
/**
 * @owner mais_tech_excell
 * trends-api.js - Express Routes for Token Trends API
 * v1.0.0
 *
 * Purpose: Provide HTTP API endpoints for token usage trends.
 *
 * Usage:
 *   const express = require('express');
 *   const { createRouter } = require('./trends-api');
 *   const app = express();
 *   app.use('/api/token', await createRouter());
 *
 * Endpoints:
 *   GET  /api/token/trends?period=7d&category=cascade
 *   GET  /api/token/stats?period=30d
 *   GET  /api/token/latest
 *   GET  /api/token/health
 *   POST /api/token/snapshot
 *
 * Dependencies: express (optional, for WebOS integration)
 */

const { init, saveSnapshot, getTrends, getLatest, getStatsByCategory, cleanup } = require('./trends-store');
const { aggregate, calculateTrends, categorizeUsage, generateSummary, detectAnomalies } = require('./trends-aggregator');

/**
 * Initialize database on startup
 */
async function initialize() {
  await init();
  return { status: 'ok', message: 'Database initialized' };
}

/**
 * Create Express router with token trends endpoints
 *
 * @param {Object} [options] - Configuration options
 * @param {boolean} [options.autoInit=true] - Auto-initialize database
 * @returns {Promise<Object>} Express router
 */
async function createRouter(options = {}) {
  const { autoInit = true } = options;

  // Si autoInit está activo, init() debe resolverse ANTES de montar el router.
  // Un fallo se relanza: no se devuelve un router a medias.
  if (autoInit) {
    await initialize();
  }

  // Lazy load Express
  let express, router;
  try {
    express = require('express');
    router = express.Router();
  } catch (error) {
    throw new Error(
      'TRENDS-NO-EXPRESS: Express not found. Install: npm install express'
    );
  }

  /**
   * GET /api/token/trends
   *
   * Query params:
   *   - period: '7d' | '30d' | '90d' | 'all' (default: '7d')
   *   - category: filter by category (optional)
   *
   * Returns: Array of trend data with calculations
   */
  router.get('/trends', async (req, res) => {
    try {
      const { period = '7d', category } = req.query;

      const snapshots = await getTrends(period, category);
      const trends = calculateTrends(snapshots);
      const summary = generateSummary(snapshots);

      res.json({
        success: true,
        period,
        category: category || 'all',
        summary,
        trends: Object.values(trends),
        data: snapshots
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'TRENDS_API_ERROR'
      });
    }
  });

  /**
   * GET /api/token/stats
   *
   * Query params:
   *   - period: '7d' | '30d' | '90d' | 'all' (default: '7d')
   *
   * Returns: Aggregated statistics by category
   */
  router.get('/stats', async (req, res) => {
    try {
      const { period = '7d' } = req.query;

      const stats = await getStatsByCategory(period);

      res.json({
        success: true,
        period,
        stats
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'TRENDS_API_ERROR'
      });
    }
  });

  /**
   * GET /api/token/latest
   *
   * Returns: Latest snapshot for each category with severity
   */
  router.get('/latest', async (req, res) => {
    try {
      const snapshots = await getLatest();

      const withSeverity = snapshots.map(s => ({
        ...s,
        severity: categorizeUsage(s.tokens),
        timestamp: new Date(s.timestamp).toISOString()
      }));

      res.json({
        success: true,
        count: withSeverity.length,
        data: withSeverity
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'TRENDS_API_ERROR'
      });
    }
  });

  /**
   * GET /api/token/health
   *
   * Returns: Health status of the trends system
   */
  router.get('/health', async (req, res) => {
    try {
      const latest = await getLatest();
      const stats = await getStatsByCategory('7d');

      res.json({
        success: true,
        status: 'healthy',
        database: 'connected',
        categories: latest.length,
        snapshots_last_7d: stats.reduce((sum, s) => sum + s.snapshots, 0),
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        status: 'unhealthy',
        error: error.message,
        code: 'TRENDS_HEALTH_ERROR'
      });
    }
  });

  /**
   * POST /api/token/snapshot
   *
   * Body:
   *   - category: string (required)
   *   - tokens: number (required)
   *   - files_count: number (optional)
   *   - metadata: object (optional)
   *
   * Returns: Created snapshot with ID
   */
  router.post('/snapshot', async (req, res) => {
    try {
      const { category, tokens, files_count, metadata } = req.body;

      if (!category || typeof tokens !== 'number') {
        return res.status(400).json({
          success: false,
          error: 'category and tokens are required',
          code: 'TRENDS_INVALID_INPUT'
        });
      }

      const id = await saveSnapshot({
        category,
        tokens,
        files_count,
        metadata
      });

      res.status(201).json({
        success: true,
        id,
        message: 'Snapshot saved successfully'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'TRENDS_API_ERROR'
      });
    }
  });

  /**
   * POST /api/token/aggregate
   *
   * Body: Audit results from token-audit.js
   *
   * Returns: Aggregated data with trend calculations
   */
  router.post('/aggregate', async (req, res) => {
    try {
      const results = req.body;

      if (!results || typeof results !== 'object') {
        return res.status(400).json({
          success: false,
          error: 'Invalid audit results',
          code: 'TRENDS_INVALID_INPUT'
        });
      }

      // Aggregate results
      const aggregated = aggregate(results);

      // Save each category snapshot
      const saved = [];
      for (const [category, data] of Object.entries(aggregated)) {
        const id = await saveSnapshot(data);
        saved.push({ category, id });
      }

      // Get trends after saving
      const trends = await getTrends('7d');
      const trendAnalysis = calculateTrends(trends);

      res.status(201).json({
        success: true,
        saved,
        aggregated,
        trends: trendAnalysis
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'TRENDS_API_ERROR'
      });
    }
  });

  /**
   * DELETE /api/token/cleanup
   *
   * Query params:
   *   - days: retention period in days (default: 90)
   *
   * Returns: Number of deleted snapshots
   */
  router.delete('/cleanup', async (req, res) => {
    try {
      const days = parseInt(req.query.days || '90', 10);

      if (days < 1) {
        return res.status(400).json({
          success: false,
          error: 'days must be >= 1',
          code: 'TRENDS_INVALID_INPUT'
        });
      }

      const deleted = await cleanup(days);

      res.json({
        success: true,
        deleted,
        message: `Deleted ${deleted} snapshots older than ${days} days`
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'TRENDS_API_ERROR'
      });
    }
  });

  return router;
}

/**
 * Create a standalone HTTP server (for testing or standalone usage)
 *
 * @param {Object} [options] - Server options
 * @param {number} [options.port=3334] - Port to listen on
 * @returns {Promise<Object>} Server instance
 */
async function createServer(options = {}) {
  const { port = 3334 } = options;

  let express, http;
  try {
    express = require('express');
    http = require('http');
  } catch (error) {
    throw new Error(
      'TRENDS-NO-DEPENDENCIES: Express and http required. Install: npm install express'
    );
  }

  const app = express();
  app.use(express.json());

  // Health check
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'token-trends-api', version: '1.0.0' });
  });

  // Mount trends router (createRouter relanza si init() falla; no se monta a medias)
  const router = await createRouter({ autoInit: true });
  app.use('/api/token', router);

  const server = http.createServer(app);

  return {
    start(callback) {
      server.listen(port, callback || (() => {
        console.log(`[trends-api] Server listening on port ${port}`);
      }));
      return server;
    },
    stop(callback) {
      server.close(callback);
      return server;
    }
  };
}

module.exports = {
  initialize,
  createRouter,
  createServer
};
