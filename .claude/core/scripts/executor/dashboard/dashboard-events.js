#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ Framework - Dashboard Event Bus
 *
 * Event bus centralizado para comunicación entre componentes del dashboard.
 * Soporta historial de eventos, múltiples suscriptores y cleanup automático.
 *
 * Based on RESEARCH-02: Dashboard Architecture
 * @created 2026-02-17
 * @author Montse MAIS+ Agent
 * @version 1.0.0
 */

const EventEmitter = require('events');

/**
 * @owner mais_ops_docs_one
 * Dashboard Event Bus - Extends EventEmitter with history and patterns
 */
class DashboardEventBus extends EventEmitter {
  constructor(options = {}) {
    super();

    this.maxHistory = options.maxHistory || 1000;
    this.history = [];
    this.enabled = true;
    this.stats = {
      totalEmitted: 0,
      totalListeners: 0
    };

    // Track listener count
    this.on('newListener', () => {
      this.stats.totalListeners++;
    });

    this.on('removeListener', () => {
      this.stats.totalListeners = Math.max(0, this.stats.totalListeners - 1);
    });
  }

  /**
   * Emit event with history tracking
   * @param {string} event - Event name
   * @param {*} data - Event payload
   * @returns {boolean} - Whether event had listeners
   */
  emitWithHistory(event, data) {
    // Add to history
    const entry = {
      event,
      data: this.safeClone(data),
      timestamp: Date.now()
    };

    this.history.push(entry);

    // Trim history if needed
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }

    this.stats.totalEmitted++;

    return this.emit(event, data);
  }

  /**
   * Standard emit with history (override parent)
   */
  emit(event, data) {
    if (!this.enabled) return false;

    // Also track in history for regular emit
    const entry = {
      event,
      data: this.safeClone(data),
      timestamp: Date.now()
    };

    this.history.push(entry);

    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }

    this.stats.totalEmitted++;

    return super.emit(event, data);
  }

  /**
   * Get events from history
   * @param {number} since - Timestamp to filter from
   * @param {string} eventType - Optional event type filter
   * @returns {Array} - Filtered history
   */
  getHistory(since = 0, eventType = null) {
    let filtered = this.history.filter(e => e.timestamp > since);

    if (eventType) {
      filtered = filtered.filter(e => e.event === eventType);
    }

    return filtered;
  }

  /**
   * Get recent events (last N)
   * @param {number} count - Number of events to return
   * @returns {Array} - Recent events
   */
  getRecent(count = 10) {
    return this.history.slice(-count);
  }

  /**
   * Clear history
   */
  clearHistory() {
    this.history = [];
  }

  /**
   * Get statistics
   * @returns {Object} - Stats object
   */
  getStats() {
    return {
      ...this.stats,
      historySize: this.history.length,
      listenerCount: this.listenerCount('all'),
      enabled: this.enabled
    };
  }

  /**
   * Enable/disable event bus
   * @param {boolean} enabled - Enable state
   */
  setEnabled(enabled) {
    this.enabled = enabled;
  }

  /**
   * Safely clone data to prevent mutation
   * @param {*} data - Data to clone
   * @returns {*} - Cloned data
   */
  safeClone(data) {
    if (data === null || data === undefined) {
      return data;
    }

    try {
      // Handle circular references with JSON
      return JSON.parse(JSON.stringify(data));
    } catch (e) {
      // Return string representation if can't clone
      return String(data);
    }
  }
}

/**
 * @owner mais_ops_docs_one
 * Predefined event types for dashboard
 */
const EVENTS = {
  // Agent events
  AGENT_STATUS: 'agent:status',
  AGENT_PROGRESS: 'agent:progress',
  AGENT_START: 'agent:start',
  AGENT_COMPLETE: 'agent:complete',
  AGENT_ERROR: 'agent:error',

  // Command events
  COMMAND_START: 'command:start',
  COMMAND_PROGRESS: 'command:progress',
  COMMAND_END: 'command:end',
  COMMAND_ERROR: 'command:error',

  // Memory events
  MEMORY_UPDATE: 'memory:update',
  MEMORY_READ: 'memory:read',
  MEMORY_WRITE: 'memory:write',

  // Quality gate events
  QUALITY_GATE_START: 'quality:gate:start',
  QUALITY_GATE_RESULT: 'quality:gate:result',
  QUALITY_GATE_ALL: 'quality:gate:all',

  // Subphase events
  SUBPHASE_START: 'subphase:start',
  SUBPHASE_PROGRESS: 'subphase:progress',
  SUBPHASE_END: 'subphase:end',

  // Dashboard events
  DASHBOARD_CONNECTED: 'dashboard:connected',
  DASHBOARD_DISCONNECTED: 'dashboard:disconnected',
  DASHBOARD_STATE_UPDATE: 'dashboard:state:update',
  DASHBOARD_REFRESH: 'dashboard:refresh',

  // System events
  SYSTEM_ERROR: 'system:error',
  SYSTEM_WARNING: 'system:warning',
  SYSTEM_INFO: 'system:info'
};

/**
 * @owner mais_ops_docs_one
 * Create event data payload
 * @param {string} type - Event type
 * @param {*} payload - Event payload
 * @param {Object} meta - Optional metadata
 * @returns {Object} - Formatted event data
 */
function createEventPayload(type, payload, meta = {}) {
  return {
    type,
    payload,
    timestamp: Date.now(),
    ...meta
  };
}

// Singleton instance
const eventBus = new DashboardEventBus();

// Export
module.exports = {
  DashboardEventBus,
  eventBus,
  EVENTS,
  createEventPayload
};
