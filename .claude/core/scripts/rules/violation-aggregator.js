#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * AUDIT-01: Violation Aggregator
 * Aggregates CleanCode violations from logs and generates trend reports.
 *
 * @version 1.0.0
 * Usage:
 *   node violation-aggregator.js                    # Aggregate all logs
 *   node violation-aggregator.js --output json      # JSON output
 *   node violation-aggregator.js --write-memory     # Write to frameworkMemory
 */

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = process.cwd();
const LOGS_DIR = path.join(PROJECT_ROOT, '.claude/Framework/logs');
const REPORTS_DIR = path.join(PROJECT_ROOT, '.claude/Framework/reports/cleancode');
const MEMORY_PATH = path.join(PROJECT_ROOT, '.claude/Memory/frameworkMemory.json');

/**
 * Parse CLI arguments
 */
function parseArgs(argv) {
  const args = { output: 'json', writeMemory: false, verbose: false };
  for (let i = 2; i < argv.length; i++) {
    switch (argv[i]) {
      case '--output': args.output = argv[++i] || 'json'; break;
      case '--write-memory': args.writeMemory = true; break;
      case '--verbose': case '-v': args.verbose = true; break;
    }
  }
  return args;
}

/**
 * Parse JSONL log files
 */
function parseLogFiles(logDir) {
  const violations = [];

  if (!fs.existsSync(logDir)) {
    return violations;
  }

  const files = fs.readdirSync(logDir).filter(f => f.endsWith('.log') || f.endsWith('.jsonl'));

  for (const file of files) {
    const filePath = path.join(logDir, file);
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const lines = content.trim().split('\n');

      for (const line of lines) {
        if (!line.trim()) continue;

        try {
          const entry = JSON.parse(line);

          // Look for violation entries
          if (entry.rule_id || entry.violation_id) {
            violations.push({
              ...entry,
              sourceFile: file
            });
          }
        } catch (e) {
          // Not JSON, skip line
        }
      }
    } catch (e) {
      console.error(`Error reading ${file}: ${e.message}`);
    }
  }

  return violations;
}

/**
 * Aggregate violations by rule
 */
function aggregateByRule(violations) {
  const byRule = {};

  for (const v of violations) {
    const ruleId = v.rule_id || v.violation_id || 'UNKNOWN';
    if (!byRule[ruleId]) {
      byRule[ruleId] = {
        rule_id: ruleId,
        count: 0,
        severity: v.severity || 'unknown',
        examples: []
      };
    }

    byRule[ruleId].count++;

    if (byRule[ruleId].examples.length < 3) {
      byRule[ruleId].examples.push({
        file: v.file || v.path,
        line: v.line,
        message: v.message
      });
    }
  }

  return Object.values(byRule).sort((a, b) => b.count - a.count);
}

/**
 * Aggregate violations by agent
 */
function aggregateByAgent(violations) {
  const byAgent = {};

  for (const v of violations) {
    const agent = v.agent || v.agent_id || 'unknown';
    if (!byAgent[agent]) {
      byAgent[agent] = { agent, count: 0, rules: {} };
    }

    byAgent[agent].count++;
    const ruleId = v.rule_id || v.violation_id || 'UNKNOWN';
    byAgent[agent].rules[ruleId] = (byAgent[agent].rules[ruleId] || 0) + 1;
  }

  return Object.values(byAgent).sort((a, b) => b.count - a.count);
}

/**
 * Aggregate violations by stack/profile
 */
function aggregateByStack(violations) {
  const byStack = {};

  for (const v of violations) {
    const stack = v.profile || v.stack || 'unknown';
    if (!byStack[stack]) {
      byStack[stack] = { stack, count: 0, rules: {} };
    }

    byStack[stack].count++;
    const ruleId = v.rule_id || v.violation_id || 'UNKNOWN';
    byStack[stack].rules[ruleId] = (byStack[stack].rules[ruleId] || 0) + 1;
  }

  return Object.values(byStack).sort((a, b) => b.count - a.count);
}

/**
 * Calculate trends (comparing with previous aggregation)
 */
function calculateTrends(current, previousPath) {
  if (!fs.existsSync(previousPath)) {
    return { status: 'no_baseline', change: 0 };
  }

  try {
    const previous = JSON.parse(fs.readFileSync(previousPath, 'utf8'));
    const prevTotal = previous.summary?.total || 0;
    const currTotal = current.summary?.total || 0;

    return {
      status: 'compared',
      change: currTotal - prevTotal,
      changePercent: prevTotal > 0 ? Math.round(((currTotal - prevTotal) / prevTotal) * 100) : 0
    };
  } catch (e) {
    return { status: 'error', error: e.message };
  }
}

/**
 * Write to frameworkMemory.json
 */
function writeToMemory(aggregates) {
  if (!fs.existsSync(MEMORY_PATH)) {
    fs.mkdirSync(path.dirname(MEMORY_PATH), { recursive: true });
    fs.writeFileSync(MEMORY_PATH, '{}', 'utf8');
  }

  try {
    const memory = JSON.parse(fs.readFileSync(MEMORY_PATH, 'utf8'));
    const id = `K-${Date.now().toString(36).toUpperCase()}`;

    memory[id] = {
      type: 'violation_aggregate',
      timestamp: new Date().toISOString(),
      summary: aggregates.summary,
      topViolations: aggregates.byRule.slice(0, 5)
    };

    fs.writeFileSync(MEMORY_PATH, JSON.stringify(memory, null, 2), 'utf8');
    return id;
  } catch (e) {
    console.error(`Failed to write to memory: ${e.message}`);
    return null;
  }
}

/**
 * Main execution
 */
function main() {
  const args = parseArgs(process.argv);

  // Only print headers in text mode
  if (args.output !== 'json') {
    console.log(`=== AUDIT-01: Violation Aggregator ===`);
    console.log(`Logs directory: ${LOGS_DIR}\n`);
  }

  // Parse logs
  const violations = parseLogFiles(LOGS_DIR);

  if (args.output !== 'json') {
    console.log(`Found ${violations.length} violation entries\n`);
  }

  // Aggregate
  const byRule = aggregateByRule(violations);
  const byAgent = aggregateByAgent(violations);
  const byStack = aggregateByStack(violations);

  const aggregates = {
    generated: new Date().toISOString(),
    summary: {
      total: violations.length,
      uniqueRules: byRule.length,
      uniqueAgents: byAgent.length,
      uniqueStacks: byStack.length
    },
    byRule,
    byAgent,
    byStack,
    trends: null
  };

  // Calculate trends
  const previousPath = path.join(REPORTS_DIR, 'violations-aggregate.json');
  aggregates.trends = calculateTrends(aggregates, previousPath);

  // Write output
  if (!fs.existsSync(REPORTS_DIR)) {
    fs.mkdirSync(REPORTS_DIR, { recursive: true });
  }

  const outputPath = path.join(REPORTS_DIR, 'violations-aggregate.json');
  fs.writeFileSync(outputPath, JSON.stringify(aggregates, null, 2), 'utf8');

  if (args.output !== 'json') {
    console.log(`Output: ${outputPath}\n`);
  }

  // Write to memory if requested
  if (args.writeMemory) {
    const memoryId = writeToMemory(aggregates);
    if (memoryId) {
      console.log(`Written to memory: ${memoryId}`);
    }
  }

  // Summary output
  if (args.output === 'text') {
    console.log(`\n=== Summary ===`);
    console.log(`Total violations: ${aggregates.summary.total}`);
    console.log(`Unique rules: ${aggregates.summary.uniqueRules}`);
    console.log(`Unique agents: ${aggregates.summary.uniqueAgents}`);

    if (byRule.length > 0) {
      console.log(`\nTop 5 rules:`);
      byRule.slice(0, 5).forEach(r => {
        console.log(`  ${r.rule_id}: ${r.count} (${r.severity})`);
      });
    }

    if (aggregates.trends.status === 'compared') {
      console.log(`\nTrend: ${aggregates.trends.change > 0 ? '+' : ''}${aggregates.trends.change} (${aggregates.trends.changePercent}%)`);
    }
  } else {
    console.log(JSON.stringify(aggregates, null, 2));
  }

  process.exit(0);
}

main();
