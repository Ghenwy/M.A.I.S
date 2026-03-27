'use strict';
/**
 * MaisMcp - stdio JSON-RPC MCP Server
 * Entry point. Reads JSON-RPC messages from stdin, responds on stdout.
 * Implements: initialize, tools/list, tools/call, notifications/initialized, ping.
 */

const readline = require('readline');
const { Router } = require('./router');
const { SearchAdapter } = require('../adapters/memory/search-adapter');
const { WriteAdapter } = require('../adapters/memory/write-adapter');
const { HealthAdapter } = require('../adapters/health/health-adapter');
const { ReleaseAdapter } = require('../adapters/health/release-adapter');
const { ContextAdapter } = require('../adapters/context/context-adapter');
const { StateAdapter } = require('../adapters/state/state-adapter');
const { SettingsAdapter } = require('../adapters/settings/settings-adapter');
const { AgentAdapter } = require('../adapters/agents/agent-adapter');
const { RagAdapter } = require('../adapters/rag/rag-adapter');
const { RagQueryService } = require('../domain/services/rag-query-service');
const { MemorySearchService } = require('../domain/services/memory-search-service');
const { MemoryWriteService } = require('../domain/services/memory-write-service');
const { HealthCheckService } = require('../domain/services/health-check-service');
const { ReleaseGateService } = require('../domain/services/release-gate-service');
const { ContextSearchService } = require('../domain/services/context-search-service');
const { StateSyncService } = require('../domain/services/state-sync-service');
const { SettingsService } = require('../domain/services/settings-service');
const { AgentLookupService } = require('../domain/services/agent-lookup-service');
const { McpError, createInternalError } = require('../domain/errors');
const logger = require('../shared/logger');
const {
  addTraceId,
  redactPii,
  withTimeout,
  checkPayloadSize,
  checkDenyRead,
  enforceRateLimit,
  resetRateLimit
} = require('./middleware');
const {
  VERSION,
  REQUEST_TIMEOUT_MS,
  RELEASE_GATE_TIMEOUT_MS,
  RAG_QUERY_TIMEOUT_MS,
  MAX_PAYLOAD_REQUEST_KB,
  MAX_PAYLOAD_RESPONSE_KB
} = require('../shared/constants');

// ============================================================================
// Server state
// ============================================================================

let isShuttingDown = false;

// Session ID assigned on each initialize -- used for rate limiting
let currentSessionId = 'default';

// ============================================================================
// Tool input schemas (inline for tools/list -- mirrors schemas/ files)
// ============================================================================

const SEARCH_INPUT_SCHEMA = {
  type: 'object',
  required: ['query'],
  properties: {
    query: { type: 'string', minLength: 1, maxLength: 200 },
    limit: { type: 'integer', minimum: 1, maximum: 20, default: 5 },
    type: { type: 'string', enum: ['agent', 'framework', 'mais', 'all'], default: 'all' }
  },
  additionalProperties: false
};

const WRITE_INPUT_SCHEMA = {
  type: 'object',
  required: ['tier', 'content'],
  properties: {
    tier: { type: 'string', enum: ['agent', 'framework', 'mais'] },
    content: { type: 'string', minLength: 10, maxLength: 500 },
    id_prefix: { type: 'string', enum: ['K', 'P', 'N', 'MB'] },
    description: { type: 'string', maxLength: 200 }
  },
  additionalProperties: false
};

const HEALTH_CHECK_INPUT_SCHEMA = {
  type: 'object',
  properties: {
    checks: {
      type: 'array',
      items: { type: 'string' },
      default: ['hooks', 'scripts']
    },
    strict: { type: 'boolean', default: false }
  },
  additionalProperties: false
};

const RELEASE_GATE_INPUT_SCHEMA = {
  type: 'object',
  properties: {
    profile: {
      type: 'string',
      enum: ['local', 'ci', 'production'],
      default: 'local'
    }
  },
  additionalProperties: false
};

const CONTEXT_SEARCH_INPUT_SCHEMA = {
  type: 'object',
  required: ['query'],
  properties: {
    query: { type: 'string', minLength: 1, maxLength: 200 },
    limit: { type: 'integer', minimum: 1, maximum: 20, default: 10 }
  },
  additionalProperties: false
};

const STATE_SYNC_INPUT_SCHEMA = {
  type: 'object',
  required: ['operation'],
  properties: {
    operation: { type: 'string', enum: ['get', 'update', 'list'] },
    command: { type: 'string', minLength: 1, maxLength: 200 },
    updates: { type: 'object' }
  },
  additionalProperties: false
};

const SETTINGS_INPUT_SCHEMA = {
  type: 'object',
  properties: {
    refresh: { type: 'boolean', default: false }
  },
  additionalProperties: false
};

const AGENT_LOOKUP_INPUT_SCHEMA = {
  type: 'object',
  properties: {
    operation: { type: 'string', enum: ['query', 'escalation'], default: 'query' },
    name: { type: 'string', maxLength: 200 },
    domain: { type: 'string', maxLength: 100 },
    tier: { type: 'string', maxLength: 100 },
    from: { type: 'string', maxLength: 200 },
    to: { type: 'string', maxLength: 200 }
  },
  additionalProperties: false
};

const RAG_QUERY_INPUT_SCHEMA = {
  type: 'object',
  required: ['query'],
  properties: {
    query: { type: 'string', minLength: 1, maxLength: 500 },
    rag_name: { type: 'string', maxLength: 200 }
  },
  additionalProperties: false
};

// ============================================================================
// Build dependency graph
// ============================================================================

function buildServices() {
  const searchAdapter = new SearchAdapter();
  const writeAdapter = new WriteAdapter();
  const healthAdapter = new HealthAdapter();
  const releaseAdapter = new ReleaseAdapter();
  const contextAdapter = new ContextAdapter();
  const stateAdapter = new StateAdapter();
  const settingsAdapter = new SettingsAdapter();
  const agentAdapter = new AgentAdapter();
  const ragAdapter = new RagAdapter();

  const searchService = new MemorySearchService(searchAdapter);
  const writeService = new MemoryWriteService(writeAdapter);
  const healthCheckService = new HealthCheckService(healthAdapter);
  const releaseGateService = new ReleaseGateService(releaseAdapter);
  const contextSearchService = new ContextSearchService(contextAdapter);
  const stateSyncService = new StateSyncService(stateAdapter);
  const settingsService = new SettingsService(settingsAdapter);
  const agentLookupService = new AgentLookupService(agentAdapter);
  const ragQueryService = new RagQueryService(ragAdapter);

  return {
    searchService,
    writeService,
    healthCheckService,
    releaseGateService,
    contextSearchService,
    stateSyncService,
    settingsService,
    agentLookupService,
    ragQueryService
  };
}

function buildRouter(searchService, writeService, healthCheckService, releaseGateService, contextSearchService, stateSyncService, settingsService, agentLookupService, ragQueryService) {
  const router = new Router();

  router.registerTool(
    'mais_memory_search',
    'Search MAIS+ memory entries using TF-IDF across agent, framework, and mais tiers.',
    SEARCH_INPUT_SCHEMA,
    async function handleSearch(args, context) {
      const result = await searchService.search(args.query, {
        limit: args.limit,
        type: args.type,
        trace_id: context && context.trace_id
      });
      return result;
    }
  );

  router.registerTool(
    'mais_memory_write',
    'Write a new entry to the specified MAIS+ memory tier (agent, framework, or mais).',
    WRITE_INPUT_SCHEMA,
    async function handleWrite(args, context) {
      const result = await writeService.write(args.tier, args.content, {
        id_prefix: args.id_prefix,
        description: args.description,
        trace_id: context && context.trace_id
      });
      return result;
    }
  );

  router.registerTool(
    'mais_health_check',
    'Run framework health checks, returns score 0-100 and findings.',
    HEALTH_CHECK_INPUT_SCHEMA,
    async function handleHealthCheck(args, context) {
      const result = await healthCheckService.check({
        checks: args.checks,
        strict: args.strict,
        trace_id: context && context.trace_id
      });
      return result;
    }
  );

  router.registerTool(
    'mais_release_gate',
    'Evaluate release gate PASS/BLOCK for a deployment profile.',
    RELEASE_GATE_INPUT_SCHEMA,
    async function handleReleaseGate(args, context) {
      const result = await releaseGateService.evaluate({
        profile: args.profile,
        trace_id: context && context.trace_id
      });
      return result;
    }
  );

  router.registerTool(
    'mais_context_search',
    'Search cascade context modules by keyword.',
    CONTEXT_SEARCH_INPUT_SCHEMA,
    async function handleContextSearch(args, context) {
      const result = await contextSearchService.search(args.query, {
        limit: args.limit,
        trace_id: context && context.trace_id
      });
      return result;
    }
  );

  router.registerTool(
    'mais_state_sync',
    'Get, update, or list MAIS+ command execution state.',
    STATE_SYNC_INPUT_SCHEMA,
    async function handleStateSync(args, _context) {
      const operation = args.operation;

      if (operation === 'get') {
        const result = await stateSyncService.get(args.command);
        return result;
      }

      if (operation === 'update') {
        const result = await stateSyncService.update(args.command, args.updates || {});
        return result;
      }

      if (operation === 'list') {
        const result = await stateSyncService.list();
        return result;
      }

      const { createValidationError } = require('../domain/errors');
      throw createValidationError(`Unknown operation: ${operation}`);
    }
  );

  router.registerTool(
    'mais_settings',
    'Get framework settings (secrets always redacted).',
    SETTINGS_INPUT_SCHEMA,
    async function handleSettings(args, _context) {
      const result = await settingsService.get(args.refresh);
      return result;
    }
  );

  router.registerTool(
    'mais_agent_lookup',
    'Query agents by filter or look up escalation path.',
    AGENT_LOOKUP_INPUT_SCHEMA,
    async function handleAgentLookup(args, _context) {
      const operation = args.operation || 'query';

      if (operation === 'query') {
        const filters = {
          name: args.name,
          domain: args.domain,
          tier: args.tier
        };
        const result = await agentLookupService.queryAgents(filters);
        return result;
      }

      if (operation === 'escalation') {
        const result = await agentLookupService.getEscalation(args.from, args.to);
        return result;
      }

      const { createValidationError } = require('../domain/errors');
      throw createValidationError(`Unknown operation: ${operation}`);
    }
  );

  router.registerTool(
    'mais_rag_query',
    'Query a registered MaisRag via chain navigation. Requires mais_rag.registrations in settings. Returns RAG_NOT_CONFIGURED when no RAGs registered.',
    RAG_QUERY_INPUT_SCHEMA,
    async function handleRagQuery(args, context) {
      const result = await ragQueryService.query(
        { query: args.query, rag_name: args.rag_name },
        { trace_id: context && context.trace_id }
      );
      return result;
    }
  );

  return router;
}

// ============================================================================
// JSON-RPC response builders
// ============================================================================

function buildSuccessResponse(id, result) {
  return {
    jsonrpc: '2.0',
    id,
    result
  };
}

function buildErrorResponse(id, code, message) {
  return {
    jsonrpc: '2.0',
    id,
    error: {
      code,
      message
    }
  };
}

function buildToolResultContent(data) {
  const text = JSON.stringify(data);
  return [{ type: 'text', text }];
}

function buildToolSuccessResult(data) {
  return {
    content: buildToolResultContent(data),
    isError: false
  };
}

/**
 * Truncate a tool result to comply with MCP-LIMIT-001.
 * Reduces content text and adds truncation metadata.
 *
 * @param {object} toolResult
 * @returns {object} Truncated tool result with _truncated flag
 */
function truncateToolResult(toolResult) {
  const truncationMeta = {
    _truncated: true,
    _warning: 'Response truncated to comply with MCP-LIMIT-001'
  };

  const truncated = {
    content: buildToolResultContent(truncationMeta),
    isError: false
  };

  return truncated;
}

function buildToolErrorResult(err) {
  const errorData = err instanceof McpError
    ? { error: err.toJSON() }
    : { error: { code: 'MCP_ERR_010', message: err.message, type: 'InternalError' } };

  return {
    content: buildToolResultContent(errorData),
    isError: true
  };
}

// ============================================================================
// Method handlers
// ============================================================================

function handleInitialize(message) {
  // Assign a fresh session ID and reset rate limit on every initialize
  currentSessionId = 'session-' + Date.now().toString(36);
  resetRateLimit(currentSessionId);

  const result = {
    protocolVersion: '2024-11-05',
    capabilities: { tools: {} },
    serverInfo: { name: 'mais', version: VERSION }
  };
  return buildSuccessResponse(message.id, result);
}

function handleToolsList(message, router) {
  const tools = router.listTools();
  return buildSuccessResponse(message.id, { tools });
}

async function handleToolsCall(message, router, traceId) {
  // Reject new calls when server is shutting down
  if (isShuttingDown) {
    const shutdownErr = { code: 'MCP_ERR_010', message: 'Server shutting down', type: 'InternalError' };
    const shutdownResult = { content: buildToolResultContent({ error: shutdownErr }), isError: true };
    return buildSuccessResponse(message.id, shutdownResult);
  }

  const params = message.params || {};
  const toolName = params.name;
  const toolArgs = params.arguments || {};

  const context = { trace_id: traceId };

  // Enforce rate limit (MCP-SEQ-001)
  try {
    enforceRateLimit(currentSessionId);
  } catch (rateLimitErr) {
    logger.warn('Rate limit exceeded', { trace_id: traceId, tool: toolName, session: currentSessionId });
    const rateLimitResult = buildToolErrorResult(rateLimitErr);
    return buildSuccessResponse(message.id, rateLimitResult);
  }

  if (!checkPayloadSize(toolArgs, MAX_PAYLOAD_REQUEST_KB)) {
    const err = { code: 'MCP_ERR_008', message: 'Request payload too large', type: 'PayloadTooLarge' };
    const errorResult = { content: buildToolResultContent({ error: err }), isError: true };
    return buildSuccessResponse(message.id, errorResult);
  }

  try {
    checkDenyRead(toolName, toolArgs);
  } catch (denyErr) {
    logger.warn('Deny-read violation', { trace_id: traceId, tool: toolName, error: denyErr.message });
    const denyResult = buildToolErrorResult(denyErr);
    return buildSuccessResponse(message.id, denyResult);
  }

  let toolResult;

  try {
    const callFn = function executeCall() {
      return router.dispatch(toolName, toolArgs, context);
    };

    const toolTimeout = toolName === 'mais_release_gate'
      ? RELEASE_GATE_TIMEOUT_MS
      : toolName === 'mais_rag_query'
        ? RAG_QUERY_TIMEOUT_MS
        : REQUEST_TIMEOUT_MS;
    const data = await withTimeout(callFn, toolTimeout);
    toolResult = buildToolSuccessResult(data);
  } catch (err) {
    logger.warn('Tool call failed', { trace_id: traceId, tool: toolName, error: err.message });
    toolResult = buildToolErrorResult(err);
  }

  // Enforce response payload limit (MCP-LIMIT-001): truncate instead of error
  if (!checkPayloadSize(toolResult, MAX_PAYLOAD_RESPONSE_KB)) {
    const truncated = truncateToolResult(toolResult);
    return buildSuccessResponse(message.id, truncated);
  }

  return buildSuccessResponse(message.id, toolResult);
}

function handlePing(message) {
  return buildSuccessResponse(message.id, {});
}

// ============================================================================
// Stdio transport
// ============================================================================

function writeResponse(response) {
  const line = JSON.stringify(response);
  process.stdout.write(line + '\n');
}

async function processMessage(rawMessage, router) {
  let message;

  try {
    message = JSON.parse(rawMessage);
  } catch (_parseErr) {
    const errorResp = buildErrorResponse(null, -32700, 'Parse error');
    writeResponse(errorResp);
    return;
  }

  const reqObj = addTraceId({ trace_id: null });
  const traceId = reqObj.trace_id;

  logger.debug('Request received', {
    trace_id: traceId,
    method: message.method,
    id: message.id
  });

  const method = message.method;

  // Notifications do not send responses
  if (method === 'notifications/initialized') {
    return;
  }

  if (method === 'initialize') {
    const resp = handleInitialize(message);
    writeResponse(resp);
    return;
  }

  if (method === 'tools/list') {
    const resp = handleToolsList(message, router);
    writeResponse(resp);
    return;
  }

  if (method === 'tools/call') {
    const resp = await handleToolsCall(message, router, traceId);
    writeResponse(resp);
    return;
  }

  if (method === 'ping') {
    const resp = handlePing(message);
    writeResponse(resp);
    return;
  }

  // Unknown method
  const unknownResp = buildErrorResponse(message.id, -32601, `Method not found: ${method}`);
  writeResponse(unknownResp);
}

// ============================================================================
// Server lifecycle
// ============================================================================

function gracefulShutdown(signal) {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;
  logger.info(signal + ' received -- shutting down gracefully');

  // Force exit after 3s if not already done
  const timer = setTimeout(function forceExit() {
    logger.info('Graceful shutdown timeout -- forcing exit');
    process.exit(0);
  }, 3000);

  // Allow the timer to not block process exit if nothing else holds it
  if (timer.unref) {
    timer.unref();
  }
}

function setupGracefulShutdown() {
  process.on('SIGTERM', function onSigterm() {
    gracefulShutdown('SIGTERM');
  });

  process.on('SIGINT', function onSigint() {
    gracefulShutdown('SIGINT');
  });
}

function setupUncaughtHandlers(router) {
  process.on('uncaughtException', function onUncaughtException(err) {
    logger.error('Uncaught exception', { error: err.message, stack: err.stack });
    const errResp = buildErrorResponse(null, -32603, 'Internal server error');
    writeResponse(errResp);
    // Do not exit -- keep server alive for next message
  });

  process.on('unhandledRejection', function onUnhandledRejection(reason) {
    const msg = reason instanceof Error ? reason.message : String(reason);
    logger.error('Unhandled rejection', { error: msg });
  });
}

function start() {
  logger.info('MaisMcp server starting', { version: VERSION });

  let services;
  try {
    services = buildServices();
  } catch (initErr) {
    logger.error('Service initialization failed', { error: initErr.message });
    const errResp = buildErrorResponse(null, -32603, `Server init failed: ${initErr.message}`);
    writeResponse(errResp);
    process.exit(1);
  }

  const router = buildRouter(
    services.searchService,
    services.writeService,
    services.healthCheckService,
    services.releaseGateService,
    services.contextSearchService,
    services.stateSyncService,
    services.settingsService,
    services.agentLookupService,
    services.ragQueryService
  );

  setupGracefulShutdown();
  setupUncaughtHandlers(router);

  const rl = readline.createInterface({
    input: process.stdin,
    output: null,
    terminal: false
  });

  rl.on('line', async function onLine(rawLine) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      return;
    }
    await processMessage(trimmed, router);
  });

  rl.on('close', function onClose() {
    logger.info('stdin closed -- exiting');
    process.exit(0);
  });

  logger.info('MaisMcp server ready', { version: VERSION });
}

// ============================================================================
// Entry point guard
// ============================================================================

if (require.main === module) {
  start();
}

module.exports = { start, buildServices, buildRouter };
