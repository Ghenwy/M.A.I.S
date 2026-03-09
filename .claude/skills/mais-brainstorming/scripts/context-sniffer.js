#!/usr/bin/env node

/**
 * Context Sniffer for Brainstorming
 * Detects project domain and relevant files using Grep
 * Reduces token usage by targeting only relevant files
 * 
 * Usage: node context-sniffer.js <project-root> <keywords>
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Domain patterns mapped to file types
const DOMAIN_PATTERNS = {
  auth: ['**/auth*', '**/login*', '**/user*', '**/session*'],
  dashboard: ['**/dashboard*', '**/ui*', '**/frontend*', '**/view*'],
  api: ['**/api*', '**/backend*', '**/routes*', '**/controller*'],
  database: ['**/db*', '**/sql*', '**/models*', '**/schema*'],
  testing: ['**/test*', '**/spec*', '**/__tests__*'],
  perf: ['**slow*', '**/performance*', '**/optimization*'],
  security: ['**/security*', '**/vulnerab*', '**/auth*']
};

function detectDomain(projectRoot, topic) {
  const topicLower = topic.toLowerCase();
  
  // Check for domain keywords in topic
  for (const [domain, patterns] of Object.entries(DOMAIN_PATTERNS)) {
    if (topicLower.includes(domain)) {
      return domain;
    }
  }
  
  // Fallback: use Grep to find most relevant files
  try {
    const result = execSync(
      `cd "${projectRoot}" && grep -r -l -i "${topic.split(' ')[0]}" --include="*.js" --include="*.ts" --include="*.jsx" --include="*.tsx" -n 1 . 2>/dev/null | head -5`,
      { encoding: 'utf8', maxBuffer: 1024 * 1024 }
    );
    
    if (result.trim()) {
      const files = result.trim().split('\n');
      return inferDomainFromFiles(files);
    }
  } catch (error) {
    // Grep failed, return generic
  }
  
  return 'generic';
}

function inferDomainFromFiles(files) {
  const paths = files.join(' ').toLowerCase();
  
  for (const domain of Object.keys(DOMAIN_PATTERNS)) {
    if (paths.includes(domain)) {
      return domain;
    }
  }
  
  return 'generic';
}

function getRelevantFiles(projectRoot, domain, maxFiles = 5) {
  if (domain === 'generic') {
    // Return recent commits info
    try {
      const result = execSync(
        `cd "${projectRoot}" && git log --oneline -10 --name-only`,
        { encoding: 'utf8', maxBuffer: 1024 * 512 }
      );
      return {
        type: 'commits',
        data: result.trim().split('\n').slice(0, 15)
      };
    } catch (error) {
      return { type: 'error', data: 'Cannot access git history' };
    }
  }
  
  // Get files for specific domain
  const patterns = DOMAIN_PATTERNS[domain] || [];
  const files = [];
  
  for (const pattern of patterns) {
    try {
      const result = execSync(
        `find "${projectRoot}" -name "${pattern.replace('**/', '')}" -type f 2>/dev/null | head -3`,
        { encoding: 'utf8', maxBuffer: 1024 * 64 }
      );
      if (result.trim()) {
        files.push(...result.trim().split('\n'));
      }
      if (files.length >= maxFiles) break;
    } catch (error) {
      // Find failed, continue
    }
  }
  
  return {
    type: 'files',
    domain,
    data: files.slice(0, maxFiles)
  };
}

function main() {
  const projectRoot = process.argv[2] || process.cwd();
  const topic = process.argv[3] || '';
  const outputFile = process.argv[4] || '/dev/stdout';
  
  try {
    const domain = detectDomain(projectRoot, topic);
    const relevant = getRelevantFiles(projectRoot, domain);
    
    const output = {
      domain,
      topic,
      ...relevant,
      timestamp: new Date().toISOString()
    };
    
    fs.writeFileSync(outputFile, JSON.stringify(output, null, 2));
    console.error(`✓ Domain: ${domain}`);
    console.error(`  Type: ${relevant.type}`);
    console.error(`  Items: ${relevant.data.length}`);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { detectDomain, getRelevantFiles };
