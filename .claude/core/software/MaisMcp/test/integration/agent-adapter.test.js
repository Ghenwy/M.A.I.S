'use strict';
/**
 * Integration test -- AgentAdapter
 * Reads the real agents.json and escalation-matrix.json files.
 * Read-only: no writes, no shared state modified.
 */

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { AgentAdapter } = require('../../src/adapters/agents/agent-adapter');

describe('AgentAdapter', function () {
  it('should return backend agents when domain filter is back', async function () {
    // Arrange
    const adapter = new AgentAdapter();
    const filters = { domain: 'backend' };

    // Act
    const result = await adapter.queryAgents(filters);

    // Assert: result shape contract
    assert.ok(
      typeof result === 'object' && result !== null,
      'result must be a non-null object'
    );
    assert.ok(
      Array.isArray(result.agents),
      'result.agents must be an array'
    );
    assert.ok(
      typeof result.total === 'number',
      'result.total must be a number'
    );

    // Assert: at least one backend agent must exist in agents.json
    assert.ok(
      result.total > 0,
      `Expected at least one backend agent with domain "backend", got ${result.total}`
    );
    assert.equal(
      result.total,
      result.agents.length,
      'result.total must equal result.agents.length'
    );

    // Assert: every returned agent has name and tier fields
    for (const agent of result.agents) {
      assert.ok(
        typeof agent.name === 'string' && agent.name.length > 0,
        `Every agent must have a non-empty name string, got: ${JSON.stringify(agent.name)}`
      );
      assert.ok(
        typeof agent.tier === 'string' && agent.tier.length > 0,
        `Every agent must have a non-empty tier string, got: ${JSON.stringify(agent.tier)} for agent "${agent.name}"`
      );
    }
  });
});

describe('AgentAdapter error paths', function () {
  it('should return empty agents when no name matches', async function () {
    // Arrange
    const adapter = new AgentAdapter();
    // Act
    const result = await adapter.queryAgents({ name: 'zzz_nonexistent_agent_xyz_000' });
    // Assert
    assert.equal(result.total, 0, 'total must be 0 for nonexistent agent');
    assert.deepEqual(result.agents, [], 'agents must be empty array');
  });

  it('should return null for nonexistent escalation path', async function () {
    // Arrange
    const adapter = new AgentAdapter();
    // Act
    const result = await adapter.getEscalation('nonexistent_from', 'nonexistent_to');
    // Assert
    assert.equal(result, null, 'getEscalation must return null when path not found');
  });
});
