#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * ignore-generator.js - .claudeignore File Generator
 * MAIS+ Framework v10.3.2
 *
 * Purpose: Generate .claudeignore files with smart defaults
 *
 * Usage:
 *   const { generate } = require('./ignore-generator');
 *   const content = generate(patterns, { mode: 'preview' });
 *
 * @version 1.0.0
 * @license MIT
 */

const fs = require('fs');
const path = require('path');

const { writeFile, fileExists } = require('../../shared/file-utils');
const { getProjectRoot } = require('../../shared/project-root');

/**
 * Base patterns always included
 */
const BASE_PATTERNS = [
  {
    pattern: '# Dependencies',
    type: 'comment',
    priority: 'critical'
  },
  {
    pattern: 'node_modules/',
    type: 'pattern',
    priority: 'critical',
    description: 'Node.js dependencies'
  },
  {
    pattern: '',
    type: 'blank',
    priority: null
  },
  {
    pattern: '# Build outputs',
    type: 'comment',
    priority: 'high'
  },
  {
    pattern: 'dist/',
    type: 'pattern',
    priority: 'high',
    description: 'Distribution builds'
  },
  {
    pattern: 'build/',
    type: 'pattern',
    priority: 'high',
    description: 'Build artifacts'
  },
  {
    pattern: '.next/',
    type: 'pattern',
    priority: 'high',
    description: 'Next.js build output'
  },
  {
    pattern: '.nuxt/',
    type: 'pattern',
    priority: 'high',
    description: 'Nuxt.js build output'
  },
  {
    pattern: 'out/',
    type: 'pattern',
    priority: 'medium',
    description: 'Static site output'
  },
  {
    pattern: '',
    type: 'blank',
    priority: null
  },
  {
    pattern: '# Testing',
    type: 'comment',
    priority: 'medium'
  },
  {
    pattern: 'coverage/',
    type: 'pattern',
    priority: 'medium',
    description: 'Code coverage reports'
  },
  {
    pattern: '.nyc_output/',
    type: 'pattern',
    priority: 'low',
    description: 'NYC test output'
  },
  {
    pattern: 'test-results/',
    type: 'pattern',
    priority: 'low',
    description: 'Test result files'
  },
  {
    pattern: '',
    type: 'blank',
    priority: null
  },
  {
    pattern: '# MAIS+ Framework',
    type: 'comment',
    priority: 'critical'
  },
  {
    pattern: '.claude/Framework/cache/',
    type: 'pattern',
    priority: 'critical',
    description: 'Framework cache'
  },
  {
    pattern: '.claude/Framework/logs/',
    type: 'pattern',
    priority: 'critical',
    description: 'Framework logs'
  },
  {
    pattern: '.claude/Framework/temp/',
    type: 'pattern',
    priority: 'critical',
    description: 'Framework temp files'
  },
  {
    pattern: '*.toon',
    type: 'pattern',
    priority: 'high',
    description: 'TOON format files'
  },
  {
    pattern: '*.toon.gz',
    type: 'pattern',
    priority: 'medium',
    description: 'Compressed TOON files'
  },
  {
    pattern: '',
    type: 'blank',
    priority: null
  },
  {
    pattern: '# Logs and databases',
    type: 'comment',
    priority: 'high'
  },
  {
    pattern: '*.log',
    type: 'pattern',
    priority: 'high',
    description: 'Log files'
  },
  {
    pattern: '*.log.*',
    type: 'pattern',
    priority: 'medium',
    description: 'Rotated logs'
  },
  {
    pattern: '*.sqlite',
    type: 'pattern',
    priority: 'medium',
    description: 'SQLite databases'
  },
  {
    pattern: '*.db',
    type: 'pattern',
    priority: 'low',
    description: 'Database files'
  },
  {
    pattern: '',
    type: 'blank',
    priority: null
  },
  {
    pattern: '# IDE and editor files',
    type: 'comment',
    priority: 'medium'
  },
  {
    pattern: '.vscode/',
    type: 'pattern',
    priority: 'medium',
    description: 'VS Code settings'
  },
  {
    pattern: '.idea/',
    type: 'pattern',
    priority: 'medium',
    description: 'JetBrains IDE settings'
  },
  {
    pattern: '*.swp',
    type: 'pattern',
    priority: 'low',
    description: 'Vim swap files'
  },
  {
    pattern: '*.swo',
    type: 'pattern',
    priority: 'low',
    description: 'Vim swap files'
  },
  {
    pattern: '',
    type: 'blank',
    priority: null
  },
  {
    pattern: '# OS files',
    type: 'comment',
    priority: 'medium'
  },
  {
    pattern: '.DS_Store',
    type: 'pattern',
    priority: 'medium',
    description: 'macOS metadata'
  },
  {
    pattern: 'Thumbs.db',
    type: 'pattern',
    priority: 'low',
    description: 'Windows thumbnail cache'
  },
  {
    pattern: 'desktop.ini',
    type: 'pattern',
    priority: 'low',
    description: 'Windows desktop settings'
  },
  {
    pattern: '',
    type: 'blank',
    priority: null
  },
  {
    pattern: '# Environment and secrets',
    type: 'comment',
    priority: 'critical'
  },
  {
    pattern: '.env.local',
    type: 'pattern',
    priority: 'critical',
    description: 'Local environment'
  },
  {
    pattern: '.env.*.local',
    type: 'pattern',
    priority: 'critical',
    description: 'Environment overrides'
  },
  {
    pattern: '*.pem',
    type: 'pattern',
    priority: 'critical',
    description: 'Certificate files'
  },
  {
    pattern: '*.key',
    type: 'pattern',
    priority: 'critical',
    description: 'Private keys'
  },
  {
    pattern: '',
    type: 'blank',
    priority: null
  },
  {
    pattern: '# Temporary files',
    type: 'comment',
    priority: 'medium'
  },
  {
    pattern: 'tmp/',
    type: 'pattern',
    priority: 'medium',
    description: 'Temp directory'
  },
  {
    pattern: 'temp/',
    type: 'pattern',
    priority: 'medium',
    description: 'Temp directory'
  },
  {
    pattern: '.cache/',
    type: 'pattern',
    priority: 'medium',
    description: 'Cache directory'
  },
  {
    pattern: '*.tmp',
    type: 'pattern',
    priority: 'low',
    description: 'Temp files'
  }
];

/**
 * Generate .claudeignore content
 */
function generate(patterns = [], options = {}) {
  const {
    mode = 'apply', // 'preview', 'apply', 'append'
    includeBase = true,
    aggressive = false
  } = options;

  let content = '';
  const seen = new Set();

  // Add header
  content += '# .claudeignore - MAIS+ Token Optimization\n';
  content += '# Auto-generated: ' + new Date().toISOString() + '\n';
  content += '# This file reduces Claude Code context by excluding generated/large files\n';
  content += '\n';

  // Add base patterns
  if (includeBase) {
    for (const item of BASE_PATTERNS) {
      if (item.type === 'comment') {
        content += `# ${item.pattern.substring(2)}\n`;
      } else if (item.type === 'blank') {
        content += '\n';
      } else if (item.type === 'pattern') {
        // Skip low priority unless aggressive
        if (!aggressive && item.priority === 'low') {
          content += '# ' + item.pattern + ' # ' + item.description + '\n';
        } else {
          content += item.pattern + '\n';
        }
      }
      seen.add(item.pattern);
    }
  }

  // Add detected patterns
  for (const pattern of patterns) {
    if (!seen.has(pattern)) {
      // Determine if pattern should be commented based on confidence
      const confidence = pattern.confidence || 'medium';

      if (confidence === 'high') {
        content += pattern + '\n';
      } else if (confidence === 'medium') {
        content += pattern + '\n';
      } else if (aggressive && confidence === 'low') {
        content += pattern + '\n';
      } else {
        content += '# ' + pattern + ' # Optional\n';
      }

      seen.add(pattern);
    }
  }

  // Add footer
  content += '\n';
  content += '# END OF FILE\n';
  content += '# Patterns above reduce token usage while maintaining project context\n';

  return content;
}

/**
 * Generate with custom patterns
 */
function generateWithCustom(customPatterns, options = {}) {
  const patterns = Array.isArray(customPatterns) ? customPatterns : [customPatterns];
  return generate(patterns, options);
}

/**
 * Apply .claudeignore to project
 */
function apply(content, projectRoot = getProjectRoot(), options = {}) {
  const {
    mode = 'apply',
    backup = true
  } = options;

  const ignorePath = path.join(projectRoot, '.claudeignore');

  // Handle append mode
  if (mode === 'append') {
    if (fileExists(ignorePath)) {
      const existing = fs.readFileSync(ignorePath, 'utf8');
      const existingLines = existing.split('\n').filter(l => l.trim());

      // Backup existing file
      if (backup) {
        const backupPath = ignorePath + '.backup';
        fs.writeFileSync(backupPath, existing, 'utf8');
      }

      // Append new content (skip header in new content)
      const newLines = content.split('\n').slice(4); // Skip header
      const combined = existing + '\n\n# === APPENDED ===\n' + newLines.join('\n');

      fs.writeFileSync(ignorePath, combined, 'utf8');

      return {
        success: true,
        path: ignorePath,
        mode: 'append',
        backup: backup ? ignorePath + '.backup' : null,
        lines: combined.split('\n').length
      };
    }
  }

  // Handle apply mode (overwrite)
  if (mode === 'apply') {
    // Backup existing file
    if (fileExists(ignorePath) && backup) {
      const backupPath = ignorePath + '.backup';
      fs.copyFileSync(ignorePath, backupPath);
    }

    fs.writeFileSync(ignorePath, content, 'utf8');

    return {
      success: true,
      path: ignorePath,
      mode: 'apply',
      backup: (fileExists(ignorePath + '.backup') && backup) ? ignorePath + '.backup' : null,
      lines: content.split('\n').length
    };
  }

  // Preview mode - don't write
  return {
    success: true,
    path: ignorePath,
    mode: 'preview',
    content: content,
    lines: content.split('\n').length
  };
}

/**
 * Generate and apply in one step
 */
function generateAndApply(patterns, projectRoot, options = {}) {
  const content = generate(patterns, options);
  return apply(content, projectRoot, options);
}

module.exports = {
  generate,
  generateWithCustom,
  apply,
  generateAndApply,
  BASE_PATTERNS
};
