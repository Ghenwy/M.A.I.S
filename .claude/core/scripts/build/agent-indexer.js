#!/usr/bin/env node
/**
 * MAIS+ Framework Agent Indexer v2
 * Generates agents.json index with refined heuristics
 *
 * Output: .claude/core/index/agents.json
 */

const fs = require('fs');
const path = require('path');

// Configuration
const AGENTS_DIR = path.join(__dirname, '..', '..', '..', 'agents');
const OUTPUT_FILE = path.join(__dirname, '..', '..', 'index', 'agents.json');
const METADATA_FILE = path.join(__dirname, '..', '..', 'index', 'agents-metadata.json');

// LOC budget per tier (v2.2 spec — sin frontmatter)
const TIER_LOC_BUDGET = { challenger: 200, master: 180, diamond: 160, emerald: 130 };

// Load static metadata (tier, codename, parent, children, domain)
let agentsMetadata = {};
try {
  agentsMetadata = JSON.parse(fs.readFileSync(METADATA_FILE, 'utf8'));
} catch (e) {
  console.warn('[WARN] agents-metadata.json not found, metadata fields will be null');
}

// Refined domain keywords - specific and mutually exclusive where possible
const DOMAIN_KEYWORDS = {
  execution: {
    keywords: ['executor', 'multi-skill', 'haiku', 'legion', 'swarm', 'parallel execution', 'task delegation', 'under orchestrator'],
    weight: 1.0,
    description: 'Task execution under orchestrator command'
  },
  backend: {
    keywords: ['backend', 'api platform', 'endpoint', 'rest', 'graphql', 'migration', 'database', 'db', 'controller', 'service layer'],
    weight: 1.0,
    description: 'Server-side implementation and data'
  },
  frontend: {
    keywords: ['frontend', 'ui platform', 'component', 'react', 'vue', 'angular', 'css', 'tailwind', 'design system', 'token'],
    weight: 1.0,
    description: 'Client-side UI and components'
  },
  mobile: {
    keywords: ['mobile platform', 'react native', 'flutter', 'pwa', 'ios', 'android', 'touch ux', 'device matrix', 'app store'],
    weight: 1.0,
    description: 'Mobile application development'
  },
  qa: {
    keywords: ['quality assurance', 'test', 'testing', 'coverage', 'e2e', 'unit test', 'integration test', 'test pyramid', 'mutation'],
    weight: 1.0,
    description: 'Quality and testing strategy'
  },
  security: {
    keywords: ['security', 'red-team', 'pentest', 'vulnerability', 'devsecops', 'sast', 'dast', 'hardening', 'attack vector'],
    weight: 1.0,
    description: 'Security assessment and hardening'
  },
  sre: {
    keywords: ['sre', 'observability', 'monitoring', 'alerting', 'slo', 'sli', 'incident', 'runbook', 'reliability', 'ops guardian'],
    weight: 1.0,
    description: 'Site reliability and operations'
  },
  architecture: {
    keywords: ['architecture', 'adr', 'system design', 'microservice', 'monolith', 'contract', 'technical excellence', 'solution architect'],
    weight: 1.0,
    description: 'System architecture and design'
  },
  research: {
    keywords: ['research', 'deep research', 'investigate', 'synthesize', 'source validation', 'bibliography', 'wisdom seeker'],
    weight: 1.0,
    description: 'Research and knowledge synthesis'
  },
  orchestration: {
    keywords: ['orchestrat', 'cto-level', 'multi-domain', 'triage', 'dispatch', 'coordinate', 'master orchestrator'],
    weight: 1.0,
    description: 'Agent coordination and dispatch'
  },
  a11y: {
    keywords: ['accessibility', 'wcag', 'a11y', 'screen reader', 'keyboard navigation', 'contrast', 'aria'],
    weight: 0.9,
    description: 'Accessibility compliance'
  },
  i18n: {
    keywords: ['i18n', 'l10n', 'localization', 'locale', 'rtl', 'pluralization', 'translation'],
    weight: 0.9,
    description: 'Internationalization'
  },
  performance: {
    keywords: ['performance', 'optimization', 'profiling', 'latency', 'bundle', 'lcp', 'fid', 'cls', 'throughput'],
    weight: 0.9,
    description: 'Performance optimization'
  }
};

// Manual overrides for known agents
const MANUAL_OVERRIDES = {
  'mais_z_legion1': { primary: 'execution', secondary: null },
  'mais_z_legion2': { primary: 'execution', secondary: null },
  'mais_z_legion3': { primary: 'execution', secondary: null },
  'mais_z_legion4': { primary: 'execution', secondary: null },
  'mais_z_legion5': { primary: 'execution', secondary: null },
  'mais_z_legion6': { primary: 'execution', secondary: null },
  'mais_z_legion7': { primary: 'execution', secondary: null },
  'mais_z_legion8': { primary: 'execution', secondary: null },
  'mais_z_legion9': { primary: 'execution', secondary: null },
  'mais_z_legion10': { primary: 'execution', secondary: null },
  'mais_ops_guardian': { primary: 'sre', secondary: 'backend' },
  'mais_quality_assurance': { primary: 'qa', secondary: 'security' },
  'mais_technical_excellence': { primary: 'architecture', secondary: 'orchestration' },
  'mais_ui_ux_visual': { primary: 'frontend', secondary: 'a11y' },
  'mais_security_specialist': { primary: 'security', secondary: 'compliance' }
};

// Invocation patterns by agent type
function getInvocationPattern(name) {
  const isLegion = name.startsWith('mais_z_legion');
  const isOrchestrator = ['mais_master_orchestrator', 'mais_technical_excellence', 'mais_quality_assurance'].includes(name);

  if (isLegion) {
    return {
      tool: 'Task',
      syntax: `Task(${name}, """TASK: <what>\\nSCOPE: <files>\\nCONSTRAINTS: <not touch>\\nPRIORITY: P0|P1|P2|P3\\nDELIVERABLE: legion-report.yaml, evidence.json""")`,
      parallel: true
    };
  }

  if (isOrchestrator) {
    return {
      tool: 'Task',
      syntax: `Task(${name}, """CONTEXT: <goal/state/constraints>\\nSCOPE: <target/exclusions>\\nDELIVERABLE: <output/evidence>""")`,
      parallel: false,
      canDispatch: true
    };
  }

  return {
    tool: 'Task',
    syntax: `Task(${name}, """<task description>""")`,
    parallel: false
  };
}

// Parse frontmatter from markdown
function parseFrontmatter(content) {
  const normalized = content.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return null;

  const frontmatter = {};
  const lines = match[1].split('\n');
  let currentKey = null;
  let currentValue = '';
  let inMultilineString = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (inMultilineString) {
      if (line.includes('"') && !line.endsWith('\\')) {
        currentValue += ' ' + line.trim();
        frontmatter[currentKey] = currentValue.replace(/^"|"$/g, '').replace(/\s+/g, ' ');
        inMultilineString = false;
        currentKey = null;
        currentValue = '';
      } else {
        currentValue += ' ' + line.trim();
      }
      continue;
    }

    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) continue;

    const key = line.slice(0, colonIndex).trim();
    let value = line.slice(colonIndex + 1).trim();

    if (value.startsWith('[') && value.endsWith(']')) {
      const inner = value.slice(1, -1).trim();
      frontmatter[key] = inner === '' ? [] : inner.split(',').map(s => s.trim().replace(/['"]/g, ''));
    }
    else if (value.startsWith('"')) {
      if (value.endsWith('"') && value.length > 1) {
        frontmatter[key] = value.slice(1, -1);
      } else {
        inMultilineString = true;
        currentKey = key;
        currentValue = value;
      }
    }
    else if (value.startsWith("'") && value.endsWith("'")) {
      frontmatter[key] = value.slice(1, -1);
    }
    else {
      frontmatter[key] = value;
    }
  }

  return frontmatter;
}

// Calculate domain scores
function calculateDomainScores(description) {
  const scores = {};
  const descLower = (description || '').toLowerCase();

  for (const [domain, config] of Object.entries(DOMAIN_KEYWORDS)) {
    let score = 0;

    for (const keyword of config.keywords) {
      const regex = new RegExp(keyword.toLowerCase(), 'gi');
      const matches = (descLower.match(regex) || []).length;
      score += matches;
    }

    scores[domain] = Math.round(score * config.weight * 10) / 10;
  }

  return scores;
}

// Get top 2 scopes
function getTopScopes(scores, n = 2) {
  return Object.entries(scores)
    .filter(([_, score]) => score > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([domain, score]) => ({ domain, score }));
}

// Extract use cases
function extractUseCases(description) {
  const useCases = [];
  const idealForMatch = description.match(/IDEAL FOR:?\s*([^.]*)/i);
  const useWhenMatch = description.match(/USE WHEN[^:]*:?\s*([^.]*)/i);

  if (idealForMatch) {
    const items = idealForMatch[1].split(/,|\band\b/).map(s => s.trim()).filter(s => s.length > 3);
    useCases.push(...items);
  }

  if (useWhenMatch) {
    const items = useWhenMatch[1].split(/,|\band\b/).map(s => s.trim()).filter(s => s.length > 3);
    useCases.push(...items);
  }

  return useCases.slice(0, 5);
}

// Main indexing function
function indexAgents() {
  console.log('MAIS+ Agent Indexer v2');
  console.log('======================');

  const agents = [];
  const files = fs.readdirSync(AGENTS_DIR).filter(f => f.endsWith('.md') && !f.endsWith('.backup.md'));

  console.log(`Found ${files.length} agent files`);

  for (const file of files) {
    const filePath = path.join(AGENTS_DIR, file);
    const content = fs.readFileSync(filePath, 'utf-8');
    const frontmatter = parseFrontmatter(content);

    if (!frontmatter || !frontmatter.name) {
      console.log(`Skipping ${file}: No valid frontmatter`);
      continue;
    }

    const description = frontmatter.description || '';
    const name = frontmatter.name;

    // Check for manual override first
    let topScopes;
    const override = MANUAL_OVERRIDES[name];

    if (override) {
      topScopes = [
        { domain: override.primary, score: 10 },
        override.secondary ? { domain: override.secondary, score: 5 } : null
      ].filter(Boolean);
      console.log(`  [override] ${name}: ${override.primary}${override.secondary ? ', ' + override.secondary : ''}`);
    } else {
      const scores = calculateDomainScores(description);
      topScopes = getTopScopes(scores, 2);
    }

    const useCases = extractUseCases(description);
    const isLegion = name.startsWith('mais_z_legion');
    const isOrchestrator = ['mais_master_orchestrator', 'mais_technical_excellence', 'mais_quality_assurance'].includes(name);

    // v2 hierarchy fields — sourced from agents-metadata.json (not frontmatter)
    const meta = agentsMetadata[name] || {};
    const tier = meta.tier || null;
    const codename = meta.codename || null;
    const parent = meta.parent || null;
    const children = Array.isArray(meta.children) ? meta.children : [];
    const locBudget = tier ? (TIER_LOC_BUDGET[tier] || null) : null;
    const domainField = meta.domain || null;

    const agentEntry = {
      name: name,
      description: description.slice(0, 200) + (description.length > 200 ? '...' : ''),
      tier: tier,
      codename: codename,
      domain: domainField,
      parent: parent,
      children: children,
      loc_budget: locBudget,
      invocation: getInvocationPattern(name),
      scope: {
        primary: topScopes[0] || { domain: 'general', score: 0 },
        secondary: topScopes[1] || null
      },
      useCases: useCases,
      isLegion: isLegion,
      isOrchestrator: isOrchestrator
    };

    agents.push(agentEntry);
    console.log(`Indexed: ${name} [${topScopes.map(s => s.domain).join(', ')}]`);
  }

  // Sort: orchestrators first, then by name
  agents.sort((a, b) => {
    if (a.isOrchestrator && !b.isOrchestrator) return -1;
    if (!a.isOrchestrator && b.isOrchestrator) return 1;
    if (a.isLegion && !b.isLegion) return 1;
    if (!a.isLegion && b.isLegion) return -1;
    return a.name.localeCompare(b.name);
  });

  // Build output
  const byTier = { challenger: 0, master: 0, diamond: 0, emerald: 0 };
  const byDomain = {};
  for (const agent of agents) {
    if (agent.tier && byTier.hasOwnProperty(agent.tier)) {
      byTier[agent.tier]++;
    }
    if (agent.domain) {
      byDomain[agent.domain] = (byDomain[agent.domain] || 0) + 1;
    }
  }

  const output = {
    generated: new Date().toISOString(),
    version: '3.0.0',
    totalAgents: agents.length,
    summary: {
      orchestrators: agents.filter(a => a.isOrchestrator).length,
      legion: agents.filter(a => a.isLegion).length,
      specialists: agents.filter(a => !a.isOrchestrator && !a.isLegion).length,
      byTier: byTier,
      byDomain: byDomain,
      byPrimaryScope: {}
    },
    agents: agents
  };

  // Count by primary scope
  for (const agent of agents) {
    const scope = agent.scope.primary.domain;
    output.summary.byPrimaryScope[scope] = (output.summary.byPrimaryScope[scope] || 0) + 1;
  }

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(output, null, 2));
  console.log(`\nGenerated: ${OUTPUT_FILE}`);
  console.log(`Total: ${agents.length} agents`);

  return output;
}

indexAgents();
