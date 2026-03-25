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
    const filters = { domain: 'back' };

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
      `Expected at least one backend agent with domain "back", got ${result.total}`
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
