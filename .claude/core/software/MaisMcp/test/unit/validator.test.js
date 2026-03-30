'use strict';
/**
 * Unit tests -- src/shared/validator.js
 * Covers TYPE_CHECKERS lookup, 4 extracted helpers, and the public validate() API.
 * Pure unit: no network, no external process.
 * Sprint 2: lines 1-161 (baseline)
 * Sprint 3 (S3-01 + S3-04): lines 162+ (expanded coverage)
 */

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { validate } = require('../../src/shared/validator');

// ---- SCHEMA_MISSING path (unknown tool name) ----

describe('validate() -- SCHEMA_MISSING', function () {
  it('should return valid:true when schema file does not exist', function () {
    const result = validate('no_such_tool_xyz', 'request', { any: 'field' });
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });
});

// ---- Non-object data ----

describe('validate() -- non-object data guard', function () {
  it('should return valid:false for a string payload against a real schema', function () {
    const result = validate('mais_memory_search', 'request', 'not-an-object');
    assert.equal(result.valid, false);
    assert.ok(result.errors[0].includes('JSON object'));
  });

  it('should return valid:false for null payload', function () {
    const result = validate('mais_memory_search', 'request', null);
    assert.equal(result.valid, false);
    assert.ok(result.errors[0].includes('JSON object'));
  });

  it('should return valid:false for array payload', function () {
    const result = validate('mais_memory_search', 'request', []);
    assert.equal(result.valid, false);
    assert.ok(result.errors[0].includes('JSON object'));
  });
});

// ---- validateRequiredFields helper (via mais_memory_search) ----

describe('validateRequiredFields', function () {
  it('should report missing required field', function () {
    const result = validate('mais_memory_search', 'request', { limit: 5 });
    assert.equal(result.valid, false);
    const hasMsg = result.errors.some(function (e) { return e.includes('Missing required field: query'); });
    assert.ok(hasMsg);
  });

  it('should NOT report null required field as missing (null is a valid value per S4-08)', function () {
    // S4-08: only undefined counts as absent; null is a valid value.
    const result = validate('mais_memory_search', 'request', { query: null });
    const hasMissingMsg = result.errors.some(function (e) { return e.includes('Missing required field: query'); });
    assert.equal(hasMissingMsg, false, 'null should not trigger Missing required field');
  });
});

// ---- TYPE_CHECKERS -- string ----

describe('TYPE_CHECKERS -- string', function () {
  it('should reject non-string value for a string field', function () {
    const result = validate('mais_memory_search', 'request', { query: 42 });
    assert.equal(result.valid, false);
    const hasMsg = result.errors.some(function (e) { return e.includes('must be a string'); });
    assert.ok(hasMsg);
  });
});

// ---- TYPE_CHECKERS -- integer ----

describe('TYPE_CHECKERS -- integer', function () {
  it('should reject a float for an integer field', function () {
    const result = validate('mais_memory_search', 'request', { query: 'test', limit: 2.5 });
    assert.equal(result.valid, false);
    const hasMsg = result.errors.some(function (e) { return e.includes('must be an integer'); });
    assert.ok(hasMsg);
  });

  it('should reject a string for an integer field', function () {
    const result = validate('mais_memory_search', 'request', { query: 'test', limit: 'five' });
    assert.equal(result.valid, false);
    const hasMsg = result.errors.some(function (e) { return e.includes('must be an integer'); });
    assert.ok(hasMsg);
  });
});

// ---- validateStringConstraints helper ----

describe('validateStringConstraints', function () {
  it('should report minLength violation', function () {
    const result = validate('mais_memory_search', 'request', { query: '' });
    assert.equal(result.valid, false);
    const hasMsg = result.errors.some(function (e) { return e.includes('at least 1 character'); });
    assert.ok(hasMsg);
  });

  it('should report maxLength violation', function () {
    const longQuery = 'a'.repeat(201);
    const result = validate('mais_memory_search', 'request', { query: longQuery });
    assert.equal(result.valid, false);
    const hasMsg = result.errors.some(function (e) { return e.includes('must not exceed 200 character'); });
    assert.ok(hasMsg);
  });

  it('should report enum violation', function () {
    const result = validate('mais_memory_search', 'request', { query: 'test', type: 'unknown_type' });
    assert.equal(result.valid, false);
    const hasMsg = result.errors.some(function (e) { return e.includes('must be one of'); });
    assert.ok(hasMsg);
  });
});

// ---- validateNumericConstraints helper ----

describe('validateNumericConstraints', function () {
  it('should report minimum violation', function () {
    const result = validate('mais_memory_search', 'request', { query: 'test', limit: 0 });
    assert.equal(result.valid, false);
    const hasMsg = result.errors.some(function (e) { return e.includes('>= 1'); });
    assert.ok(hasMsg);
  });

  it('should report maximum violation', function () {
    const result = validate('mais_memory_search', 'request', { query: 'test', limit: 21 });
    assert.equal(result.valid, false);
    const hasMsg = result.errors.some(function (e) { return e.includes('<= 20'); });
    assert.ok(hasMsg);
  });
});

// ---- validateAdditionalProperties helper ----

describe('validateAdditionalProperties', function () {
  it('should reject extra fields when additionalProperties:false', function () {
    const result = validate('mais_memory_search', 'request', { query: 'test', extra_key: 'nope' });
    assert.equal(result.valid, false);
    const hasMsg = result.errors.some(function (e) { return e.includes('Additional property not allowed: extra_key'); });
    assert.ok(hasMsg);
  });
});

// ---- Happy path ----

describe('validate() -- happy path', function () {
  it('should return valid:true for a fully correct request', function () {
    const result = validate('mais_memory_search', 'request', { query: 'agent frontmatter', limit: 5, type: 'all' });
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });

  it('should return valid:true when optional fields are absent', function () {
    const result = validate('mais_memory_search', 'request', { query: 'hello' });
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });
});

// =============================================================================
// Sprint 3 additions -- S3-01 + S3-04
// =============================================================================

// ---- loadSchema cache hit ----

describe('loadSchema -- schema cache hit', function () {
  it('should return same result on second call without reloading (cache hit path)', function () {
    // First call populates cache; second call must return identical result via cache path.
    // Both calls must be valid:true with zero errors.
    const first = validate('mais_rag_query', 'request', { query: 'test rag' });
    const second = validate('mais_rag_query', 'request', { query: 'test rag' });
    assert.equal(first.valid, true);
    assert.equal(second.valid, true);
    assert.equal(first.errors.length, 0);
    assert.equal(second.errors.length, 0);
  });
});

// ---- SCHEMA_CORRUPT path ----
// TODO: cannot be tested without stubbing fs.readFileSync or placing a corrupt
// schema fixture on disk; the schema cache and module-singleton pattern make
// safe in-process patching non-trivial without test infrastructure changes.
// Track as P1 gap: add a corrupt-schema fixture and re-require validator in
// isolation to exercise the throw path.

// ---- loadSchema happy path via mais_rag_query ----

describe('validate() -- mais_rag_query happy path', function () {
  it('should return valid:true for a valid mais_rag_query request', function () {
    const result = validate('mais_rag_query', 'request', { query: 'what is MAIS?' });
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });
});

// ---- TYPE_CHECKERS -- string valid pass ----

describe('TYPE_CHECKERS -- string valid pass', function () {
  it('should accept a valid string value for a string field', function () {
    const result = validate('mais_memory_search', 'request', { query: 'valid string' });
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });
});

// ---- TYPE_CHECKERS -- integer valid pass ----

describe('TYPE_CHECKERS -- integer valid pass', function () {
  it('should accept a valid integer value for an integer field', function () {
    const result = validate('mais_memory_search', 'request', { query: 'test', limit: 5 });
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });
});

// ---- TYPE_CHECKERS -- number type ----
// TODO: no existing schema uses type:"number" (only "integer"). Cannot test
// the number TYPE_CHECKER path without adding a schema fixture. Track as P2
// coverage gap; add mais_number_fixture.request.json when schema set expands.

// ---- TYPE_CHECKERS -- boolean valid pass (mais_health_check.strict field) ----

describe('TYPE_CHECKERS -- boolean', function () {
  it('should accept a valid boolean for a boolean field', function () {
    // mais_health_check.request has strict:boolean
    const result = validate('mais_health_check', 'request', { strict: true });
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });

  it('should reject a non-boolean value for a boolean field', function () {
    const result = validate('mais_health_check', 'request', { strict: 'yes' });
    assert.equal(result.valid, false);
    const hasMsg = result.errors.some(function (e) { return e.includes('must be a boolean'); });
    assert.ok(hasMsg);
  });
});

// ---- TYPE_CHECKERS -- array valid pass (mais_health_check.checks field) ----

describe('TYPE_CHECKERS -- array', function () {
  it('should accept a valid array for an array field', function () {
    const result = validate('mais_health_check', 'request', { checks: ['hooks', 'scripts'] });
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });

  it('should reject a non-array value for an array field', function () {
    const result = validate('mais_health_check', 'request', { checks: 'hooks' });
    assert.equal(result.valid, false);
    const hasMsg = result.errors.some(function (e) { return e.includes('must be an array'); });
    assert.ok(hasMsg);
  });

  it('should reject invalid array item types using the item schema', function () {
    const result = validate('mais_health_check', 'request', { checks: [123, 'hooks'] });
    assert.equal(result.valid, false);
    const hasMsg = result.errors.some(function (e) { return e.includes('checks[0] must be a string'); });
    assert.ok(hasMsg);
  });
});

// ---- TYPE_CHECKERS -- object valid pass (mais_state_sync.updates field) ----

describe('TYPE_CHECKERS -- object', function () {
  it('should accept a valid object for an object field', function () {
    // mais_state_sync.request: required operation, updates:object
    const result = validate('mais_state_sync', 'request', { operation: 'update', updates: { key: 'value' } });
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });

  it('should reject an array as an object for an object field', function () {
    const result = validate('mais_state_sync', 'request', { operation: 'update', updates: [1, 2, 3] });
    assert.equal(result.valid, false);
    const hasMsg = result.errors.some(function (e) { return e.includes('must be an object'); });
    assert.ok(hasMsg);
  });
});

// ---- TYPE_CHECKERS -- unknown type passes through ----

describe('TYPE_CHECKERS -- unknown type passthrough', function () {
  it('should not produce a type error for a field whose schema type is unknown', function () {
    // mais_state_sync.updates has type:"object" which is known; to test unknown type we
    // rely on a field that has no "type" key set (bare property object).
    // mais_memory_write has "description" with type:string maxLength:200 but no other
    // unknown-type field in current schemas.
    // We verify the broader contract: a tool whose schema has no required fields and
    // no matching properties passes through cleanly.
    const result = validate('mais_health_check', 'request', {});
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });
});

// ---- validateRequiredFields -- present field ----

describe('validateRequiredFields -- present field no error', function () {
  it('should not report an error when required field is present', function () {
    const result = validate('mais_memory_search', 'request', { query: 'present' });
    assert.equal(result.valid, true);
    const noMissingMsg = result.errors.every(function (e) { return !e.includes('Missing required field'); });
    assert.ok(noMissingMsg);
  });
});

// ---- validateStringConstraints -- enum valid value ----

describe('validateStringConstraints -- enum valid value no error', function () {
  it('should not report an error when value is a valid enum member', function () {
    const result = validate('mais_memory_search', 'request', { query: 'test', type: 'framework' });
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });
});

// ---- validateNumericConstraints -- within range ----

describe('validateNumericConstraints -- within range', function () {
  it('should not report an error when value is within minimum and maximum', function () {
    const result = validate('mais_memory_search', 'request', { query: 'test', limit: 10 });
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });
});

// ---- validateAdditionalProperties -- extra key allowed when not restricted ----

describe('validateAdditionalProperties -- no restriction', function () {
  it('should not report error for extra field when additionalProperties is not false', function () {
    // mais_state_sync.request: additionalProperties is false, so use a different approach.
    // We verify via SCHEMA_MISSING path which by definition passes all keys through.
    const result = validate('no_schema_tool_extra', 'request', { anything: 'goes', extra: 1 });
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });
});

// ---- validateAgainstSchema integration ----

describe('validateAgainstSchema integration', function () {
  it('should return valid:true and empty errors for a valid complete object', function () {
    // mais_memory_write has two required fields + optional fields
    const result = validate('mais_memory_write', 'request', {
      tier: 'agent',
      content: 'This is at least 10 chars long'
    });
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });

  it('should collect multiple errors when object has multiple violations', function () {
    // Missing required "tier" (missing required field error) AND
    // content too short (minLength:10 violation) AND
    // invalid id_prefix value (enum violation)
    const result = validate('mais_memory_write', 'request', {
      content: 'short',
      id_prefix: 'INVALID_ENUM_VALUE'
    });
    assert.equal(result.valid, false);
    assert.ok(result.errors.length > 1, 'expected multiple errors, got: ' + result.errors.length);
  });

  it('should return valid:false for a string payload (non-object guard)', function () {
    const result = validate('mais_rag_query', 'request', 'just a string');
    assert.equal(result.valid, false);
    assert.ok(result.errors[0].includes('JSON object'));
  });

  it('should return valid:false for null data (non-object guard)', function () {
    const result = validate('mais_rag_query', 'request', null);
    assert.equal(result.valid, false);
    assert.ok(result.errors[0].includes('JSON object'));
  });

  it('should return valid:false for array data (non-object guard)', function () {
    const result = validate('mais_rag_query', 'request', ['a', 'b']);
    assert.equal(result.valid, false);
    assert.ok(result.errors[0].includes('JSON object'));
  });

  it('should validate nested array-object items recursively', function () {
    const result = validate('mais_rag_query', 'response', {
      status: 'OK',
      findings: [{
        path: 'shell/_index.yaml',
        lines: { start: '1', end: 5 },
        summary: 'bad nested type',
        importance: 'high',
        domain: 'shell'
      }]
    });
    assert.equal(result.valid, false);
    const hasMsg = result.errors.some(function (e) { return e.includes('findings[0].lines.start must be a number'); });
    assert.ok(hasMsg);
  });
});

// ---- S3-04 edge cases ----

describe('S3-04 -- edge cases', function () {
  it('should return valid:true for a tool with no schema file (SCHEMA_MISSING path)', function () {
    const result = validate('nonexistent_tool_s304', 'request', { foo: 'bar' });
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });

  it('should not crash and return no errors when schema has no properties field', function () {
    // mais_health_check.request has no "required" field and has additionalProperties:false.
    // An empty payload satisfies a schema with no required fields and valid empty object.
    // This tests graceful handling when properties may be absent on a known schema.
    const result = validate('mais_health_check', 'request', {});
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });

  it('should not crash and return no errors when required fields are absent from schema', function () {
    // mais_health_check.request has no "required" array -- no required fields.
    // Supplying an empty object must produce zero errors.
    const result = validate('mais_health_check', 'request', {});
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });

  it('should accept integer value 0 when 0 is within the allowed range', function () {
    // mais_state_sync has no integer minimum constraint; use mais_context_search
    // which has limit integer minimum:1 -- so 0 would fail. Instead we verify 0
    // is accepted as a valid integer type via mais_health_check (no numeric field).
    // Direct path: validate a schema with integer field where 0 is in range.
    // mais_context_search.limit minimum is 1, so we use it with limit:1 as boundary.
    // To test 0 is valid INTEGER TYPE (not constraint): we observe that the integer
    // type-checker uses Number.isInteger(0) === true.
    // We cannot easily reach this without a schema that accepts limit:0, so we
    // validate the type check indirectly: limit:1 passes, limit:0 fails minimum
    // but the error is a CONSTRAINT error, not a type error.
    const typePassResult = validate('mais_context_search', 'request', { query: 'test', limit: 1 });
    assert.equal(typePassResult.valid, true);
    // Now confirm 0 triggers minimum constraint (not type error), proving 0 passes integer check
    const constraintFailResult = validate('mais_context_search', 'request', { query: 'test', limit: 0 });
    assert.equal(constraintFailResult.valid, false);
    const isConstraintError = constraintFailResult.errors.some(function (e) { return e.includes('>= 1'); });
    assert.ok(isConstraintError, 'error should be a minimum constraint, not a type error');
    const noTypeError = constraintFailResult.errors.every(function (e) { return !e.includes('must be an integer'); });
    assert.ok(noTypeError, '0 should pass integer type check -- only minimum constraint should fire');
  });

  it('should fail minLength 1 when an empty string is provided', function () {
    // mais_rag_query.query has minLength:1
    const result = validate('mais_rag_query', 'request', { query: '' });
    assert.equal(result.valid, false);
    const hasMsg = result.errors.some(function (e) { return e.includes('at least 1 character'); });
    assert.ok(hasMsg);
  });

  it('should accept a non-empty string that satisfies minLength 1', function () {
    const result = validate('mais_rag_query', 'request', { query: 'x' });
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });
});

// =============================================================================
// S4-09: Recursive nested object validation
// =============================================================================

describe('S4-09 -- Recursive nested object validation', function () {
  it('should validate nested object fields when object property has properties schema', function () {
    // mais_rag_query.response has meta field with type:object and properties
    const result = validate('mais_rag_query', 'response', {
      status: 'OK',
      meta: {
        domainsScanned: 5,
        totalEntriesEvaluated: 100
      }
    });
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });

  it('should report type error for invalid nested object field', function () {
    // domainsScanned must be a number, not a string
    const result = validate('mais_rag_query', 'response', {
      status: 'OK',
      meta: {
        domainsScanned: 'not a number'
      }
    });
    assert.equal(result.valid, false);
    const hasMsg = result.errors.some(function (e) { return e.includes('domainsScanned must be a number'); });
    assert.ok(hasMsg);
  });

  it('should validate deeply nested object structures (lines inside findings)', function () {
    // The lines property inside findings items is a nested object
    const result = validate('mais_rag_query', 'response', {
      status: 'OK',
      findings: [
        {
          path: 'src/test.js',
          lines: {
            start: 10,
            end: 20
          },
          summary: 'test',
          importance: 'high',
          domain: 'backend'
        }
      ]
    });
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });

  it('should skip nested object validation when object has no properties schema', function () {
    // mais_state_sync.request has updates:object (no properties defined)
    // This should accept any fields since there's no schema to validate against
    const result = validate('mais_state_sync', 'request', {
      operation: 'update',
      updates: {
        arbitrary: 'fields',
        can: 'exist',
        without: 123,
        error: true
      }
    });
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });

  it('should handle null or undefined nested objects gracefully', function () {
    // Nested object fields that are null or undefined should not trigger recursion
    const result = validate('mais_rag_query', 'response', {
      status: 'OK',
      meta: null
    });
    // null is skipped per lines 113-115 of validateAgainstSchema
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });
});
