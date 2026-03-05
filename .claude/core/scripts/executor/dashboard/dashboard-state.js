#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * MAIS+ Framework - Dashboard State Manager
 *
 * Gestor de estado tipo Zustand para el dashboard.
 * Soporta suscripciones, middleware y persistencia.
 *
 * Based on RESEARCH-02: Dashboard Architecture
 * @created 2026-02-17
 * @author Montse MAIS+ Agent
 * @version 1.0.0
 */

/**
 * @owner mais_ops_docs_one
 * Create a Zustand-like store
 * @param {string} name - Store name
 * @param {Object} initialState - Initial state
 * @param {Object} options - Store options
 * @returns {Object} - Store with getState, setState, subscribe
 */
function createStore(name, initialState = {}, options = {}) {
  let state = { ...initialState };
  const listeners = new Set();
  const middleware = options.middleware || [];
  const persist = options.persist || false;
  const persistKey = `mais_dashboard_${name}`;

  // Load persisted state if enabled
  if (persist && typeof localStorage !== 'undefined') {
    try {
      const saved = localStorage.getItem(persistKey);
      if (saved) {
        state = { ...state, ...JSON.parse(saved) };
      }
    } catch (e) {
      // Ignore persistence errors
    }
  }

  /**
   * Get current state
   * @returns {Object} - Current state
   */
  function getState() {
    return { ...state };
  }

  /**
   * Set state (partial update)
   * @param {Object|Function} partial - New state or updater function
   * @param {Object} replace - Replace options
   */
  function setState(partial, replace = {}) {
    const prevState = { ...state };

    // Handle function updater
    let newState;
    if (typeof partial === 'function') {
      newState = partial(prevState);
    } else {
      newState = partial;
    }

    // Apply middleware
    let processedState = newState;
    for (const mw of middleware) {
      try {
        processedState = mw(processedState, prevState, name);
        if (processedState === null) {
          // Middleware cancelled update
          return;
        }
      } catch (e) {
        console.error(`[DashboardState] Middleware error: ${e.message}`);
      }
    }

    // Apply state update
    if (replace.replace) {
      state = processedState;
    } else {
      state = { ...state, ...processedState };
    }

    // Persist if enabled
    if (persist && typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(persistKey, JSON.stringify(state));
      } catch (e) {
        // Ignore persistence errors
      }
    }

    // Notify listeners
    for (const listener of listeners) {
      try {
        listener(state, prevState);
      } catch (e) {
        console.error(`[DashboardState] Listener error: ${e.message}`);
      }
    }
  }

  /**
   * Subscribe to state changes
   * @param {Function} listener - Callback function
   * @returns {Function} - Unsubscribe function
   */
  function subscribe(listener) {
    listeners.add(listener);

    // Return unsubscribe function
    return () => {
      listeners.delete(listener);
    };
  }

  /**
   * Reset state to initial
   */
  function reset() {
    setState(initialState, { replace: true });
  }

  /**
   * Get store info
   */
  function getInfo() {
    return {
      name,
      listenerCount: listeners.size,
      stateKeys: Object.keys(state),
      persist,
      persistKey
    };
  }

  return {
    getState,
    setState,
    subscribe,
    reset,
    getInfo
  };
}

/**
 * @owner mais_ops_docs_one
 * Dashboard Store - Pre-configured store for dashboard data
 */
function createDashboardStore() {
  return createStore('dashboard', {
    // Executor state
    executor: {
      status: 'IDLE',
      currentPhase: null,
      progress: 0,
      startTime: null,
      endTime: null,
      error: null
    },

    // Agent states
    agents: {},

    // Command history
    commands: [],

    // Memory stats
    memory: {
      agentMemory: { entries: 0, size: 0 },
      frameworkMemory: { entries: 0, size: 0 },
      maisMemory: { entries: 0, size: 0 }
    },

    // Quality gates
    qualityGates: {},

    // Recent events
    recentEvents: [],

    // UI state
    ui: {
      activeTab: 'overview',
      expandedSections: {},
      filters: {}
    }
  });
}

/**
 * @owner mais_ops_docs_one
 * Combine multiple stores
 * @param {Object} stores - Object of stores
 * @returns {Object} - Combined store
 */
function combineStores(stores) {
  const combined = {
    getState: () => {
      const state = {};
      for (const [name, store] of Object.entries(stores)) {
        state[name] = store.getState();
      }
      return state;
    },

    subscribe: (listener) => {
      const unsubscribers = [];

      for (const store of Object.values(stores)) {
        unsubscribers.push(store.subscribe(listener));
      }

      return () => {
        for (const unsub of unsubscribers) {
          unsub();
        }
      };
    },

    reset: () => {
      for (const store of Object.values(stores)) {
        if (store.reset) {
          store.reset();
        }
      }
    }
  };

  // Add direct access to each store's methods
  for (const [name, store] of Object.entries(stores)) {
    combined[`${name}State`] = store.getState;
    combined[`set${name.charAt(0).toUpperCase() + name.slice(1)}`] = store.setState;
  }

  return combined;
}

// Default dashboard store instance
const store = createDashboardStore();

// Export
module.exports = {
  createStore,
  createDashboardStore,
  combineStores,
  store
};
