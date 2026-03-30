'use strict';
/**
 * MaisMcp - WriteAdapter
 * Implements MemoryWritePort via memory-bank-writer.js (memory-writers.js exports).
 * Maps tier -> writer function, handles result mapping and error wrapping.
 */

const path = require('path');
const { createAdapterError, createValidationError } = require('../../domain/errors');

const MEMORY_WRITER_PATH = path.join(
  __dirname,
  '..', '..', '..', '..', '..', '..', '..',
  '.claude', 'core', 'scripts', 'operativa', 'memory-bank-writer'
);

const FRAMEWORK_ROOT_PATH = path.join(
  __dirname,
  '..', '..', '..', '..', '..', '..', '..'
);

let _writerModule = null;

function getWriterModule() {
  if (_writerModule) {
    return _writerModule;
  }
  _writerModule = require(MEMORY_WRITER_PATH);
  return _writerModule;
}

/**
 * Write to agentMemory tier.
 *
 * @param {string} content
 * @param {{ description?: string }} options
 * @returns {{ success: boolean, entry_id: string }}
 */
function writeToAgent(content, options) {
  const writers = getWriterModule();
  const root = FRAMEWORK_ROOT_PATH;
  const agent = 'mais-mcp';
  const scope = 'mcp/write';
  const metrics = 'status:ok';
  const refs = '';
  const notes = options.description ? `${options.description}: ${content}` : content;

  const result = writers.writeAgentMemory(root, agent, scope, metrics, refs, notes);
  return result;
}

/**
 * Write to frameworkMemory tier.
 *
 * @param {string} content
 * @param {{ description?: string }} options
 * @returns {{ success: boolean, entry_id: string }}
 */
function writeToFramework(content, options) {
  const writers = getWriterModule();
  const root = FRAMEWORK_ROOT_PATH;
  const trigger = options.description || 'mcp-write';
  const decisionRule = '';
  const evidence = null;

  const result = writers.writeFrameworkMemory(root, content, trigger, decisionRule, evidence);
  return result;
}

/**
 * Write to maisMemory tier.
 * Defaults to 'positive' pattern type.
 *
 * @param {string} content
 * @param {{ description?: string, patternType?: string }} options
 * @returns {{ success: boolean, entry_id: string }}
 */
function writeToMais(content, options) {
  const writers = getWriterModule();
  const root = FRAMEWORK_ROOT_PATH;
  const patternType = (options && options.patternType) || 'positive';
  const trigger = options.description || 'mcp-write';
  const decisionRule = '';
  const evidence = null;

  const result = writers.writeMaisMemory(root, patternType, content, trigger, decisionRule, evidence);
  return result;
}

const TIER_WRITERS = {
  agent: writeToAgent,
  framework: writeToFramework,
  mais: writeToMais
};

class WriteAdapter {
  /**
   * Write an entry to the specified memory tier.
   *
   * @param {string} tier - 'agent' | 'framework' | 'mais'
   * @param {string} content
   * @param {{ id_prefix?: string, description?: string }} options
   * @returns {Promise<{ success: boolean, entry_id: string, took_ms: number }>}
   */
  async write(tier, content, options) {
    const safeOptions = options || {};
    const startTime = Date.now();

    const writerFn = TIER_WRITERS[tier];
    if (!writerFn) {
      throw createValidationError(`Unsupported tier: ${tier}`);
    }

    let rawResult;
    try {
      rawResult = writerFn(content, safeOptions);
    } catch (writeErr) {
      throw createAdapterError(
        `Memory write failed for tier '${tier}': ${writeErr.message}`
      );
    }

    if (!rawResult || !rawResult.success) {
      const reason = rawResult ? rawResult.reason : 'unknown';
      throw createAdapterError(
        `Memory write returned failure for tier '${tier}': ${reason}`
      );
    }

    const tookMs = Date.now() - startTime;
    const entryId = rawResult.entry_id || 'unknown';

    return {
      success: true,
      entry_id: entryId,
      took_ms: tookMs
    };
  }
}

module.exports = { WriteAdapter };
