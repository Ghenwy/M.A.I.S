'use strict';
/**
 * MaisMcp - Tool Router
 * Registers tools and dispatches tool/call requests to handlers.
 */

const { createToolNotFoundError } = require('../domain/errors');
const { validateRequest } = require('./middleware');

class Router {
  constructor() {
    this._tools = new Map();
  }

  /**
   * Register a tool definition.
   *
   * @param {string} name - Tool name (e.g. 'mais_memory_search')
   * @param {string} description - One-line description
   * @param {object} inputSchema - JSON Schema for the tool's input
   * @param {Function} handler - Async function (args, context) -> result
   */
  registerTool(name, description, inputSchema, handler) {
    this._tools.set(name, {
      name,
      description,
      inputSchema,
      handler
    });
  }

  /**
   * Return all tool definitions for tools/list response.
   *
   * @returns {Array<{ name: string, description: string, inputSchema: object }>}
   */
  listTools() {
    const definitions = [];
    for (const tool of this._tools.values()) {
      definitions.push({
        name: tool.name,
        description: tool.description,
        inputSchema: tool.inputSchema
      });
    }
    return definitions;
  }

  /**
   * Dispatch a tools/call request to the registered handler.
   * Validates the arguments before calling the handler.
   *
   * @param {string} name - Tool name
   * @param {object} args - Tool arguments (from JSON-RPC params.arguments)
   * @param {object} context - Request context (trace_id, etc.)
   * @returns {Promise<any>} Handler result
   */
  async dispatch(name, args, context) {
    const tool = this._tools.get(name);

    if (!tool) {
      throw createToolNotFoundError(name, context && context.trace_id);
    }

    const safeArgs = args || {};
    const validation = validateRequest(name, safeArgs);

    if (!validation.valid) {
      const { createValidationError } = require('../domain/errors');
      const errorMsg = `Invalid arguments for ${name}: ${validation.errors.join('; ')}`;
      throw createValidationError(errorMsg, context && context.trace_id);
    }

    return tool.handler(safeArgs, context);
  }
}

module.exports = { Router };
