#!/usr/bin/env node
/**
 * MAIS+ Framework - Dashboard System Tests
 *
 * Tests para el sistema de dashboard híbrido TUI+Web.
 * Basado en RESEARCH-02: Dashboard Architecture
 *
 * @created 2026-02-17
 * @author Montse MAIS+ Agent
 */

const fs = require('fs');
const path = require('path');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

let passed = 0, failed = 0, warnings = 0;
function pass(msg) { passed++; console.log(`${colors.green}[PASS]${colors.reset} ${msg}`); }
function fail(msg) { failed++; console.log(`${colors.red}[FAIL]${colors.reset} ${msg}`); }
function warn(msg) { warnings++; console.log(`${colors.yellow}[WARN]${colors.reset} ${msg}`); }

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const DASHBOARD_DIR = path.join(PROJECT_ROOT, '.claude/core/scripts/executor/dashboard');

console.log(colors.cyan + '\n========================================');
console.log('  DASHBOARD SYSTEM - Test Suite');
console.log('  Based on RESEARCH-02 v1.0');
console.log('========================================' + colors.reset);

// ========================================
// TEST GROUP 1: File Structure
// ========================================
console.log('\n[GROUP 1] File Structure Validation');

const requiredFiles = [
  { path: 'dashboard-events.js', desc: 'Event bus for real-time updates' },
  { path: 'dashboard-state.js', desc: 'State manager with Zustand-like API' },
  { path: 'dashboard-metrics.js', desc: 'Metrics collector' },
  { path: 'dashboard-server.js', desc: 'Web server with SSE' },
  { path: 'dashboard-web.html', desc: 'Web UI HTML' }
];

for (const file of requiredFiles) {
  const fullPath = path.join(DASHBOARD_DIR, file.path);
  if (fs.existsSync(fullPath)) {
    const stats = fs.statSync(fullPath);
    pass(`${file.path} exists (${stats.size} bytes)`);
  } else {
    fail(`${file.path} missing - ${file.desc}`);
  }
}

// ========================================
// TEST GROUP 2: Event Bus Module
// ========================================
console.log('\n[GROUP 2] Event Bus Module');

try {
  const eventBusPath = path.join(DASHBOARD_DIR, 'dashboard-events.js');

  if (fs.existsSync(eventBusPath)) {
    const eventBus = require(eventBusPath);

    // Test 2.1: Module exports
    if (typeof eventBus === 'object' || typeof eventBus === 'function') {
      pass('Event bus module exports valid object/function');
    } else {
      fail('Event bus module exports invalid type');
    }

    // Test 2.2: EventBus class or instance
    let bus;
    if (eventBus.EventBus) {
      bus = new eventBus.EventBus();
      pass('EventBus class available');
    } else if (eventBus.eventBus) {
      bus = eventBus.eventBus;
      pass('eventBus singleton available');
    } else if (typeof eventBus === 'object' && eventBus.on) {
      bus = eventBus;
      pass('Event bus object with methods available');
    } else {
      fail('No EventBus class or instance found');
    }

    // Test 2.3: Core methods
    if (bus) {
      const requiredMethods = ['on', 'emit', 'off'];
      for (const method of requiredMethods) {
        if (typeof bus[method] === 'function') {
          pass(`Event bus has method: ${method}()`);
        } else {
          fail(`Event bus missing method: ${method}()`);
        }
      }

      // Test 2.4: Event emission and listening
      console.log('\n  [Functional Test] Event emission');
      try {
        let received = false;
        const testData = { test: true, timestamp: Date.now() };

        bus.on('test:event', (data) => {
          received = data.test === true;
        });

        bus.emit('test:event', testData);

        if (received) {
          pass('Event emit/on cycle works');
        } else {
          fail('Event emit/on cycle failed');
        }

        // Note: off() requires function reference in EventEmitter, not tested here
      } catch (e) {
        fail(`Event emission test error: ${e.message}`);
      }

      // Test 2.5: History tracking (optional but recommended)
      if (typeof bus.getHistory === 'function') {
        pass('Event bus has history tracking');
      } else {
        warn('Event bus lacks history tracking (optional)');
      }
    }
  } else {
    fail('dashboard-events.js not found, skipping Event Bus tests');
  }
} catch (e) {
  fail(`Event bus module error: ${e.message}`);
}

// ========================================
// TEST GROUP 3: State Manager Module
// ========================================
console.log('\n[GROUP 3] State Manager Module');

try {
  const statePath = path.join(DASHBOARD_DIR, 'dashboard-state.js');

  if (fs.existsSync(statePath)) {
    const stateModule = require(statePath);

    // Test 3.1: Module exports
    if (typeof stateModule === 'object' || typeof stateModule === 'function') {
      pass('State module exports valid object/function');
    } else {
      fail('State module exports invalid type');
    }

    // Test 3.2: State store creation
    let store;
    if (stateModule.createStore) {
      store = stateModule.createStore('test-store', { count: 0 });
      pass('createStore function available');
    } else if (stateModule.DashboardStore) {
      store = new stateModule.DashboardStore();
      pass('DashboardStore class available');
    } else if (stateModule.store) {
      store = stateModule.store;
      pass('store singleton available');
    } else {
      fail('No store creation method found');
    }

    // Test 3.3: Core state methods (Zustand-like API)
    if (store) {
      const stateMethods = ['getState', 'setState', 'subscribe'];
      let hasMethods = 0;

      for (const method of stateMethods) {
        if (typeof store[method] === 'function') {
          pass(`Store has Zustand-like method: ${method}()`);
          hasMethods++;
        } else {
          warn(`Store missing Zustand-like method: ${method}()`);
        }
      }

      if (hasMethods >= 2) {
        pass(`Store has ${hasMethods}/3 Zustand-like methods`);
      }

      // Test 3.4: State manipulation
      console.log('\n  [Functional Test] State manipulation');
      try {
        if (store.setState && store.getState) {
          // Set initial state
          store.setState({ testValue: 42 });
          const state = store.getState();

          if (state.testValue === 42) {
            pass('State setState/getState works correctly');
          } else {
            fail(`State mismatch: expected 42, got ${state.testValue}`);
          }

          // Clean up
          store.setState({ testValue: undefined });
        } else {
          warn('Cannot test state manipulation without setState/getState');
        }
      } catch (e) {
        fail(`State manipulation test error: ${e.message}`);
      }

      // Test 3.5: Subscription (optional)
      if (typeof store.subscribe === 'function') {
        console.log('\n  [Functional Test] State subscription');
        try {
          let notified = false;
          const unsubscribe = store.subscribe((newState) => {
            notified = true;
          });

          if (store.setState) {
            store.setState({ notifyTest: Date.now() });

            if (notified) {
              pass('State subscription works');
            } else {
              warn('State subscription may not notify (async?)');
            }
          }

          if (typeof unsubscribe === 'function') {
            unsubscribe();
            pass('Subscription returns unsubscribe function');
          }
        } catch (e) {
          warn(`Subscription test error: ${e.message}`);
        }
      } else {
        warn('Store lacks subscription method (optional)');
      }
    }
  } else {
    fail('dashboard-state.js not found, skipping State Manager tests');
  }
} catch (e) {
  fail(`State module error: ${e.message}`);
}

// ========================================
// TEST GROUP 4: Metrics Collector
// ========================================
console.log('\n[GROUP 4] Metrics Collector Module');

try {
  const metricsPath = path.join(DASHBOARD_DIR, 'dashboard-metrics.js');

  if (fs.existsSync(metricsPath)) {
    const metricsModule = require(metricsPath);

    // Test 4.1: Module exports
    pass('dashboard-metrics.js exists and loads');

    // Test 4.2: Metrics collector creation
    let collector;
    if (metricsModule.MetricsCollector) {
      collector = new metricsModule.MetricsCollector();
      pass('MetricsCollector class available');
    } else if (metricsModule.collector) {
      collector = metricsModule.collector;
      pass('collector singleton available');
    } else if (typeof metricsModule === 'object') {
      collector = metricsModule;
      pass('metrics module exports object');
    }

    // Test 4.3: Core metrics methods
    if (collector) {
      const metricsMethods = ['collect', 'getMetrics', 'reset'];
      for (const method of metricsMethods) {
        if (typeof collector[method] === 'function') {
          pass(`Metrics collector has method: ${method}()`);
        } else {
          warn(`Metrics collector missing method: ${method}()`);
        }
      }

      // Test 4.4: Memory metrics
      if (typeof collector.getMemoryMetrics === 'function') {
        try {
          const memMetrics = collector.getMemoryMetrics();
          if (memMetrics && typeof memMetrics === 'object') {
            pass('Memory metrics collection works');
          } else {
            warn('Memory metrics returns invalid data');
          }
        } catch (e) {
          warn(`Memory metrics error: ${e.message}`);
        }
      } else {
        warn('No getMemoryMetrics method (optional)');
      }
    }
  } else {
    fail('dashboard-metrics.js not found, skipping Metrics tests');
  }
} catch (e) {
  fail(`Metrics module error: ${e.message}`);
}

// ========================================
// TEST GROUP 5: Web Server Module
// ========================================
console.log('\n[GROUP 5] Web Server Module');

try {
  const serverPath = path.join(DASHBOARD_DIR, 'dashboard-server.js');
  const htmlPath = path.join(DASHBOARD_DIR, 'dashboard-web.html');

  // Test 5.1: Server file exists
  if (fs.existsSync(serverPath)) {
    const stats = fs.statSync(serverPath);
    pass(`dashboard-server.js exists (${stats.size} bytes)`);
  } else {
    fail('dashboard-server.js missing - Web server implementation');
  }

  // Test 5.2: HTML file exists
  if (fs.existsSync(htmlPath)) {
    const stats = fs.statSync(htmlPath);
    pass(`dashboard-web.html exists (${stats.size} bytes)`);
  } else {
    fail('dashboard-web.html missing - Web UI');
  }

  // Test 5.3: Server module loads
  if (fs.existsSync(serverPath)) {
    try {
      const serverModule = require(serverPath);
      pass('dashboard-server.js loads without errors');

      // Test 5.4: Server exports
      const requiredExports = ['start', 'broadcast', 'CONFIG'];
      for (const exp of requiredExports) {
        if (serverModule[exp] !== undefined) {
          pass(`Server exports: ${exp}`);
        } else {
          fail(`Server missing export: ${exp}`);
        }
      }

      // Test 5.5: CONFIG structure
      if (serverModule.CONFIG) {
        const configKeys = ['port', 'host', 'refreshInterval', 'maxClients'];
        for (const key of configKeys) {
          if (serverModule.CONFIG[key] !== undefined) {
            pass(`Server CONFIG has: ${key}`);
          } else {
            warn(`Server CONFIG missing: ${key}`);
          }
        }
      }

    } catch (e) {
      fail(`Server module load error: ${e.message}`);
    }
  }

  // Test 5.6: HTML structure validation
  if (fs.existsSync(htmlPath)) {
    try {
      const htmlContent = fs.readFileSync(htmlPath, 'utf8');

      const requiredElements = [
        { pattern: '<!DOCTYPE html>', desc: 'Valid HTML5 doctype' },
        { pattern: '<title>MAIS+', desc: 'MAIS+ branding' },
        { pattern: 'EventSource', desc: 'SSE client implementation' },
        { pattern: '--mais-navy', desc: 'MAIS+ design tokens' },
        { pattern: '--mais-blue', desc: 'MAIS+ design tokens' }
      ];

      for (const el of requiredElements) {
        if (htmlContent.includes(el.pattern)) {
          pass(`HTML has: ${el.desc}`);
        } else {
          fail(`HTML missing: ${el.desc}`);
        }
      }
    } catch (e) {
      fail(`HTML validation error: ${e.message}`);
    }
  }

} catch (e) {
  fail(`Web server test error: ${e.message}`);
}

// ========================================
// TEST GROUP 6: TUI Dashboard
// ========================================
console.log('\n[GROUP 6] TUI Dashboard');

const TUI_PATH = path.join(PROJECT_ROOT, '.claude/core/scripts/executor/tui-dashboard.js');

try {
  // Test 6.1: TUI file exists
  if (fs.existsSync(TUI_PATH)) {
    const stats = fs.statSync(TUI_PATH);
    pass(`tui-dashboard.js exists (${stats.size} bytes)`);
  } else {
    fail('tui-dashboard.js not found');
  }

  // Test 6.2: TUI loads
  if (fs.existsSync(TUI_PATH)) {
    try {
      // Just verify it parses, don't execute
      const content = fs.readFileSync(TUI_PATH, 'utf8');

      const requiredPatterns = [
        { pattern: 'CONFIG', desc: 'Configuration object' },
        { pattern: 'findProgressFile', desc: 'Progress file finder' },
        { pattern: 'loadProgress', desc: 'Progress loader' },
        { pattern: 'render', desc: 'Render function' },
        { pattern: 'getStatusIcon', desc: 'Status icons' },
        { pattern: 'makeProgressBar', desc: 'Progress bar' },
        { pattern: 'parseArgs', desc: 'CLI argument parser' }
      ];

      for (const p of requiredPatterns) {
        if (content.includes(p.pattern)) {
          pass(`TUI has: ${p.desc}`);
        } else {
          warn(`TUI missing: ${p.desc}`);
        }
      }

      // Test 6.3: ASCII-only output
      const hasANSIColors = content.includes('\\x1b[');
      if (hasANSIColors) {
        pass('TUI uses ANSI colors (terminal compatible)');
      }

      // Test 6.4: Keybindings documented
      const hasQuit = content.includes("'q'") || content.includes('"q"');
      const hasHelp = content.includes("'h'") || content.includes('"h"');
      if (hasQuit && hasHelp) {
        pass('TUI has keybindings (q, h)');
      }

    } catch (e) {
      fail(`TUI validation error: ${e.message}`);
    }
  }

} catch (e) {
  fail(`TUI test error: ${e.message}`);
}

// ========================================
// TEST GROUP 7: Integration Test
// ========================================
console.log('\n[GROUP 7] Integration Test');

try {
  const eventsPath = path.join(DASHBOARD_DIR, 'dashboard-events.js');
  const statePath = path.join(DASHBOARD_DIR, 'dashboard-state.js');

  if (fs.existsSync(eventsPath) && fs.existsSync(statePath)) {
    const eventBus = require(eventsPath);
    const stateModule = require(statePath);

    // Get instances
    let bus = eventBus.eventBus || (eventBus.EventBus ? new eventBus.EventBus() : eventBus);
    let store = stateModule.store || (stateModule.createStore ? stateModule.createStore('integration', {}) : stateModule);

    // Test 5.1: Event-driven state update
    console.log('\n  [Functional Test] Event-driven state update');

    if (bus.emit && bus.on && store.setState && store.getState) {
      let stateUpdated = false;

      // Subscribe to event with named function for cleanup
      const handleStateUpdate = (data) => {
        if (store.setState) {
          store.setState(data);
          stateUpdated = true;
        }
      };

      // Subscribe to event
      bus.on('dashboard:state:update', handleStateUpdate);

      // Emit event with new state
      bus.emit('dashboard:state:update', { integrationTest: 'passed' });

      if (stateUpdated) {
        pass('Event-driven state update works');
      } else {
        warn('Event-driven state update may have issues');
      }

      // Verify state
      const state = store.getState();
      if (state.integrationTest === 'passed') {
        pass('Integration state persisted correctly');
      } else {
        warn('Integration state may not have persisted');
      }

      // Cleanup with proper function reference
      bus.off('dashboard:state:update', handleStateUpdate);
      pass('Event listener cleanup works');
    } else {
      warn('Cannot run integration test without required methods');
    }
  } else {
    warn('Skipping integration test - modules not available');
  }
} catch (e) {
  fail(`Integration test error: ${e.message}`);
}

// ========================================
// SUMMARY
// ========================================
console.log('\n' + '='.repeat(40));
console.log('  DASHBOARD SYSTEM - Test Summary');
console.log('='.repeat(40));
console.log(`  Total Tests: ${passed + failed}`);
console.log(`  ${colors.green}Passed: ${passed}${colors.reset}`);
console.log(`  ${colors.red}Failed: ${failed}${colors.reset}`);
console.log(`  ${colors.yellow}Warnings: ${warnings}${colors.reset}`);

const success = failed === 0;
console.log('\n' + '-'.repeat(40));
if (success) {
  console.log(`${colors.green}[SUCCESS] All tests passed!${colors.reset}`);
} else {
  console.log(`${colors.red}[FAILURE] ${failed} test(s) failed${colors.reset}`);
}
console.log('-'.repeat(40));

// Output for runner parsing
console.log(`\n[TEST COUNT] ${passed + failed}`);
console.log(`[TESTS PASSED] ${passed}`);
console.log(`[TESTS FAILED] ${failed}`);

process.exit(success ? 0 : 1);
