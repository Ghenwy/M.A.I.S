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
      _lastQueryFilters: null,
      _lastEscalationFrom: null,
      _lastEscalationTo: null,
      _stubbedQueryResult: { agents: [], total: 0 },
      _stubbedEscalationResult: null,
      async queryAgents(filters) {
        this._lastQueryFilters = filters;
        return this._stubbedQueryResult;
      },
      async getEscalation(from, to) {
        this._lastEscalationFrom = from;
        this._lastEscalationTo = to;
        return this._stubbedEscalationResult;
      }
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
      mockPort._lastQueryFilters !== null,
      'agentLookupPort.queryAgents must have been called'
    );
    assert.equal(
      mockPort._lastQueryFilters.domain,
      'back',
      'filter.domain must be passed through to the port'
    );
    assert.equal(
      mockPort._lastQueryFilters.tier,
      'diamond',
      'filter.tier must be passed through to the port'
    );

    // Assert: result is forwarded from port
    assert.ok(Array.isArray(result.agents), 'result.agents must be an array');
    assert.equal(result.total, 2);
    assert.equal(result.agents[0].name, 'mais_back_one');
  });

  it('should call agentLookupPort.getEscalation with from and to', async function () {
    // Arrange
    const fromAgent = 'mais_qa_one';
    const toAgent = 'mais_qa_master';
    mockPort._stubbedEscalationResult = {
      channel: 'agent_to_master',
      via: 'AgentTool',
      msg_type: 'escalation'
    };

    // Act
    const result = await service.getEscalation(fromAgent, toAgent);

    // Assert: port received the exact from and to values
    assert.equal(
      mockPort._lastEscalationFrom,
      fromAgent,
      'agentLookupPort.getEscalation must be called with from agent name'
    );
    assert.equal(
      mockPort._lastEscalationTo,
      toAgent,
      'agentLookupPort.getEscalation must be called with to agent name'
    );

    // Assert: escalation result is forwarded from port
    assert.ok(result !== null, 'result must not be null for a known escalation path');
    assert.equal(result.channel, 'agent_to_master');
    assert.equal(result.via, 'AgentTool');
    assert.equal(result.msg_type, 'escalation');
  });
});
