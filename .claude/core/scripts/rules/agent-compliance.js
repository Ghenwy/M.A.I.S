#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * AUDIT-04: Agent Compliance Scorer
 * Calculates CleanCode compliance score for agents based on violation metrics.
 *
 * @version 1.0.0
 * Usage:
 *   node agent-compliance.js                     # Score all agents
 *   node agent-compliance.js --agent mais_back_one  # Score specific agent
 *   node agent-compliance.js --output json       # JSON output
 */

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = process.cwd();
const LOGS_DIR = path.join(PROJECT_ROOT, '.claude/Framework/logs');
const AGENT_MEMORY = path.join(PROJECT_ROOT, '.claude/Memory/agentMemory.json');

// Severity weights for scoring
const SEVERITY_WEIGHTS = {
  CRITICAL: 3.0,
  HIGH: 2.0,
  MEDIUM: 1.0,
  LOW: 0.5,
  INFO: 0.1
};

// Baseline violations per 100 lines (industry standard)
const BASELINE_VIOLATIONS_PER_100_LINES = 0.5;

/**
 * Parse CLI arguments
 */
function parseArgs(argv) {
  const args = { agent: null, output: 'text', verbose: false };
  for (let i = 2; i < argv.length; i++) {
    switch (argv[i]) {
      case '--agent': args.agent = argv[++i]; break;
      case '--output': args.output = argv[++i] || 'text'; break;
      case '--verbose': case '-v': args.verbose = true; break;
    }
  }
  return args;
}

/**
 * Load violation data from logs
 */
function loadViolations(logDir, agentFilter = null) {
  const violations = [];

  if (!fs.existsSync(logDir)) {
    return violations;
  }

  const files = fs.readdirSync(logDir).filter(f => f.endsWith('.log') || f.endsWith('.jsonl'));

  for (const file of files) {
    // Filter by agent if specified
    if (agentFilter && !file.includes(agentFilter)) {
      continue;
    }

    const filePath = path.join(logDir, file);
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const lines = content.trim().split('\n');

      for (const line of lines) {
        if (!line.trim()) continue;

        try {
          const entry = JSON.parse(line);
          if (entry.rule_id || entry.violation_id) {
            violations.push(entry);
          }
        } catch (e) {
          // Skip non-JSON lines
        }
      }
    } catch (e) {
      console.error(`Error reading ${file}: ${e.message}`);
    }
  }

  return violations;
}

/**
 * Estimate lines of code changed by agent (from logs)
 */
function estimateLOC(logDir, agentName) {
  // This is a simplified estimation
  // In production, would parse git logs or CI metrics
  let loc = 0;

  if (!fs.existsSync(logDir)) {
    return 1000; // Default estimate
  }

  const files = fs.readdirSync(logDir).filter(f => f.includes(agentName));

  for (const file of files) {
    try {
      const content = fs.readFileSync(path.join(logDir, file), 'utf8');
      const lines = content.trim().split('\n');

      for (const line of lines) {
        try {
          const entry = JSON.parse(line);
          if (entry.lines_added || entry.loc_changed) {
            loc += entry.lines_added || entry.loc_changed || 0;
          }
        } catch (e) {
          // Skip
        }
      }
    } catch (e) {
      // Skip
    }
  }

  return Math.max(loc, 100); // Minimum 100 LOC
}

/**
 * Calculate compliance score for an agent
 */
function calculateScore(violations, loc) {
  // Group violations by severity
  const bySeverity = {
    CRITICAL: 0,
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
    INFO: 0
  };

  for (const v of violations) {
    const sev = (v.severity || 'MEDIUM').toUpperCase();
    if (bySeverity[sev] !== undefined) {
      bySeverity[sev]++;
    }
  }

  // Calculate weighted violations
  let weightedSum = 0;
  for (const [sev, count] of Object.entries(bySeverity)) {
    weightedSum += count * SEVERITY_WEIGHTS[sev];
  }

  // Normalize by LOC
  const violationsPer100Lines = (weightedSum / Math.max(loc, 100)) * 100;

  // Calculate score (0-100)
  // Score = 100 * (1 - violations_per_100_lines / baseline)
  // Capped at 0 minimum
  const ratio = violationsPer100Lines / BASELINE_VIOLATIONS_PER_100_LINES;
  const rawScore = Math.max(0, 100 * (1 - ratio / 3)); // Allow 3x baseline before 0

  return {
    score: Math.round(rawScore * 10) / 10,
    violationsPer100Lines: Math.round(violationsPer100Lines * 100) / 100,
    bySeverity,
    weightedSum: Math.round(weightedSum * 10) / 10,
    estimatedLOC: loc
  };
}

/**
 * Get grade from score
 */
function getGrade(score) {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

/**
 * Update agentMemory.json with score
 */
function updateAgentMemory(agentName, scoreData) {
  if (!fs.existsSync(AGENT_MEMORY)) {
    return;
  }

  try {
    const memory = JSON.parse(fs.readFileSync(AGENT_MEMORY, 'utf8'));

    // Find or create agent entry
    const key = `compliance_${agentName}`;
    memory[key] = {
      ...scoreData,
      timestamp: new Date().toISOString(),
      agent: agentName
    };

    fs.writeFileSync(AGENT_MEMORY, JSON.stringify(memory, null, 2), 'utf8');
  } catch (e) {
    console.error(`Failed to update agent memory: ${e.message}`);
  }
}

/**
 * Main execution
 */
function main() {
  const args = parseArgs(process.argv);

  // Only print headers in text mode
  if (args.output !== 'json') {
    console.log(`=== AUDIT-04: Agent Compliance Scorer ===`);
    console.log(`Agent: ${args.agent || 'all'}\n`);
  }

  // Get list of agents
  let agents = [];

  if (args.agent) {
    agents = [args.agent];
  } else {
    // Extract unique agents from logs
    if (fs.existsSync(LOGS_DIR)) {
      const files = fs.readdirSync(LOGS_DIR).filter(f => f.endsWith('.log') || f.endsWith('.jsonl'));
      const agentSet = new Set();

      for (const file of files) {
        // Extract agent name from filename pattern
        const match = file.match(/__([a-z_]+)__/);
        if (match) {
          agentSet.add(match[1]);
        }
      }

      agents = Array.from(agentSet);
    }

    if (agents.length === 0) {
      agents = ['mais_back_one', 'mais_front_one', 'mais_qa_one']; // Default agents
    }
  }

  const results = [];

  for (const agent of agents) {
    const violations = loadViolations(LOGS_DIR, agent);
    const loc = estimateLOC(LOGS_DIR, agent);
    const scoreData = calculateScore(violations, loc);

    results.push({
      agent,
      ...scoreData,
      grade: getGrade(scoreData.score),
      violations: violations.length
    });

    // Update memory
    updateAgentMemory(agent, scoreData);
  }

  // Sort by score (descending)
  results.sort((a, b) => b.score - a.score);

  // Output
  if (args.output === 'json') {
    console.log(JSON.stringify({
      generated: new Date().toISOString(),
      agents: results
    }, null, 2));
  } else {
    console.log(`\n=== Compliance Scores ===\n`);
    console.log('Agent                    | Score | Grade | V/100LOC | Violations');
    console.log('-'.repeat(70));

    for (const r of results) {
      console.log(
        `${r.agent.padEnd(24)} | ${r.score.toString().padStart(5)} | ${r.grade.padEnd(5)} | ${r.violationsPer100Lines.toString().padStart(8)} | ${r.violations}`
      );
    }

    console.log('\nLegend: V/100LOC = Weighted violations per 100 lines of code');
    console.log('Grade: A(90+) B(80+) C(70+) D(60+) F(<60)');
  }

  process.exit(0);
}

main();
