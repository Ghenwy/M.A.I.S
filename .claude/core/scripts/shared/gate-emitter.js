'use strict';

const GATE_RESULT_SCHEMA = 'gate_result.schema.json';
const GATE_RESULT_VERSION = '1.0.0';
const VALID_GATE_STATUSES = new Set(['PASS', 'FAIL', 'BROKEN_GATE', 'SKIPPED_BY_POLICY']);

function validateGateResultShape(result) {
  const errors = [];
  if (!result || typeof result !== 'object') {
    return { valid: false, errors: ['Gate result must be an object'] };
  }

  if (!result.gate_id || typeof result.gate_id !== 'string') {
    errors.push('gate_id must be a non-empty string');
  }
  if (!VALID_GATE_STATUSES.has(result.status)) {
    errors.push(`status must be one of ${Array.from(VALID_GATE_STATUSES).join(', ')}`);
  }
  if (!Number.isInteger(result.exit_code) || result.exit_code < 0) {
    errors.push('exit_code must be a non-negative integer');
  }
  if (!result.summary || typeof result.summary !== 'object') {
    errors.push('summary must be an object');
  } else if (!result.summary.message || typeof result.summary.message !== 'string') {
    errors.push('summary.message must be a non-empty string');
  }
  if (!result.evidence || typeof result.evidence !== 'object') {
    errors.push('evidence must be an object');
  } else if (!result.evidence.generated_at || typeof result.evidence.generated_at !== 'string') {
    errors.push('evidence.generated_at must be a string');
  }
  if (result.schema !== GATE_RESULT_SCHEMA) {
    errors.push(`schema must equal ${GATE_RESULT_SCHEMA}`);
  }
  if (!result.version || typeof result.version !== 'string') {
    errors.push('version must be a non-empty string');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

function formatGateText(result) {
  const totals = result.summary?.totals || {};
  const totalPairs = Object.entries(totals)
    .map(([key, value]) => `${key}=${value}`)
    .join(' ');

  const lines = [
    `Gate: ${result.gate_id}`,
    `Status: ${result.status}`,
    `Exit Code: ${result.exit_code}`,
    `Summary: ${result.summary?.message || 'No summary available'}`
  ];

  if (totalPairs) {
    lines.push(`Totals: ${totalPairs}`);
  }

  if (result.error?.message) {
    lines.push(`Error: ${result.error.message}`);
  }

  if (Array.isArray(result.text_lines)) {
    for (const line of result.text_lines) {
      lines.push(line);
    }
  }

  return `${lines.join('\n')}\n`;
}

function emitGateResult(result, options = {}) {
  const format = options.format === 'text' ? 'text' : 'json';
  const validation = validateGateResultShape(result);
  if (!validation.valid) {
    throw new Error(`Invalid gate result shape: ${validation.errors.join('; ')}`);
  }

  const payload = format === 'text'
    ? formatGateText(result)
    : `${JSON.stringify(result, null, 2)}\n`;

  process.stdout.write(payload);
  return result;
}

function emitGateFailure(options = {}) {
  const gateId = options.gateId || 'unknown-gate';
  const exitCode = Number.isInteger(options.exitCode) && options.exitCode >= 0 ? options.exitCode : 1;
  const failureResult = {
    gate_id: gateId,
    status: options.status || 'BROKEN_GATE',
    exit_code: exitCode,
    summary: {
      message: options.message || 'Gate failed before producing a valid result',
      totals: options.totals || {}
    },
    evidence: {
      generated_at: new Date().toISOString(),
      producer: options.producer || gateId,
      target_scope: options.targetScope || '',
      files_scanned: options.filesScanned || 0,
      violations_count: options.violationsCount || 0
    },
    schema: GATE_RESULT_SCHEMA,
    version: GATE_RESULT_VERSION,
    error: {
      message: options.errorMessage || options.message || 'Unknown gate failure',
      details: options.errorDetails || {}
    }
  };

  if (options.legacy && typeof options.legacy === 'object') {
    Object.assign(failureResult, options.legacy);
  }

  emitGateResult(failureResult, { format: options.format });
  return failureResult;
}

module.exports = {
  GATE_RESULT_SCHEMA,
  GATE_RESULT_VERSION,
  VALID_GATE_STATUSES,
  emitGateResult,
  emitGateFailure,
  validateGateResultShape
};
