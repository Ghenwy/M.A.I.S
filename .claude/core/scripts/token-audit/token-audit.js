#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * token-audit.js - MAIS+ Token Hygiene Auditor
 * v1.0.0
 *
 * Main orchestrator for token audit operations.
 * Subcommands: preflight, cascade, memory, sessions, claudeignore, score, full
 *
 * Usage:
 *   node token-audit.js preflight [--output json|text]
 *   node token-audit.js cascade [--output json|text]
 *   node token-audit.js memory [--output json|text]
 *   node token-audit.js sessions [--output json|text]
 *   node token-audit.js claudeignore [--output json|text]
 *   node token-audit.js score [--output json|text]
 *   node token-audit.js full [--output json|text]
 *   node token-audit.js autonomous [--dry-run] [--timeout <ms>]
 *
 * Exit codes:
 *   0 - Success
 *   1 - Not a MAIS+ project (preflight failed)
 *   2 - Invalid arguments
 *   3 - Runtime error
 */

'use strict';

const fs = require('fs');
const path = require('path');

// Shared utilities
const { readJson, fileExists, ensureDir, readFile } = require('../shared/file-utils');
const { parseCliArgs } = require('../shared/arg-parser');
const { getProjectRoot, getClaudeRoot, getFrameworkRoot } = require('../shared/project-root');

// Constants
const CLAUDE_MD_FILE = '.claude/CLAUDE.md';
const CASCADE_PATTERNS = [
  'CLAUDE.md',
  'agents/CLAUDE.md',
  'commands/CLAUDE.md',
  'core/CLAUDE.md',
  'Framework/CLAUDE.md',
  'Memory/CLAUDE.md',
  'skills/CLAUDE.md',
  'templates/CLAUDE.md',
  'rules/CLAUDE.md'
];

const MEMORY_FILES = [
  'Memory/agentMemory.json',
  'Memory/frameworkMemory.json',
  'Memory/maisMemory.json'
];

const SESSION_PATTERNS = [
  'Framework/agents/**/session-*.md',
  'Framework/commands/**/session-*.md',
  'Framework/reports/**/session-*.json'
];

// Age categories in days
const AGE_CATEGORIES = {
  fresh: 7,
  recent: 30,
  aged: 90,
  stale: Infinity
};

/**
 * Argument definitions
 */
const ARG_DEFS = [
  { flag: '--output', type: 'string', default: 'json', aliases: ['-o'] },
  { flag: '--help', type: 'boolean', default: false, aliases: ['-h'] },
  { flag: '--verbose', type: 'boolean', default: false, aliases: ['-v'] },
  { flag: '--preview', type: 'boolean', default: false },
  { flag: '--dry-run', type: 'boolean', default: false },
  { flag: '--policy', type: 'string', default: 'balanced' },
  { flag: '--apply', type: 'boolean', default: false },
  { flag: '--append', type: 'boolean', default: false },
  { flag: '--aggressive', type: 'boolean', default: false },
  // Schedule options
  { flag: '--daily', type: 'boolean', default: false },
  { flag: '--weekly', type: 'boolean', default: false },
  { flag: '--monthly', type: 'boolean', default: false },
  { flag: '--time', type: 'string', default: '09:00' },
  { flag: '--day', type: 'string', default: '1' },
  { flag: '--run-now', type: 'boolean', default: false },
  { flag: '--status', type: 'boolean', default: false },
  { flag: '--test-notif', type: 'boolean', default: false }
];

/**
 * Output result in specified format
 */
function output(result, format) {
  if (format === 'json') {
    console.log(JSON.stringify(result, null, 2));
  } else {
    outputText(result);
  }
}

/**
 * Output result in text format
 */
function outputText(result) {
  for (const [key, value] of Object.entries(result)) {
    if (typeof value === 'object' && value !== null) {
      console.log(`${key}:`);
      console.log(JSON.stringify(value, null, 2));
    } else {
      console.log(`${key}: ${value}`);
    }
  }
}

/**
 * P0: Preflight check - Verify this is a MAIS+ project
 */
function preflight() {
  const root = getProjectRoot();
  const claudeMdPath = path.join(root, CLAUDE_MD_FILE);
  const isMaisProject = fileExists(claudeMdPath);

  const result = {
    is_mais_project: isMaisProject,
    project_root: root,
    claude_md_exists: isMaisProject,
    timestamp: new Date().toISOString()
  };

  if (!isMaisProject) {
    result.error = 'AUDIT-PREFLIGHT-001: Not a MAIS+ project';
    result.message = 'CLAUDE.md not found in project root';
  }

  return result;
}

/**
 * Estimate token count from string content
 * Rule of thumb: ~4 chars per token
 */
function estimateTokens(content) {
  if (!content) return 0;
  return Math.ceil(content.length / 4);
}

/**
 * P1: Inventory CLAUDE.md Cascade
 */
function cascade() {
  const root = getProjectRoot();
  const claudeRoot = getClaudeRoot();
  const files = [];
  let totalLines = 0;
  let totalTokens = 0;

  for (const pattern of CASCADE_PATTERNS) {
    const filePath = path.join(claudeRoot, pattern);
    if (fileExists(filePath)) {
      try {
        const content = readFile(filePath);
        const lines = content.split('\n').filter(l => l.trim()).length;
        const tokens = estimateTokens(content);
        files.push({
          path: pattern,
          lines: lines,
          tokens: tokens,
          size_bytes: Buffer.byteLength(content, 'utf8')
        });
        totalLines += lines;
        totalTokens += tokens;
      } catch (e) {
        files.push({
          path: pattern,
          error: e.message
        });
      }
    }
  }

  return {
    files: files,
    total_files: files.filter(f => !f.error).length,
    total_lines: totalLines,
    total_tokens: totalTokens,
    note: 'CLAUDE.md cascade is INTACT - analysis only, no modifications'
  };
}

/**
 * P2: Analyze Memory Files
 */
function memory() {
  const claudeRoot = getClaudeRoot();
  const files = [];
  let totalSize = 0;
  let totalTokens = 0;
  const issues = [];

  for (const memFile of MEMORY_FILES) {
    const filePath = path.join(claudeRoot, memFile);
    if (fileExists(filePath)) {
      try {
        const stats = fs.statSync(filePath);
        const content = readFile(filePath);
        const parsed = JSON.parse(content);
        const tokens = estimateTokens(content);

        files.push({
          path: memFile,
          size_bytes: stats.size,
          tokens: tokens,
          entries: Array.isArray(parsed) ? parsed.length :
                   (parsed.entries ? parsed.entries.length : Object.keys(parsed).length)
        });

        totalSize += stats.size;
        totalTokens += tokens;

        // Check for bloat
        if (stats.size > 500 * 1024) { // > 500KB
          issues.push({
            severity: 'MEDIUM',
            file: memFile,
            message: `Memory file exceeds 500KB (${Math.round(stats.size / 1024)}KB)`
          });
        }
      } catch (e) {
        issues.push({
          severity: 'HIGH',
          file: memFile,
          message: `Failed to parse: ${e.message}`
        });
      }
    }
  }

  return {
    files: files,
    total_files: files.length,
    total_size: totalSize,
    total_tokens: totalTokens,
    issues: issues
  };
}

/**
 * Get file age in days
 */
function getFileAge(filePath) {
  try {
    const stats = fs.statSync(filePath);
    const now = Date.now();
    const mtime = stats.mtimeMs;
    return Math.floor((now - mtime) / (1000 * 60 * 60 * 24));
  } catch (e) {
    return -1;
  }
}

/**
 * P3: Detect Session Docs
 */
function sessions() {
  const frameworkRoot = getFrameworkRoot();
  const sessionFiles = [];
  const byAge = {
    recent_7d: 0,
    recent_30d: 0,
    older_30d: 0,
    older_90d: 0
  };
  const byDirectory = {};

  // Scan directories for session files
  const scanDirs = ['agents', 'commands', 'reports'];

  for (const dir of scanDirs) {
    const dirPath = path.join(frameworkRoot, dir);
    if (!fs.existsSync(dirPath)) continue;

    try {
      const entries = fs.readdirSync(dirPath, { withFileTypes: true });

      for (const entry of entries) {
        if (!entry.isDirectory()) continue;

        const subDir = path.join(dirPath, entry.name);
        const subEntries = fs.readdirSync(subDir);

        for (const file of subEntries) {
          if (file.startsWith('session-') && (file.endsWith('.md') || file.endsWith('.json'))) {
            const filePath = path.join(subDir, file);
            const age = getFileAge(filePath);

            if (age >= 0) {
              sessionFiles.push({
                path: path.relative(frameworkRoot, filePath),
                age_days: age
              });

              // Categorize by age
              if (age <= AGE_CATEGORIES.fresh) {
                byAge.recent_7d++;
              } else if (age <= AGE_CATEGORIES.recent) {
                byAge.recent_30d++;
              } else if (age <= AGE_CATEGORIES.aged) {
                byAge.older_30d++;
              } else {
                byAge.older_90d++;
              }

              // Track by directory
              const dirKey = `${dir}/${entry.name}`;
              byDirectory[dirKey] = (byDirectory[dirKey] || 0) + 1;
            }
          }
        }
      }
    } catch (e) {
      // Directory access error - skip
    }
  }

  return {
    total_count: sessionFiles.length,
    by_age: byAge,
    by_directory: byDirectory,
    files: sessionFiles.slice(0, 50), // Limit output
    warning: sessionFiles.length > 20 ? 'Significant session accumulation detected' : null
  };
}

/**
 * P4: Check .claudeignore
 */
function claudeignore() {
  const root = getProjectRoot();
  const ignorePath = path.join(root, '.claudeignore');
  const result = {
    exists: fileExists(ignorePath),
    patterns: 0,
    recommendations: []
  };

  if (result.exists) {
    try {
      const content = readFile(ignorePath);
      const lines = content.split('\n').filter(l => l.trim() && !l.startsWith('#'));
      result.patterns = lines.length;
      result.patterns_list = lines.slice(0, 20);

      // Check for recommended patterns
      const recommendedPatterns = [
        'node_modules/',
        'dist/',
        'build/',
        'coverage/',
        '.claude/Framework/cache/',
        '.claude/Framework/logs/',
        '*.toon',
        '*.log'
      ];

      for (const pattern of recommendedPatterns) {
        if (!lines.some(l => l.includes(pattern.replace('/', '').replace('*', '')))) {
          result.recommendations.push(`Consider adding: ${pattern}`);
        }
      }
    } catch (e) {
      result.error = e.message;
    }
  } else {
    result.recommendations.push('.claudeignore does not exist - CRITICAL');
    result.recommendations.push('Run with --create-ignore to generate');
  }

  return result;
}

/**
 * P5: Calculate overall score
 */
function calculateScore(results) {
  let score = 100;
  const issues = [];

  // Cascade contribution (max -10)
  const cascadeTokens = results.cascade?.total_tokens || 0;
  if (cascadeTokens > 15000) {
    score -= 10;
    issues.push({ severity: 'LOW', message: 'Cascade context exceeds 15K tokens' });
  } else if (cascadeTokens > 10000) {
    score -= 5;
    issues.push({ severity: 'LOW', message: 'Cascade context above 10K tokens' });
  }

  // Memory contribution (max -20)
  const memorySize = results.memory?.total_size || 0;
  if (memorySize > 1024 * 1024) { // > 1MB
    score -= 20;
    issues.push({ severity: 'HIGH', message: 'Memory files exceed 1MB' });
  } else if (memorySize > 512 * 1024) { // > 512KB
    score -= 10;
    issues.push({ severity: 'MEDIUM', message: 'Memory files exceed 512KB' });
  }

  // Sessions contribution (max -20)
  const sessionCount = results.sessions?.total_count || 0;
  if (sessionCount > 50) {
    score -= 20;
    issues.push({ severity: 'HIGH', message: `${sessionCount} session files accumulated` });
  } else if (sessionCount > 20) {
    score -= 10;
    issues.push({ severity: 'MEDIUM', message: `${sessionCount} session files found` });
  }

  // .claudeignore contribution (max -25)
  if (!results.claudeignore?.exists) {
    score -= 25;
    issues.push({ severity: 'CRITICAL', message: '.claudeignore missing' });
  } else if (results.claudeignore?.recommendations?.length > 3) {
    score -= 10;
    issues.push({ severity: 'MEDIUM', message: '.claudeignore incomplete' });
  }

  // Memory issues
  if (results.memory?.issues?.length > 0) {
    for (const issue of results.memory.issues) {
      if (issue.severity === 'HIGH') score -= 5;
      else if (issue.severity === 'MEDIUM') score -= 2;
    }
  }

  // Clamp score
  score = Math.max(0, Math.min(100, score));

  // Determine grade
  let grade = 'F';
  if (score >= 90) grade = 'A';
  else if (score >= 80) grade = 'B';
  else if (score >= 70) grade = 'C';
  else if (score >= 60) grade = 'D';

  return {
    score: score,
    grade: grade,
    issues: issues,
    recommendations: generateRecommendations(results, issues)
  };
}

/**
 * Generate prioritized recommendations
 */
function generateRecommendations(results, issues) {
  const recs = [];

  // Critical: .claudeignore
  if (!results.claudeignore?.exists) {
    recs.push({ priority: 1, action: 'Create .claudeignore', impact: '+25 points' });
  }

  // High: Session archival
  const older30d = results.sessions?.by_age?.older_30d || 0;
  if (results.sessions?.total_count > 20 && older30d > 0) {
    recs.push({
      priority: 2,
      action: `Archive ${older30d} sessions older than 30 days`,
      impact: `-${Math.round(older30d * 0.5)}KB context`
    });
  }

  // Medium: Memory cleanup
  if (results.memory?.total_size > 512 * 1024) {
    recs.push({
      priority: 3,
      action: 'Convert memory files to TOON format',
      impact: '-30-50% memory size'
    });
  }

  // Low: Pattern recommendations
  if (results.claudeignore?.recommendations?.length > 0) {
    recs.push({
      priority: 4,
      action: 'Add missing .claudeignore patterns',
      impact: 'Reduce context scanning'
    });
  }

  return recs;
}

/**
 * P5+P6: Full audit
 */
function full() {
  const preflightResult = preflight();

  if (!preflightResult.is_mais_project) {
    return preflightResult;
  }

  const results = {
    is_mais_project: preflightResult.is_mais_project,
    preflight: preflightResult,
    cascade: cascade(),
    memory: memory(),
    sessions: sessions(),
    claudeignore: claudeignore(),
    timestamp: new Date().toISOString()
  };

  const scoreResult = calculateScore(results);
  results.score = scoreResult.score;
  results.grade = scoreResult.grade;
  results.issues = scoreResult.issues;
  results.recommendations = scoreResult.recommendations;

  return results;
}

/**
 * Show help
 */
function showHelp() {
  console.log(`
MAIS+ Token Audit v1.1.0

Usage:
  node token-audit.js <subcommand> [options]

Subcommands:
  preflight       Check if this is a MAIS+ project
  cascade         Inventory CLAUDE.md cascade files
  memory          Analyze memory files (size, tokens, issues)
  sessions        Detect session documents by age
  claudeignore    Check .claudeignore status
  score           Calculate hygiene score (0-100)
  full            Complete audit with all subcommands
  schedule        Configure scheduled audits
  autonomous      Run autonomous audit engine (with smart defaults & rollback)

  Archive Management:
  archive         Archive sessions based on retention policy
  restore         Restore a session from archive
  archive-list    List all archived sessions
  archive-stats   Get archive statistics

Options:
  --output, -o <format>   Output format: json (default) | text
  --verbose, -v           Verbose output
  --help, -h              Show this help

Schedule Options:
  --daily                 Schedule daily audit
  --weekly                Schedule weekly audit (default: Monday 9am)
  --monthly               Schedule monthly audit (1st of month)
  --time <HH:MM>          Set execution time (default: 09:00)
  --day <0-6>             Set day of week for weekly (0=Sunday, default: 1)
  --run-now               Run audit immediately
  --status                Show schedule status
  --test-notif            Test notification connectivity

Archive Options:
  --policy <name>         Retention policy: conservative (90d) | balanced (30d, default) | aggressive (7d)
  --preview               Preview what would be archived without executing
  --dry-run               Execute without making changes

Autonomous Options:
  --dry-run              Execute without saving results
  --timeout <MS>         Timeout in milliseconds (default: 60000)

Exit Codes:
  0  Success
  1  Not a MAIS+ project
  2  Invalid arguments
  3  Runtime error

Examples:
  node token-audit.js preflight --output json
  node token-audit.js full --output text
  node token-audit.js archive --preview --policy=balanced
  node token-audit.js archive --policy=conservative
  node token-audit.js restore session-20250101-120000
  node token-audit.js archive-list
  node token-audit.js archive-stats
  node token-audit.js autonomous --dry-run --timeout 30000
`);
}

/**
 * Main entry point
 */
async function main() {
  const args = parseCliArgs(ARG_DEFS, process.argv.slice(2));
  const subcommand = args._positional[0];
  const outputFormat = args.output;

  if (args.help) {
    showHelp();
    process.exit(0);
  }

  if (!subcommand) {
    console.error('Error: No subcommand specified');
    showHelp();
    process.exit(2);
  }

  let result;
  let exitCode = 0;

  try {
    switch (subcommand) {
      case 'preflight':
        result = preflight();
        if (!result.is_mais_project) exitCode = 1;
        break;

      case 'cascade':
        result = cascade();
        break;

      case 'memory':
        result = memory();
        break;

      case 'sessions':
        result = sessions();
        break;

      case 'claudeignore':
        result = claudeignore();
        break;

      case 'score':
        // Score requires full context
        const fullResults = full();
        result = {
          score: fullResults.score,
          grade: fullResults.grade,
          issues: fullResults.issues,
          recommendations: fullResults.recommendations
        };
        break;

      case 'full':
        result = full();
        if (!result.is_mais_project) exitCode = 1;
        break;

      case 'archive':
        // Import archival modules
        const sessionArchiver = require('./archival/session-archiver');
        const restoreManager = require('./archival/restore-manager');

        const policy = args.policy || 'balanced';
        const previewMode = args.preview || args['dry-run'];

        if (args.preview) {
          result = sessionArchiver.preview(policy);
        } else {
          result = sessionArchiver.archive(policy, args['dry-run']);
        }
        break;

      case 'restore':
        // Import restore manager
        const restoreMgr = require('./archival/restore-manager');
        const sessionId = args._positional[1];

        if (!sessionId) {
          console.error('Error: restore requires session ID');
          console.error('Usage: node token-audit.js restore <session-id>');
          process.exit(2);
        }

        result = restoreMgr.restore(sessionId, args['dry-run']);
        break;

      case 'archive-list':
        // List archived sessions
        const restoreMgrList = require('./archival/restore-manager');
        result = restoreMgrList.listArchived();
        break;

      case 'archive-stats':
        // Get archive statistics
        const restoreMgrStats = require('./archival/restore-manager');
        result = restoreMgrStats.getArchiveStats();
        break;

      case 'schedule': {
        // Handle scheduler subcommands
        const scheduler = require('./scheduler/audit-scheduler');

        if (args.test_notif) {
          // Test notification
          const { getBridge } = require('./scheduler/notification-bridge');
          const bridge = getBridge();
          const success = await bridge.testConnectivity();
          result = {
            test: 'notification',
            success: success,
            message: success ? 'Notification test successful' : 'Notification test failed'
          };
        } else if (args.status) {
          // Show schedule status
          result = scheduler.getStatus();
        } else if (args.run_now) {
          // Run audit immediately
          result = await scheduler.runNow();
        } else {
          // Schedule audit
          let interval = null;
          if (args.daily) interval = 'daily';
          else if (args.weekly) interval = 'weekly';
          else if (args.monthly) interval = 'monthly';

          if (!interval) {
            result = {
              error: 'SCHEDULE-ERROR-001: No interval specified',
              message: 'Use --daily, --weekly, or --monthly to schedule',
              hint: 'Example: node token-audit.js schedule --weekly --time "09:00"'
            };
            exitCode = 2;
          } else {
            const dayOfWeek = parseInt(args.day, 10);
            const success = await scheduler.schedule(interval, args.time, dayOfWeek);
            result = {
              success: success,
              message: success ? `Audit scheduled: ${interval} at ${args.time}` : 'Failed to schedule audit',
              config: scheduler.getStatus()
            };
          }
        }
        break;
      }

      default:
        console.error(`Error: Unknown subcommand '${subcommand}'`);
        showHelp();
        process.exit(2);
    }

    output(result, outputFormat);
    process.exit(exitCode);

  } catch (e) {
    console.error(`Runtime error: ${e.message}`);
    if (args.verbose) {
      console.error(e.stack);
    }
    process.exit(3);
  }
}

// Export for testing
module.exports = {
  preflight,
  cascade,
  memory,
  sessions,
  claudeignore,
  calculateScore,
  full,
  estimateTokens,
  getFileAge
};

// Run if executed directly
if (require.main === module) {
  main();
}
