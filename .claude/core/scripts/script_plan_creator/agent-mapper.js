#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * Map domains, stacks, and task types to MAIS agents.
 */

const { parseCliArgs } = require('../shared/arg-parser');

const ARG_DEFS = [
  { flag: '--domain', type: 'string', default: '' },
  { flag: '--stack', type: 'string', default: '' },
  { flag: '--task-type', type: 'string', default: '' },
  { flag: '--output', type: 'string', default: 'json', aliases: ['-o'] },
  { flag: '--help', type: 'boolean', default: false, aliases: ['-h'] }
];

const STACK_ALIASES = {
  js: 'javascript',
  ts: 'typescript',
  node: 'nodejs',
  'node.js': 'nodejs',
  'react.js': 'react',
  'rn': 'react-native',
  py: 'python',
  golang: 'go'
};

const FRONTEND_TECH = new Set([
  'react', 'react-native', 'vue', 'svelte', 'sveltekit', 'nextjs', 'nuxt', 'angular', 'astro',
  'javascript', 'typescript', 'html', 'css', 'tailwind', 'vite', 'flutter'
]);
const BACKEND_TECH = new Set([
  'nodejs', 'python', 'go', 'java', 'dotnet', 'ruby', 'php', 'rust',
  'express', 'fastify', 'nestjs', 'koa', 'django', 'fastapi', 'flask',
  'spring', 'rails', 'laravel', 'graphql', 'trpc'
]);
const DATA_TECH = new Set(['postgresql', 'mysql', 'mongodb', 'redis', 'sqlite']);
const INFRA_TECH = new Set(['aws', 'gcp', 'azure', 'docker', 'kubernetes', 'terraform']);

const DOMAIN_TO_AGENT = {
  frontend: { primary: 'mais_front_one', secondary: 'mais_styles_one' },
  backend: { primary: 'mais_back_one', secondary: 'mais_back_two' },
  qa: { primary: 'mais_qa_one', secondary: 'mais_qa_two' },
  security: { primary: 'mais_sec_one', secondary: 'mais_sec_two' },
  infra: { primary: 'mais_ops_docs_one', secondary: 'mais_tech_one' },
  documentation: { primary: 'mais_ops_docs_one', secondary: 'mais_tech_one' }
};

const TASK_TYPE_TO_AGENT = {
  qa: { primary: 'mais_qa_one', secondary: 'mais_qa_two', domains: ['qa'] },
  testing: { primary: 'mais_qa_one', secondary: 'mais_qa_two', domains: ['qa'] },
  security: { primary: 'mais_sec_one', secondary: 'mais_sec_two', domains: ['security'] },
  docs: { primary: 'mais_ops_docs_one', secondary: 'mais_tech_one', domains: ['documentation'] },
  documentation: { primary: 'mais_ops_docs_one', secondary: 'mais_tech_one', domains: ['documentation'] }
};

function printUsage() {
  console.log(`
MAIS+ Agent Mapper

Usage:
  node .claude/core/scripts/script_plan_creator/agent-mapper.js --domain frontend --output json
  node .claude/core/scripts/script_plan_creator/agent-mapper.js --stack "react,nodejs" --output json
  node .claude/core/scripts/script_plan_creator/agent-mapper.js --task-type qa --output json
`);
}

function normalizeToken(token) {
  const lower = String(token || '').trim().toLowerCase();
  return STACK_ALIASES[lower] || lower;
}

function parseStack(stack) {
  return String(stack || '')
    .split(',')
    .map(normalizeToken)
    .filter(Boolean);
}

function inferDomains(tokens) {
  const domains = [];
  if (tokens.some((token) => FRONTEND_TECH.has(token))) {
    domains.push('frontend');
  }
  if (tokens.some((token) => BACKEND_TECH.has(token))) {
    domains.push('backend');
  }
  if (tokens.some((token) => DATA_TECH.has(token))) {
    domains.push('data');
  }
  if (tokens.some((token) => INFRA_TECH.has(token))) {
    domains.push('infra');
  }
  const onlyData = domains.length === 1 && domains[0] === 'data';
  if (onlyData) {
    // A database on its own is backend work.
    domains.unshift('backend');
  }
  return domains;
}

function buildResponse(payload, output) {
  if (output === 'text') {
    console.log(`valid: ${payload.valid}`);
    console.log(`primary_agent: ${payload.primary_agent || 'n/a'}`);
    console.log(`secondary_agent: ${payload.secondary_agent || 'n/a'}`);
    console.log(`domains: ${(payload.domains || []).join(', ')}`);
    return;
  }
  console.log(JSON.stringify(payload, null, 2));
}

/**
 * Agents for each domain found in the stack. The data layer has no agent of its own:
 * it belongs to backend.
 */
function agentsByDomain(domains) {
  const byDomain = {};
  for (const domain of domains) {
    const agentDomain = domain === 'data' ? 'backend' : domain;
    const mapped = DOMAIN_TO_AGENT[agentDomain];
    byDomain[domain] = { primary: mapped.primary, secondary: mapped.secondary };
  }
  return byDomain;
}

/**
 * A stack that spans frontend and backend is multi-domain: the plan needs one agent per
 * subphase domain, not a single agent for everything. Returns null for a single-domain
 * stack, which the caller resolves.
 */
function mapStackDomains(stackTokens, domains) {
  const workDomains = domains.filter((domain) => domain !== 'data');
  if (workDomains.length < 2 || domains.length >= 3) {
    return null;
  }
  const byDomain = agentsByDomain(domains);
  const leadDomain = workDomains.includes('backend') ? 'backend' : workDomains[0];
  return {
    valid: true,
    source: 'stack',
    stack: stackTokens,
    domains,
    multi_domain: true,
    primary_agent: byDomain[leadDomain].primary,
    secondary_agent: byDomain[leadDomain].secondary,
    agents_by_domain: byDomain
  };
}

function mapAgent(args) {
  const taskType = normalizeToken(args['task-type']);
  if (taskType && TASK_TYPE_TO_AGENT[taskType]) {
    const mapped = TASK_TYPE_TO_AGENT[taskType];
    return {
      valid: true,
      source: 'task-type',
      task_type: taskType,
      primary_agent: mapped.primary,
      secondary_agent: mapped.secondary,
      domains: mapped.domains,
      multi_domain: false
    };
  }

  const domain = normalizeToken(args.domain);
  if (domain && DOMAIN_TO_AGENT[domain]) {
    const mapped = DOMAIN_TO_AGENT[domain];
    return {
      valid: true,
      source: 'domain',
      domain,
      primary_agent: mapped.primary,
      secondary_agent: mapped.secondary,
      domains: [domain],
      multi_domain: false
    };
  }

  const stackTokens = parseStack(args.stack);
  const domains = inferDomains(stackTokens);
  const stackResult = mapStackDomains(stackTokens, domains);
  if (stackResult) {
    return stackResult;
  }

  if (domains.length >= 3) {
    return {
      valid: true,
      source: 'stack',
      stack: stackTokens,
      domains,
      multi_domain: true,
      primary_agent: 'mais_cto',
      secondary_agent: 'mais_tech_excell'
    };
  }

  if (domains.includes('backend')) {
    return {
      valid: true,
      source: 'stack',
      stack: stackTokens,
      domains,
      multi_domain: false,
      primary_agent: 'mais_back_one',
      secondary_agent: domains.includes('data') ? 'mais_back_two' : null
    };
  }

  if (domains.includes('frontend')) {
    return {
      valid: true,
      source: 'stack',
      stack: stackTokens,
      domains,
      multi_domain: false,
      primary_agent: 'mais_front_one',
      secondary_agent: 'mais_styles_one'
    };
  }

  if (domains.includes('infra')) {
    return {
      valid: true,
      source: 'stack',
      stack: stackTokens,
      domains,
      multi_domain: false,
      primary_agent: 'mais_ops_docs_one',
      secondary_agent: 'mais_tech_one'
    };
  }

  return {
    valid: false,
    error: 'AGENT-MAP-NOT-FOUND',
    message: 'Unable to infer agent from the provided input',
    domains
  };
}

function main() {
  const args = parseCliArgs(ARG_DEFS, process.argv.slice(2));
  if (args.help) {
    printUsage();
    process.exit(0);
  }

  if (!args.domain && !args.stack && !args['task-type']) {
    printUsage();
    process.exit(1);
  }

  const payload = mapAgent(args);
  buildResponse(payload, args.output);
  process.exit(payload.valid ? 0 : 1);
}

if (require.main === module) {
  main();
}

module.exports = {
  normalizeToken,
  parseStack,
  inferDomains,
  mapAgent
};
