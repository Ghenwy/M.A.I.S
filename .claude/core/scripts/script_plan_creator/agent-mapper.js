#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ Agent Mapper v1.0
 * Maps task domain/stack to appropriate MAIS+ agents
 *
 * Usage:
 *   node agent-mapper.js --domain frontend
 *   node agent-mapper.js --stack "react,nodejs"
 *   node agent-mapper.js --domain backend --output json
 *
 * Exit codes:
 *   0: Success
 *   1: Invalid parameters
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('../shared/file-utils');

const AGENTS_PATH = path.resolve(__dirname, '../../index/agents.json');

/**
 * @owner mais_tech_one
 * Domain to Agent mapping (from mais_plan_creator spec)
 */
const DOMAIN_AGENT_MAP = {
  frontend: {
    primary: 'mais_front_one',
    secondary: 'mais_styles_one'
  },
  backend: {
    primary: 'mais_back_one',
    secondary: 'mais_ops_docs_one'
  },
  mobile: {
    primary: 'mais_front_one',
    secondary: 'mais_front_one',
    note: 'No dedicated mobile domain in v2.1.1; subsumed into frontend'
  },
  qa: {
    primary: 'mais_qa_one',
    secondary: 'mais_tech_one'
  },
  security: {
    primary: 'mais_sec_one',
    secondary: 'mais_qa_one'
  },
  sre: {
    primary: 'mais_ops_docs_one',
    secondary: null
  },
  docs: {
    primary: 'mais_ops_docs_one',
    secondary: null
  },
  architecture: {
    primary: 'mais_tech_one',
    secondary: null
  },
  research: {
    primary: 'mais_researcher',
    secondary: null
  },
  orchestration: {
    primary: 'mais_cto',
    secondary: null
  },
  multi_domain: {
    primary: 'mais_cto',
    secondary: null,
    note: 'Used when 3+ domains involved'
  }
};

/**
 * @owner mais_tech_one
 * Stack to Domain mapping
 */
const STACK_DOMAIN_MAP = {
  // Frontend
  react: 'frontend',
  vue: 'frontend',
  angular: 'frontend',
  svelte: 'frontend',
  astro: 'frontend',
  html5: 'frontend',
  nextjs: 'frontend',
  nuxt: 'frontend',

  // Backend
  nodejs: 'backend',
  express: 'backend',
  python: 'backend',
  fastapi: 'backend',
  django: 'backend',
  flask: 'backend',
  java: 'backend',
  springboot: 'backend',
  go: 'backend',
  rust: 'backend',
  php: 'backend',
  dotnet: 'backend',

  // Mobile
  'react-native': 'mobile',
  flutter: 'mobile',
  swift: 'mobile',
  kotlin: 'mobile',
  capacitor: 'mobile',

  // Database (maps to backend)
  postgresql: 'backend',
  mysql: 'backend',
  mongodb: 'backend',
  redis: 'backend',

  // Cloud/DevOps
  aws: 'sre',
  azure: 'sre',
  gcp: 'sre',
  docker: 'sre',
  kubernetes: 'sre'
};

/**
 * @owner mais_tech_one
 * Load agents from index
 */
function loadAgents() {
  try {
    if (fs.existsSync(AGENTS_PATH)) {
      const data = readJson(AGENTS_PATH);
      return data.agents || [];
    }
  } catch (e) {
    // Ignore errors, use defaults
  }
  return [];
}

/**
 * @owner mais_tech_one
 * Validate agent exists in agents.json
 */
function validateAgent(agentName, agents) {
  return agents.some(a => a.name === agentName);
}

/**
 * @owner mais_tech_one
 * Map domain to agents
 */
function mapDomainToAgents(domain, agents = null) {
  const allAgents = agents || loadAgents();
  const normalizedDomain = domain.toLowerCase().replace(/[-_\s]/g, '_');

  const mapping = DOMAIN_AGENT_MAP[normalizedDomain];

  if (!mapping) {
    return {
      valid: false,
      error: `Unknown domain: ${domain}`,
      available_domains: Object.keys(DOMAIN_AGENT_MAP)
    };
  }

  const result = {
    valid: true,
    domain: normalizedDomain,
    primary_agent: mapping.primary,
    secondary_agent: mapping.secondary,
    note: mapping.note || null
  };

  // Validate agents exist
  if (!validateAgent(mapping.primary, allAgents)) {
    result.warnings = result.warnings || [];
    result.warnings.push(`Primary agent ${mapping.primary} not found in agents.json`);
  }

  if (mapping.secondary && !validateAgent(mapping.secondary, allAgents)) {
    result.warnings = result.warnings || [];
    result.warnings.push(`Secondary agent ${mapping.secondary} not found in agents.json`);
  }

  return result;
}

/**
 * @owner mais_tech_one
 * Map stack to domain and then to agents
 */
function mapStackToAgents(stack) {
  const stackArray = typeof stack === 'string'
    ? stack.split(',').map(s => s.trim()).filter(Boolean)
    : stack;

  const domains = new Set();
  const unknown = [];

  for (const s of stackArray) {
    const normalized = s.toLowerCase().replace(/[-.\s]/g, '').replace('js', 'js');
    const domain = STACK_DOMAIN_MAP[normalized] || STACK_DOMAIN_MAP[s.toLowerCase()];
    if (domain) {
      domains.add(domain);
    } else {
      unknown.push(s);
    }
  }

  const domainArray = Array.from(domains);

  // Determine agent assignment
  let result;

  if (domainArray.length === 0) {
    result = {
      valid: false,
      error: 'No recognizable domains from stack',
      stack: stackArray,
      unknown_stacks: unknown
    };
  } else if (domainArray.length >= 3) {
    // Multi-domain: use orchestrator
    result = mapDomainToAgents('multi_domain');
    result.domains = domainArray;
    result.stack = stackArray;
    result.multi_domain = true;
  } else {
    // Single or dual domain: use primary domain
    result = mapDomainToAgents(domainArray[0]);
    result.domains = domainArray;
    result.stack = stackArray;
    result.unknown_stacks = unknown.length > 0 ? unknown : undefined;
  }

  return result;
}

/**
 * @owner mais_tech_one
 * Format output as text
 */
function formatText(r) {
  if (!r.valid) {
    return `ERROR: ${r.error}`;
  }

  const lines = [
    'MAIS+ Agent Mapper',
    '==================',
    `Domain: ${r.domain}`,
    `Primary: ${r.primary_agent}`,
    r.secondary_agent ? `Secondary: ${r.secondary_agent}` : null,
    r.note ? `Note: ${r.note}` : null,
    r.domains ? `All Domains: ${r.domains.join(', ')}` : null,
    r.stack ? `Stack: ${r.stack.join(', ')}` : null,
    r.multi_domain ? 'Multi-domain: Using orchestrator' : null
  ].filter(Boolean);

  return lines.join('\n');
}

/**
 * @owner mais_tech_one
 * Main CLI handler
 */
function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log(`
MAIS+ Agent Mapper v1.0

USAGE:
  node agent-mapper.js --domain <DOMAIN>
  node agent-mapper.js --stack <STACK>
  node agent-mapper.js --task-type <TYPE>

OPTIONS:
  --domain <DOMAIN>    Direct domain mapping
  --stack <STACK>      Comma-separated technologies (auto-detect domain)
  --task-type <TYPE>   Task type: qa, security, docs, research
  --output <FORMAT>    text (default), json
  --help, -h           Show this help

DOMAINS:
  frontend, backend, mobile, qa, security, sre, docs, architecture, research, orchestration

EXAMPLES:
  node agent-mapper.js --domain frontend
  node agent-mapper.js --stack "react,nodejs,postgresql"
  node agent-mapper.js --stack "react-native,typescript" --output json
  node agent-mapper.js --task-type qa

RULES (from mais_plan_creator):
  - Stack determines domain (React->frontend, Node->backend, RN->mobile)
  - If subphase touches 3+ domains -> orchestrator
  - Secondary used if primary unavailable or domain overlap
`);
    process.exit(0);
  }

  const domainIndex = args.indexOf('--domain');
  const stackIndex = args.indexOf('--stack');
  const taskTypeIndex = args.indexOf('--task-type');
  const outputIndex = args.indexOf('--output');

  let result;

  if (domainIndex !== -1 && args[domainIndex + 1]) {
    result = mapDomainToAgents(args[domainIndex + 1]);
  } else if (stackIndex !== -1 && args[stackIndex + 1]) {
    result = mapStackToAgents(args[stackIndex + 1]);
  } else if (taskTypeIndex !== -1 && args[taskTypeIndex + 1]) {
    // Task type aliases
    const taskDomainMap = {
      qa: 'qa',
      test: 'qa',
      testing: 'qa',
      security: 'security',
      sec: 'security',
      docs: 'docs',
      documentation: 'docs',
      research: 'research',
      architecture: 'architecture',
      sre: 'sre',
      devops: 'sre'
    };
    const domain = taskDomainMap[args[taskTypeIndex + 1].toLowerCase()];
    if (domain) {
      result = mapDomainToAgents(domain);
    } else {
      result = { valid: false, error: `Unknown task type: ${args[taskTypeIndex + 1]}` };
    }
  } else {
    console.error('ERROR: --domain, --stack, or --task-type required');
    process.exit(1);
  }

  const output = outputIndex !== -1 && args[outputIndex + 1] ? args[outputIndex + 1] : 'text';

  if (!result.valid) {
    if (output === 'json') {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.error(`ERROR: ${result.error}`);
    }
    process.exit(1);
  }

  if (output === 'json') {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(formatText(result));
  }

  process.exit(0);
}

if (require.main === module) {
  main();
}

module.exports = {
  mapDomainToAgents,
  mapStackToAgents,
  DOMAIN_AGENT_MAP,
  STACK_DOMAIN_MAP
};

