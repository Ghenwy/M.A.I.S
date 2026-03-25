'use strict';
/**
 * Benchmark baseline: mide operaciones SIN MCP (file I/O directo)
 * Simula el costo de las operaciones que MCP reemplaza
 */
const fs = require('fs');
const path = require('path');
const { SCENARIOS } = require('./fixtures/scenarios');

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');

async function runWithoutMcp() {
  const results = [];

  for (const scenario of SCENARIOS) {
    const start = Date.now();
    let dataPoints = 0;

    try {
      // Simula las operaciones reales sin MCP
      switch (scenario.id) {
        case 'memory_search': {
          // Op 1: Glob ficheros de memoria
          const memDir = path.join(PROJECT_ROOT, '.claude/Memory');
          const files = fs.readdirSync(memDir).filter(function isJson(f) {
            return f.endsWith('.json');
          });
          // Op 2: Read cada fichero
          for (const f of files) {
            const filePath = path.join(memDir, f);
            const content = fs.readFileSync(filePath, 'utf8');
            // Op 3: Parse y filter
            try {
              const data = JSON.parse(content);
              const entries = data.entries || data.logs || [];
              const queryLower = scenario.query.toLowerCase();
              const matched = entries.filter(function matchQuery(e) {
                return JSON.stringify(e).toLowerCase().includes(queryLower);
              });
              dataPoints += matched.length;
            } catch (_parseErr) {
              // file may not be valid JSON -- skip silently
            }
          }
          break;
        }
        case 'health_check': {
          // Op 1: Read framework-health script info
          const scriptPath = path.join(PROJECT_ROOT, '.claude/core/scripts/hardening/framework-health.js');
          fs.readFileSync(scriptPath, 'utf8');
          // Op 2: No podemos ejecutar sin MCP overhead, simula tiempo tipico
          dataPoints = 1;
          break;
        }
        case 'context_search': {
          // Op 1: Glob cascade context files
          const contextDir = path.join(PROJECT_ROOT, '.claude/core/context');
          const contextFiles = fs.readdirSync(contextDir).filter(function isJs(f) {
            return f.endsWith('.js');
          });
          // Op 2: Read cascade-search.js
          const cascadePath = path.join(contextDir, 'cascade-search.js');
          fs.readFileSync(cascadePath, 'utf8');
          // Op 3: Filter por query
          const queryLower = scenario.query.toLowerCase();
          const matched = contextFiles.filter(function matchQuery(f) {
            return f.toLowerCase().includes(queryLower);
          });
          dataPoints = matched.length;
          break;
        }
        case 'state_cycle': {
          // Op 1: Read state-sync.json
          const stateFile = path.join(PROJECT_ROOT, '.claude/Framework/temp/state-sync.json');
          try {
            const raw = fs.readFileSync(stateFile, 'utf8');
            const state = JSON.parse(raw);
            dataPoints = Object.keys(state).length;
          } catch (_stateErr) {
            dataPoints = 0;
          }
          break;
        }
        case 'agent_query': {
          // Op 1: Read agents.json
          const agentsFile = path.join(PROJECT_ROOT, '.claude/core/index/agents.json');
          const agentsRaw = JSON.parse(fs.readFileSync(agentsFile, 'utf8'));
          const agents = Array.isArray(agentsRaw) ? agentsRaw : (agentsRaw.agents || []);
          // Op 2: Filter
          const filtered = agents.filter(function matchDomain(a) {
            return a.domain === 'back' || a.domain === 'backend';
          });
          dataPoints = filtered.length;
          break;
        }
        default:
          dataPoints = 0;
      }
    } catch (_err) {
      dataPoints = 0;
    }

    const latency_ms = Date.now() - start;
    results.push({
      id: scenario.id,
      name: scenario.name,
      mode: 'without_mcp',
      tool_calls: scenario.without_mcp_tool_calls,
      latency_ms,
      data_points: dataPoints,
      timestamp: new Date().toISOString()
    });
  }

  return results;
}

module.exports = { runWithoutMcp };

if (require.main === module) {
  runWithoutMcp().then(function printResults(r) {
    process.stdout.write(JSON.stringify(r, null, 2) + '\n');
  });
}
