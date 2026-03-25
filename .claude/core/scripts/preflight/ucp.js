#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * Universal Context Provider (UCP) - MAIS+ Framework
 * Auto-discovers project type, extracts project_name, provides PROJECT_CONTEXT
 *
 * GC2 from 10x Analysis session-1
 *
 * Usage:
 *   node ucp.js              # Output JSON context
 *   node ucp.js --print      # Print PROJECT_CONTEXT block
 *   node ucp.js --env        # Export as env vars
 */

const fs = require('fs');
const path = require('path');
const logger = require('../../utils/logger');

const PROJECT_ROOT = process.cwd();

// Dynamic version reading from CLAUDE.md
function getFrameworkVersion() {
  try {
    const claudeMd = fs.readFileSync(path.join(PROJECT_ROOT, '.claude', 'CLAUDE.md'), 'utf8');
    const versionMatch = claudeMd.match(/v(\d+\.\d+\.\d+)/);
    return versionMatch ? versionMatch[1] : '0.0.0';
  } catch {
    return '0.0.0';
  }
}

// Detector registry: file -> extractor
const DETECTORS = [
  {
    name: 'nodejs',
    files: ['package.json'],
    extract: (content) => {
      try {
        const pkg = JSON.parse(content);
        return pkg.name || null;
      } catch { return null; }
    }
  },
  {
    name: 'java-maven',
    files: ['pom.xml'],
    extract: (content) => {
      const match = content.match(/<artifactId>([^<]+)<\/artifactId>/);
      return match ? match[1] : null;
    }
  },
  {
    name: 'java-gradle',
    files: ['build.gradle', 'build.gradle.kts'],
    extract: (content) => {
      // Try project.name or archiveBaseName
      let match = content.match(/(?:project\s*\.\s*name|rootProject\.name)\s*=\s*['"]([^'"]+)['"]/);
      if (match) return match[1];
      match = content.match(/archiveBaseName\s*=\s*['"]([^'"]+)['"]/);
      return match ? match[1] : null;
    }
  },
  {
    name: 'go',
    files: ['go.mod'],
    extract: (content) => {
      const match = content.match(/module\s+([^\s\n]+)/);
      return match ? path.basename(match[1]) : null;
    }
  },
  {
    name: 'rust',
    files: ['Cargo.toml'],
    extract: (content) => {
      const match = content.match(/name\s*=\s*["']([^"']+)["']/);
      return match ? match[1] : null;
    }
  },
  {
    name: 'python-poetry',
    files: ['pyproject.toml'],
    extract: (content) => {
      const match = content.match(/name\s*=\s*["']([^"']+)["']/);
      return match ? match[1] : null;
    }
  },
  {
    name: 'python-setup',
    files: ['setup.py'],
    extract: (content) => {
      const match = content.match(/name\s*=\s*["']([^"']+)["']/);
      return match ? match[1] : null;
    }
  },
  {
    name: 'php-composer',
    files: ['composer.json'],
    extract: (content) => {
      try {
        const pkg = JSON.parse(content);
        return pkg.name ? pkg.name.split('/')[1] || pkg.name : null;
      } catch { return null; }
    }
  },
  {
    name: 'ruby',
    files: ['Gemfile'],
    extract: (content) => {
      // Gemfile doesn't have a standard name field, look for gemspec
      return null;
    }
  },
  {
    name: 'dart-flutter',
    files: ['pubspec.yaml'],
    extract: (content) => {
      const match = content.match(/^name:\s*(.+)$/m);
      return match ? match[1].trim() : null;
    }
  },
  {
    name: 'dotnet',
    files: ['.csproj', '.fsproj', '.vbproj'],
    extract: (content) => {
      // Find any .csproj file
      return null;
    },
    glob: true
  }
];

function findProjectFiles() {
  const files = fs.readdirSync(PROJECT_ROOT);
  return files;
}

function detectProject() {
  const rootFiles = findProjectFiles();
  const result = {
    project_name: null,
    project_type: null,
    config_file: null,
    detection_method: null
  };

  // Try each detector in order
  for (const detector of DETECTORS) {
    if (detector.glob) {
      // Find matching glob pattern
      const pattern = detector.files[0].replace('.', '\\.');
      const regex = new RegExp(pattern);
      const matched = rootFiles.find(f => regex.test(f));
      if (matched) {
        const content = fs.readFileSync(path.join(PROJECT_ROOT, matched), 'utf8');
        // Special handling for dotnet
        if (detector.name === 'dotnet') {
          result.project_name = path.basename(matched, path.extname(matched));
          result.project_type = 'dotnet';
          result.config_file = matched;
          result.detection_method = 'glob';
          return result;
        }
      }
      continue;
    }

    for (const file of detector.files) {
      const filePath = path.join(PROJECT_ROOT, file);
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        const name = detector.extract(content);
        if (name) {
          result.project_name = name;
          result.project_type = detector.name;
          result.config_file = file;
          result.detection_method = 'config';
          return result;
        }
      }
    }
  }

  // Fallback: folder name
  result.project_name = path.basename(PROJECT_ROOT);
  result.project_type = 'unknown';
  result.config_file = null;
  result.detection_method = 'folder';

  return result;
}

function formatOutput(context, format) {
  if (format === 'print') {
    return `**PROJECT_CONTEXT**: ${context.project_name}
**PROJECT_TYPE**: ${context.project_type}
**CONFIG_FILE**: ${context.config_file || 'none'}
**FRAMEWORK_VERSION**: MAIS+ v10.3.2
**SOT_PATH**: .claude/CLAUDE.md`;
  }

  if (format === 'env') {
    return `MAIS_PROJECT_NAME=${context.project_name}
MAIS_PROJECT_TYPE=${context.project_type}
MAIS_CONFIG_FILE=${context.config_file || ''}`;
  }

  // JSON default
  return JSON.stringify({
    project_context: context,
    framework: 'MAIS+',
    version: getFrameworkVersion(),
    sot_path: '.claude/CLAUDE.md',
    timestamp: new Date().toISOString()
  }, null, 2);
}

function main() {
  const args = process.argv.slice(2);
  const format = args.includes('--print') ? 'print' :
                 args.includes('--env') ? 'env' : 'json';

  const context = detectProject();

}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    logger.error('[ERROR]', error.message);
    process.exit(1);
  }
}
