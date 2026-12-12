'use strict';
/**
 * Unit tests -- AgentLookupService
 * Pure domain logic: no I/O. Mocks AgentLookupPort only.
 */

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const { AgentLookupService } = require('../../src/domain/services/agent-lookup-service');

describe('AgentLookupService', function () {
  let mockPort;
  let service;

  beforeEach(function () {
    // Arrange: fresh mock port per test -- no shared mutable state (AP-QA-003)
    mockPort = {
      _calls: [],
      _stubbedQueryResult: { agents: [], total: 0 },
      async queryAgents(filters) {
        this._calls.push({ method: 'queryAgents', filters });
        return this._stubbedQueryResult;
      },
    };

    service = new AgentLookupService(mockPort);
  });

  it('should call agentLookupPort.queryAgents with filters', async function () {
    // Arrange
    const filters = { domain: 'back', tier: 'diamond' };
    mockPort._stubbedQueryResult = {
      agents: [
        { name: 'mais_back_one', domain: 'back', tier: 'diamond' },
        { name: 'mais_back_two', domain: 'back', tier: 'diamond' }
      ],
      total: 2
    };

    // Act
    const result = await service.queryAgents(filters);

    // Assert: port received the exact filters object
    assert.ok(
      mockPort._calls.length > 0,
      'agentLookupPort.queryAgents must have been called'
    );
    assert.equal(
      mockPort._calls[0].filters.domain,
      'back',
      'filter.domain must be passed through to the port'
    );
    assert.equal(
      mockPort._calls[0].filters.tier,
      'diamond',
      'filter.tier must be passed through to the port'
    );

    // Assert: result is forwarded from port
    assert.ok(Array.isArray(result.agents), 'result.agents must be an array');
    assert.equal(result.total, 2);
    assert.equal(result.agents[0].name, 'mais_back_one');
  });

});
