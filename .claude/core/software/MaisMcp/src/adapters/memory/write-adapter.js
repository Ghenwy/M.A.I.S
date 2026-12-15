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

const DEFAULT_FRAMEWORK_ROOT = path.join(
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
 * Framework root, read on every call so tests can point it at a temporary copy.
 */
function resolveFrameworkRoot() {
  return process.env.FRAMEWORK_ROOT || DEFAULT_FRAMEWORK_ROOT;
}

/**
 * Write to agentMemory tier (activity log).
 *
 * @param {string} content
 * @param {{ description?: string }} options
 */
function writeToAgent(content, options) {
  const writers = getWriterModule();
  const agent = 'mais-mcp';
  const scope = 'mcp/write';
  const metrics = 'status:ok';
  const refs = '';
  const notes = options.description ? `${options.description}: ${content}` : content;

  return writers.writeAgentMemory(resolveFrameworkRoot(), agent, scope, metrics, refs, notes);
}

/**
 * Trigger of a lesson: `trigger`, or `description` from clients that predate it.
 */
function lessonTrigger(options) {
  return options.trigger || options.description || '';
}

/**
 * Write to frameworkMemory tier. `content` is the rule (what to do).
 *
 * @param {string} content
 * @param {{ trigger?: string, description?: string, context?: string }} options
 */
function writeToFramework(content, options) {
  const writers = getWriterModule();
  const evidence = { script: 'mais-mcp' };
  return writers.writeFrameworkMemory(
    resolveFrameworkRoot(),
    options.context || '',
    lessonTrigger(options),
    content,
    evidence
  );
}

/**
 * Write to maisMemory tier. `content` is the rule; id_prefix N stores a
 * negative pattern (a mistake to avoid), anything else a positive one.
 *
 * @param {string} content
 * @param {{ id_prefix?: string, trigger?: string, description?: string, context?: string }} options
 */
function writeToMais(content, options) {
  const writers = getWriterModule();
  const patternType = options.id_prefix === 'N' ? 'negative' : 'positive';
  const evidence = { source_file: 'mais-mcp' };
  return writers.writeMaisMemory(
    resolveFrameworkRoot(),
    patternType,
    options.context || '',
    lessonTrigger(options),
    content,
    evidence
  );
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
   * @param {{ id_prefix?: string, description?: string, trigger?: string, context?: string }} options
   * @returns {Promise<{ success: boolean, status: string, entry_id: string, took_ms: number }>}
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

    // A rejected entry was not saved: say so instead of reporting success
    if (rawResult.rejected) {
      throw createValidationError(`Memory entry rejected: ${rawResult.reason}`);
    }

    const tookMs = Date.now() - startTime;
    const status = rawResult.duplicate ? 'duplicate' : 'written';
    const entryId = rawResult.entry_id || rawResult.pattern_id || '';

    return {
      success: true,
      status,
      entry_id: entryId,
      took_ms: tookMs
    };
  }
}

module.exports = { WriteAdapter };
