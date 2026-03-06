#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * MAIS+ Framework - Dashboard Metrics Collector
 *
 * Recolector de métricas para el dashboard.
 * Monitorea memoria, agentes, comandos y rendimiento.
 *
 * Based on RESEARCH-02: Dashboard Architecture
 * @created 2026-02-17
 * @author Montse MAIS+ Agent
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('../../shared/file-utils');

/**
 * @owner mais_ops_docs_one
 * Metrics Collector Class
 */
class MetricsCollector {
  constructor(options = {}) {
    this.projectRoot = options.projectRoot || process.cwd();
    this.memoryDir = path.join(this.projectRoot, '.claude/Memory');
    this.frameworkDir = path.join(this.projectRoot, '.claude/Framework');

    this.metrics = {
      lastUpdate: null,
      memory: {},
      agents: {},
      commands: {},
      performance: {}
    };

    this.collectors = new Map();
    this.interval = null;
  }

  /**
   * Collect all metrics
   * @returns {Object} - All metrics
   */
  collect() {
    this.metrics.lastUpdate = Date.now();

    this.metrics.memory = this.getMemoryMetrics();
    this.metrics.agents = this.getAgentMetrics();
    this.metrics.commands = this.getCommandMetrics();
    this.metrics.performance = this.getPerformanceMetrics();

    return this.metrics;
  }

  /**
   * Get current metrics (without re-collecting)
   * @returns {Object} - Current metrics
   */
  getMetrics() {
    if (!this.metrics.lastUpdate) {
      return this.collect();
    }
    return this.metrics;
  }

  /**
   * Reset metrics
   */
  reset() {
    this.metrics = {
      lastUpdate: null,
      memory: {},
      agents: {},
      commands: {},
      performance: {}
    };
  }

  /**
   * Get memory system metrics
   * @returns {Object} - Memory metrics
   */
  getMemoryMetrics() {
    const memoryFiles = [
      { name: 'agentMemory', file: 'agentMemory.json' },
      { name: 'frameworkMemory', file: 'frameworkMemory.json' },
      { name: 'maisMemory', file: 'maisMemory.json' }
    ];

    const metrics = {};

    for (const { name, file } of memoryFiles) {
      const filePath = path.join(this.memoryDir, file);

      try {
        if (fs.existsSync(filePath)) {
          const stats = fs.statSync(filePath);
          const content = readJson(filePath);

          metrics[name] = {
            exists: true,
            sizeBytes: stats.size,
            sizeKB: Math.round(stats.size / 1024 * 100) / 100,
            entries: this.countEntries(content),
            modified: stats.mtime
          };
        } else {
          metrics[name] = {
            exists: false,
            sizeBytes: 0,
            sizeKB: 0,
            entries: 0,
            modified: null
          };
        }
      } catch (e) {
        metrics[name] = {
          exists: true,
          error: e.message,
          sizeBytes: 0,
          sizeKB: 0,
          entries: 0
        };
      }
    }

    // Total
    metrics.total = {
      sizeBytes: Object.values(metrics).reduce((sum, m) => sum + (m.sizeBytes || 0), 0),
      entries: Object.values(metrics).reduce((sum, m) => sum + (m.entries || 0), 0)
    };

    return metrics;
  }

  /**
   * Count entries in memory file
   * @param {Object} content - Memory file content
   * @returns {number} - Entry count
   */
  countEntries(content) {
    if (content.memory_bank?.entries) {
      return content.memory_bank.entries.length;
    }
    if (content.knowledge_base?.entries) {
      return content.knowledge_base.entries.length;
    }
    if (content.behaviors) {
      return Object.keys(content.behaviors).length;
    }
    if (Array.isArray(content)) {
      return content.length;
    }
    return 0;
  }

  countAgentStatuses(entries) {
    const counts = { ok: 0, error: 0, pending: 0 };
    for (const entry of entries) {
      const status = entry.metrics?.status || entry.status || 'unknown';
      if (status === 'ok' || status === 'completed') {
        counts.ok++;
      } else if (status === 'error' || status === 'failed') {
        counts.error++;
      } else {
        counts.pending++;
      }
    }
    return counts;
  }

  /**
   * Get agent activity metrics
   * @returns {Object} - Agent metrics
   */
  getAgentMetrics() {
    const agentMemoryPath = path.join(this.memoryDir, 'agentMemory.json');

    const metrics = {
      totalExecutions: 0,
      byAgent: {},
      recentActivity: [],
      statusCounts: {
        ok: 0,
        error: 0,
        pending: 0
      }
    };

    try {
      if (fs.existsSync(agentMemoryPath)) {
        const content = readJson(agentMemoryPath);
        const entries = content.memory_bank?.entries || [];

        metrics.totalExecutions = entries.length;

        for (const entry of entries) {
          const agentName = entry.agent || 'unknown';
          metrics.byAgent[agentName] = (metrics.byAgent[agentName] || 0) + 1;
        }

        metrics.statusCounts = this.countAgentStatuses(entries);
        metrics.recentActivity = entries.slice(-5).map(e => ({
          id: e.id,
          agent: e.agent,
          timestamp: e.timestamp,
          status: e.metrics?.status || e.status
        }));
      }
    } catch (e) {
      metrics.error = e.message;
    }

    return metrics;
  }

  /**
   * Get command execution metrics
   * @returns {Object} - Command metrics
   */
  getCommandMetrics() {
    const metrics = {
      totalCommands: 0,
      byType: {},
      averageDuration: 0,
      recentCommands: []
    };

    // Check for executor progress file
    const progressPath = path.join(this.frameworkDir, 'commands/mais_executor/progress_executor.json');

    try {
      if (fs.existsSync(progressPath)) {
        const content = readJson(progressPath);

        metrics.currentExecution = {
          pipelineId: content.pipeline_id,
          status: content.status,
          progress: content.progress,
          currentPhase: content.current_phase,
          startTime: content.start_time,
          phases: content.phases ? Object.keys(content.phases).length : 0
        };
      }
    } catch (e) {
      // Ignore errors
    }

    return metrics;
  }

  /**
   * Get performance metrics
   * @returns {Object} - Performance metrics
   */
  getPerformanceMetrics() {
    const metrics = {
      process: {
        uptime: process.uptime(),
        memoryUsage: process.memoryUsage(),
        cpuUsage: process.cpuUsage()
      },
      system: {
        platform: process.platform,
        nodeVersion: process.version,
        pid: process.pid
      }
    };

    // Format memory for readability
    metrics.process.memoryUsageMB = {
      rss: Math.round(process.memoryUsage().rss / 1024 / 1024 * 100) / 100,
      heapTotal: Math.round(process.memoryUsage().heapTotal / 1024 / 1024 * 100) / 100,
      heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024 * 100) / 100,
      external: Math.round(process.memoryUsage().external / 1024 / 1024 * 100) / 100
    };

    return metrics;
  }

  /**
   * Start periodic collection
   * @param {number} intervalMs - Collection interval in ms
   * @param {Function} callback - Optional callback on each collection
   */
  startPeriodic(intervalMs = 5000, callback = null) {
    this.stopPeriodic();

    this.interval = setInterval(() => {
      this.collect();
      if (callback) {
        callback(this.metrics);
      }
    }, intervalMs);

    // Initial collection
    this.collect();
    if (callback) {
      callback(this.metrics);
    }
  }

  /**
   * Stop periodic collection
   */
  stopPeriodic() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  /**
   * Register custom collector
   * @param {string} name - Collector name
   * @param {Function} collector - Collector function
   */
  registerCollector(name, collector) {
    this.collectors.set(name, collector);
  }

  /**
   * Unregister custom collector
   * @param {string} name - Collector name
   */
  unregisterCollector(name) {
    this.collectors.delete(name);
  }
}

// Singleton instance
const collector = new MetricsCollector();

// Export
module.exports = {
  MetricsCollector,
  collector
};
