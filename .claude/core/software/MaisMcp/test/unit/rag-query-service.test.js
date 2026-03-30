'use strict';
/**
 * Unit tests -- RagQueryService
 * Pure domain logic: no I/O. Mocks RagAdapter port only.
 */

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const { RagQueryService } = require('../../src/domain/services/rag-query-service');
const { McpError } = require('../../src/domain/errors');

describe('RagQueryService', function () {
  let mockAdapter;
  let service;

  beforeEach(function () {
    // Arrange: fresh mock adapter for each test -- no shared mutable state
    mockAdapter = {
      _calls: [],
      _stubbedResult: {
        status: 'OK',
        ragName: 'test-rag',
        query: 'test',
        findings: []
      },
      _shouldThrow: false,
      _throwError: null,
      async query(queryText, ragName) {
        this._calls.push({ queryText, ragName });
        if (this._shouldThrow) {
          throw this._throwError;
        }
        return this._stubbedResult;
      }
    };

    service = new RagQueryService(mockAdapter);
  });

  it('should throw MCP_ERR_004 when query is null', async function () {
    await assert.rejects(
      async function () { await service.query({ query: null }); },
      function (err) {
        assert.ok(err instanceof McpError, `Expected McpError, got ${err.constructor.name}`);
        assert.equal(err.code, 'MCP_ERR_004');
        return true;
      }
    );
  });

  it('should throw MCP_ERR_004 when query is missing from args', async function () {
    await assert.rejects(
      async function () { await service.query({}); },
      function (err) {
        assert.ok(err instanceof McpError);
        assert.equal(err.code, 'MCP_ERR_004');
        return true;
      }
    );
  });

  it('should throw MCP_ERR_004 for whitespace-only query', async function () {
    await assert.rejects(
      async function () { await service.query({ query: '   ' }); },
      function (err) {
        assert.ok(err instanceof McpError);
        assert.equal(err.code, 'MCP_ERR_004');
        return true;
      }
    );
  });

  it('should pass trimmed query text to adapter', async function () {
    // Arrange
    const args = { query: '  dock autohide  ' };

    // Act
    await service.query(args);

    // Assert: adapter received trimmed string
    assert.ok(mockAdapter._calls.length > 0, 'adapter.query must have been called');
    assert.equal(mockAdapter._calls[0].queryText, 'dock autohide');
  });

  it('should pass rag_name to adapter when provided', async function () {
    // Arrange
    const args = { query: 'dock', rag_name: 'mais-rag-docs' };

    // Act
    await service.query(args);

    // Assert
    assert.ok(mockAdapter._calls.length > 0, 'adapter.query must have been called');
    assert.equal(mockAdapter._calls[0].ragName, 'mais-rag-docs');
  });

  it('should pass undefined ragName when rag_name is absent', async function () {
    // Arrange
    const args = { query: 'dock' };

    // Act
    await service.query(args);

    // Assert
    assert.ok(mockAdapter._calls.length > 0, 'adapter.query must have been called');
    assert.equal(mockAdapter._calls[0].ragName, undefined);
  });

  it('should propagate RAG_NOT_CONFIGURED status from adapter', async function () {
    // Arrange
    mockAdapter._stubbedResult = { status: 'RAG_NOT_CONFIGURED' };

    // Act
    const result = await service.query({ query: 'dock' });

    // Assert
    assert.equal(result.status, 'RAG_NOT_CONFIGURED');
  });

  it('should propagate RAG_NOT_FOUND status from adapter', async function () {
    // Arrange
    mockAdapter._stubbedResult = { status: 'RAG_NOT_FOUND', ragName: 'unknown' };

    // Act
    const result = await service.query({ query: 'dock', rag_name: 'unknown' });

    // Assert
    assert.equal(result.status, 'RAG_NOT_FOUND');
    assert.equal(result.ragName, 'unknown');
  });

  it('should return OK result with findings from adapter', async function () {
    // Arrange
    mockAdapter._stubbedResult = {
      status: 'OK',
      ragName: 'mais-rag-docs',
      query: 'dock autohide',
      findings: [
        { path: '/some/file.ts', lines: { start: 1, end: 50 }, summary: 'dock logic', importance: 'high', domain: 'shell_lib', see_also: [], score: 3 }
      ],
      meta: { domainsScanned: 1, totalEntriesEvaluated: 10, staleDomains: [] }
    };

    // Act
    const result = await service.query({ query: 'dock autohide' });

    // Assert
    assert.equal(result.status, 'OK');
    assert.ok(Array.isArray(result.findings));
    assert.equal(result.findings.length, 1);
    assert.equal(result.findings[0].domain, 'shell_lib');
  });

  it('should propagate McpError thrown by adapter', async function () {
    // Arrange
    mockAdapter._shouldThrow = true;
    mockAdapter._throwError = new McpError('MCP_ERR_003', 'YAML index unreadable');

    // Act + Assert
    await assert.rejects(
      async function () { await service.query({ query: 'dock' }); },
      function (err) {
        assert.ok(err instanceof McpError);
        assert.equal(err.code, 'MCP_ERR_003');
        return true;
      }
    );
  });
});
