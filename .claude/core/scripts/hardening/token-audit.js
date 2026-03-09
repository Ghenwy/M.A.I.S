#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * MAIS+ Token Audit Utilities
 * Helper functions for /mais_token_audit command.
 *
 * DOES NOT execute actions directly - only analysis functions.
 * Actions are performed by the command via Claude.
 */

const fs = require('fs');
const path = require('path');
const { getProjectRoot } = require('../shared/project-root');
const { readJson, ensureDir } = require('../shared/file-utils');

const PROJECT_ROOT = getProjectRoot();

// Token estimation constants (approximate)
const CHARS_PER_TOKEN = 4; // Conservative estimate
const BYTES_PER_TOKEN = 4;

/**
 * Estimate tokens from file size or content
 */
function estimateTokensFromSize(bytes) {
  return Math.ceil(bytes / BYTES_PER_TOKEN);
}

function estimateTokensFromContent(content) {
  return Math.ceil(content.length / CHARS_PER_TOKEN);
}

/**
 * P0: Preflight checks
 */
function preflight() {
  const results = {
    is_mais_project: false,
    claude_dir_exists: false,
    memory_dir_exists: false,
    errors: []
  };

  const claudeDir = path.join(PROJECT_ROOT, '.claude');
  const memoryDir = path.join(claudeDir, 'Memory');

  results.claude_dir_exists = fs.existsSync(claudeDir);
  results.memory_dir_exists = fs.existsSync(memoryDir);

  // Check for MAIS+ markers
  if (results.claude_dir_exists) {
    const agentsDir = path.join(claudeDir, 'agents');
    const commandsDir = path.join(claudeDir, 'commands');
    results.is_mais_project = fs.existsSync(agentsDir) && fs.existsSync(commandsDir);
  }

  if (!results.is_mais_project) {
    results.errors.push('Not a MAIS+ project - .claude/agents and .claude/commands not found');
  }

  return results;
}

/**
 * P1: Inventory CLAUDE.md cascade
 */
function inventoryClaudeCascade() {
  const results = {
    files: [],
    total_lines: 0,
    total_tokens: 0,
    categories: {
      ESSENTIAL: [],    // Must load every session
      REFERENCE: [],    // Optional, domain-specific
      OBSOLETE: []      // Candidates for cleanup
    }
  };

  const claudeFiles = [
    { path: 'CLAUDE.md', category: 'ESSENTIAL', priority: 1 },
    { path: '.claude/CLAUDE.md', category: 'ESSENTIAL', priority: 1 },
    { path: '.claude/agents/CLAUDE.md', category: 'ESSENTIAL', priority: 1 },
    { path: '.claude/commands/CLAUDE.md', category: 'ESSENTIAL', priority: 1 },
    { path: '.claude/core/CLAUDE.md', category: 'ESSENTIAL', priority: 1 },
    { path: '.claude/Framework/CLAUDE.md', category: 'ESSENTIAL', priority: 1 },
    { path: '.claude/Memory/CLAUDE.md', category: 'ESSENTIAL', priority: 1 },
    { path: '.claude/skills/CLAUDE.md', category: 'ESSENTIAL', priority: 1 },
    { path: '.claude/templates/CLAUDE.md', category: 'REFERENCE', priority: 2 },
    { path: '.claude/rules/rules.md', category: 'ESSENTIAL', priority: 1 },
    { path: '.claude/rules/README.md', category: 'REFERENCE', priority: 2 }
  ];

  for (const entry of claudeFiles) {
    const fullPath = path.join(PROJECT_ROOT, entry.path);
    if (fs.existsSync(fullPath)) {
      try {
        const content = fs.readFileSync(fullPath, 'utf8');
        const lines = content.split('\n').length;
        const tokens = estimateTokensFromContent(content);

        results.files.push({
          path: entry.path,
          category: entry.category,
          priority: entry.priority,
          lines,
          tokens,
          size_bytes: Buffer.byteLength(content, 'utf8')
        });

        results.total_lines += lines;
        results.total_tokens += tokens;
        results.categories[entry.category].push(entry.path);
      } catch (e) {
        // Skip unreadable files
      }
    }
  }

  return results;
}

/**
 * P2: Analyze Memory files
 */
function analyzeMemoryFiles() {
  const results = {
    files: [],
    total_size: 0,
    total_tokens: 0,
    issues: []
  };

  const memoryDir = path.join(PROJECT_ROOT, '.claude', 'Memory');
  if (!fs.existsSync(memoryDir)) {
    results.issues.push('Memory directory not found');
    return results;
  }

  const memoryFiles = [
    'agentMemory.json',
    'frameworkMemory.json',
    'maisMemory.json'
  ];

  for (const filename of memoryFiles) {
    const fullPath = path.join(memoryDir, filename);
    if (fs.existsSync(fullPath)) {
      try {
        const stats = fs.statSync(fullPath);
        const content = fs.readFileSync(fullPath, 'utf8');
        const tokens = estimateTokensFromContent(content);
        const parsed = JSON.parse(content);

        // Count entries
        let entryCount = 0;
        if (Array.isArray(parsed.entries)) {
          entryCount = parsed.entries.length;
        } else if (Array.isArray(parsed)) {
          entryCount = parsed.length;
        } else if (typeof parsed === 'object') {
          entryCount = Object.keys(parsed).length;
        }

        const fileInfo = {
          path: `.claude/Memory/${filename}`,
          size_bytes: stats.size,
          tokens,
          entry_count: entryCount,
          last_modified: stats.mtime.toISOString()
        };

        // Flag large files (>100KB = ~25K tokens)
        if (stats.size > 100 * 1024) {
          fileInfo.status = 'CRITICAL';
          fileInfo.recommendation = 'Consider truncating old entries or converting to .toon';
          results.issues.push({
            file: filename,
            severity: 'HIGH',
            message: `Large file (${Math.round(stats.size / 1024)}KB, ~${tokens} tokens)`
          });
        } else if (stats.size > 50 * 1024) {
          fileInfo.status = 'WARNING';
          fileInfo.recommendation = 'Monitor growth, consider .toon conversion';
        } else {
          fileInfo.status = 'OK';
        }

        results.files.push(fileInfo);
        results.total_size += stats.size;
        results.total_tokens += tokens;
      } catch (e) {
        results.issues.push({
          file: filename,
          severity: 'ERROR',
          message: `Failed to read: ${e.message}`
        });
      }
    }
  }

  return results;
}

/**
 * P3: Detect session docs
 */
function detectSessionDocs() {
  const results = {
    files: [],
    total_count: 0,
    by_directory: {},
    by_age: {
      recent_7d: 0,
      recent_30d: 0,
      older_30d: 0,
      older_90d: 0
    },
    issues: []
  };

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  // Search patterns for session files
  const searchDirs = [
    '.claude/Framework/agents',
    '.claude/Framework/commands',
    '.claude/Framework/temp'
  ];

  function scanDir(dir, baseDir = '') {
    const fullPath = path.join(PROJECT_ROOT, dir);
    if (!fs.existsSync(fullPath)) return;

    const entries = fs.readdirSync(fullPath, { withFileTypes: true });
    for (const entry of entries) {
      const relPath = path.join(dir, entry.name);

      if (entry.isDirectory()) {
        scanDir(relPath, path.join(baseDir, entry.name));
      } else if (entry.isFile() && /^session-.*\.md$/i.test(entry.name)) {
        const filePath = path.join(fullPath, entry.name);
        try {
          const stats = fs.statSync(filePath);
          const ageDays = Math.floor((now - stats.mtimeMs) / dayMs);

          const fileInfo = {
            path: relPath,
            size_bytes: stats.size,
            age_days: ageDays,
            last_modified: stats.mtime.toISOString()
          };

          results.files.push(fileInfo);
          results.total_count++;

          // Categorize by directory
          const dirKey = baseDir || 'root';
          if (!results.by_directory[dirKey]) {
            results.by_directory[dirKey] = [];
          }
          results.by_directory[dirKey].push(relPath);

          // Categorize by age
          if (ageDays <= 7) results.by_age.recent_7d++;
          else if (ageDays <= 30) results.by_age.recent_30d++;
          else if (ageDays <= 90) results.by_age.older_30d++;
          else results.by_age.older_90d++;

        } catch (e) {
          // Skip unreadable files
        }
      }
    }
  }

  for (const dir of searchDirs) {
    scanDir(dir);
  }

  // Flag accumulation
  if (results.total_count > 20) {
    results.issues.push({
      severity: 'MEDIUM',
      message: `${results.total_count} session files accumulated`,
      recommendation: 'Consider archiving sessions older than 30 days'
    });
  }

  if (results.by_age.older_90d > 5) {
    results.issues.push({
      severity: 'LOW',
      message: `${results.by_age.older_90d} sessions older than 90 days`,
      recommendation: 'Archive or remove ancient sessions'
    });
  }

  return results;
}

/**
 * P4: Check .claudeignore
 */
function checkClaudeignore() {
  const results = {
    exists: false,
    path: '.claudeignore',
    content: null,
    essential_patterns: {
      node_modules: false,
      dist: false,
      coverage: false,
      cache: false,
      logs: false
    },
    issues: [],
    recommendations: []
  };

  const fullPath = path.join(PROJECT_ROOT, '.claudeignore');

  if (!fs.existsSync(fullPath)) {
    results.exists = false;
    results.issues.push({
      severity: 'CRITICAL',
      message: '.claudeignore does not exist',
      recommendation: 'Create .claudeignore with safe exclusion patterns'
    });
    return results;
  }

  results.exists = true;
  try {
    results.content = fs.readFileSync(fullPath, 'utf8');
    const lines = results.content.split('\n');

    // Check for essential patterns
    for (const line of lines) {
      const trimmed = line.trim().toLowerCase();
      if (trimmed.includes('node_modules')) results.essential_patterns.node_modules = true;
      if (trimmed.includes('dist')) results.essential_patterns.dist = true;
      if (trimmed.includes('coverage')) results.essential_patterns.coverage = true;
      if (trimmed.includes('cache')) results.essential_patterns.cache = true;
      if (trimmed.includes('log')) results.essential_patterns.logs = true;
    }

    // Flag missing patterns
    if (!results.essential_patterns.node_modules) {
      results.recommendations.push('Add node_modules/ to exclude dependencies');
    }
    if (!results.essential_patterns.dist) {
      results.recommendations.push('Add dist/ and build/ to exclude build outputs');
    }
    if (!results.essential_patterns.coverage) {
      results.recommendations.push('Add coverage/ to exclude test artifacts');
    }

  } catch (e) {
    results.issues.push({
      severity: 'ERROR',
      message: `Failed to read .claudeignore: ${e.message}`
    });
  }

  return results;
}

/**
 * P5: Calculate overall score
 */
function calculateScore(data) {
  let score = 100;
  const deductions = [];

  // .claudeignore missing: -30
  if (!data.claudeignore?.exists) {
    score -= 30;
    deductions.push({ reason: 'No .claudeignore', points: 30 });
  }

  // Memory files too large: -5 to -20
  if (data.memory?.total_size > 300 * 1024) {
    score -= 20;
    deductions.push({ reason: 'Memory files > 300KB', points: 20 });
  } else if (data.memory?.total_size > 200 * 1024) {
    score -= 10;
    deductions.push({ reason: 'Memory files > 200KB', points: 10 });
  } else if (data.memory?.total_size > 100 * 1024) {
    score -= 5;
    deductions.push({ reason: 'Memory files > 100KB', points: 5 });
  }

  // Session accumulation: -5 to -15
  if (data.sessions?.total_count > 30) {
    score -= 15;
    deductions.push({ reason: '>30 session files', points: 15 });
  } else if (data.sessions?.total_count > 20) {
    score -= 10;
    deductions.push({ reason: '>20 session files', points: 10 });
  } else if (data.sessions?.total_count > 10) {
    score -= 5;
    deductions.push({ reason: '>10 session files', points: 5 });
  }

  // CLAUDE.md cascade size: -5 to -10
  if (data.cascade?.total_tokens > 30000) {
    score -= 10;
    deductions.push({ reason: 'CLAUDE.md cascade > 30K tokens', points: 10 });
  } else if (data.cascade?.total_tokens > 20000) {
    score -= 5;
    deductions.push({ reason: 'CLAUDE.md cascade > 20K tokens', points: 5 });
  }

  return {
    score: Math.max(0, score),
    deductions,
    grade: score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 60 ? 'D' : 'F'
  };
}

/**
 * P6: Generate report JSON
 */
function generateReport(data, outputPath) {
  const report = {
    timestamp: new Date().toISOString(),
    summary: {
      total_estimated_tokens: (data.cascade?.total_tokens || 0) + (data.memory?.total_tokens || 0),
      score: data.score,
      critical_issues: data.issues?.filter(i => i.severity === 'CRITICAL').length || 0,
      high_issues: data.issues?.filter(i => i.severity === 'HIGH').length || 0
    },
    cascade: data.cascade,
    memory: data.memory,
    sessions: data.sessions,
    claudeignore: data.claudeignore,
    score_details: data.scoreDetails,
    recommendations: data.recommendations || []
  };

  if (outputPath) {
    ensureDir(path.dirname(outputPath));
    fs.writeFileSync(outputPath, JSON.stringify(report, null, 2));
  }

  return report;
}

/**
 * CLI entry point
 */
function main() {
  const args = process.argv.slice(2);
  const command = args[0] || 'full';

  switch (command) {
    case 'preflight':
      console.log(JSON.stringify(preflight(), null, 2));
      break;

    case 'cascade':
      console.log(JSON.stringify(inventoryClaudeCascade(), null, 2));
      break;

    case 'memory':
      console.log(JSON.stringify(analyzeMemoryFiles(), null, 2));
      break;

    case 'sessions':
      console.log(JSON.stringify(detectSessionDocs(), null, 2));
      break;

    case 'claudeignore':
      console.log(JSON.stringify(checkClaudeignore(), null, 2));
      break;

    case 'full':
    default:
      const cascade = inventoryClaudeCascade();
      const memory = analyzeMemoryFiles();
      const sessions = detectSessionDocs();
      const claudeignore = checkClaudeignore();

      const allIssues = [
        ...(memory.issues || []),
        ...(sessions.issues || []),
        ...(claudeignore.issues || [])
      ];

      const data = {
        cascade,
        memory,
        sessions,
        claudeignore,
        issues: allIssues
      };

      data.scoreDetails = calculateScore(data);
      data.score = data.scoreDetails.score;

      // Generate recommendations
      data.recommendations = [];

      if (!claudeignore.exists) {
        data.recommendations.push({
          priority: 'P0',
          action: 'create_claudeignore',
          description: 'Create .claudeignore with safe patterns',
          estimated_savings: '10-30% context reduction'
        });
      }

      if (memory.total_size > 100 * 1024) {
        data.recommendations.push({
          priority: 'P1',
          action: 'convert_memory_toon',
          description: 'Convert Memory JSON files to TOON format',
          estimated_savings: '30-60% token reduction'
        });
      }

      if (sessions.by_age.older_30d > 5) {
        data.recommendations.push({
          priority: 'P2',
          action: 'archive_sessions',
          description: `Archive ${sessions.by_age.older_30d} sessions older than 30 days`,
          estimated_savings: 'Reduces Framework/ scanning overhead'
        });
      }

      console.log(JSON.stringify(data, null, 2));
      break;
  }
}

module.exports = {
  preflight,
  inventoryClaudeCascade,
  analyzeMemoryFiles,
  detectSessionDocs,
  checkClaudeignore,
  calculateScore,
  generateReport,
  estimateTokensFromSize,
  estimateTokensFromContent
};

if (require.main === module) {
  main();
}
