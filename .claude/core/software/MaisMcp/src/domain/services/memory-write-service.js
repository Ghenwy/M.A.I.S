'use strict';
/**
 * MaisMcp - MemoryWriteService
 * Use case: orchestrates the MemoryWritePort to persist memory entries.
 * Pure domain logic -- no I/O, no direct dependencies on infrastructure.
 */

const { createValidationError } = require('../errors');
const { MEMORY_WRITE_MAX_CONTENT_LEN } = require('../../shared/constants');

const VALID_TIERS = ['agent', 'framework', 'mais'];
const MIN_CONTENT_LEN = 10;

class MemoryWriteService {
  /**
   * @param {import('../ports/memory-write-port').MemoryWritePort} writePort
   */
  constructor(writePort) {
    this._writePort = writePort;
  }

  /**
   * Write an entry to the specified memory tier.
   *
   * @param {string} tier - 'agent' | 'framework' | 'mais'
   * @param {string} content - Entry content
   * @param {object} options - Write options
   * @param {string} [options.id_prefix] - ID prefix override
   * @param {string} [options.description] - Metadata description (trigger fallback)
   * @param {string} [options.trigger] - When the lesson applies (framework, mais)
   * @param {string} [options.context] - Optional context stored as details
   * @param {string} [options.trace_id] - Correlation ID for logging
   * @returns {Promise<{ success: boolean, status: string, entry_id: string, tier: string, took_ms: number }>}
   */
  async write(tier, content, options) {
    const safeOptions = options || {};
    const traceId = safeOptions.trace_id || 'unset';

    if (!tier || !VALID_TIERS.includes(tier)) {
      throw createValidationError(
        `tier must be one of: ${VALID_TIERS.join(', ')}`,
        traceId
      );
    }

    if (!content || typeof content !== 'string') {
      throw createValidationError('content is required and must be a string', traceId);
    }

    if (content.length < MIN_CONTENT_LEN) {
      throw createValidationError(
        `content must have at least ${MIN_CONTENT_LEN} characters`,
        traceId
      );
    }

    if (content.length > MEMORY_WRITE_MAX_CONTENT_LEN) {
      throw createValidationError(
        `content must not exceed ${MEMORY_WRITE_MAX_CONTENT_LEN} characters`,
        traceId
      );
    }

    const portResult = await this._writePort.write(tier, content, {
      id_prefix: safeOptions.id_prefix,
      description: safeOptions.description,
      trigger: safeOptions.trigger,
      context: safeOptions.context
    });

    return {
      success: portResult.success,
      status: portResult.status,
      entry_id: portResult.entry_id,
      tier,
      took_ms: portResult.took_ms
    };
  }
}

module.exports = { MemoryWriteService };
