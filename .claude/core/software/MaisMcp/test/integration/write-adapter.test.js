'use strict';
/**
 * Integration tests -- WriteAdapter
 * Calls the real memory writers against a temporary FRAMEWORK_ROOT, so the
 * project's own memory files are never touched. Each test gets its own root.
 */

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { WriteAdapter } = require('../../src/adapters/memory/write-adapter');
const { McpError } = require('../../src/domain/errors');

const MEMORY_DIR = path.join('.claude', 'Memory');

function readData(root, fileName) {
  const filePath = path.join(root, MEMORY_DIR, fileName);
  const raw = fs.readFileSync(filePath, 'utf8');
  const parsed = JSON.parse(raw);
  return parsed.data || parsed;
}

function allMaisPatterns(root) {
  const data = readData(root, 'maisMemory.json');
  const sections = Object.values(data.behaviors.sections);
  const positive = sections.flatMap(function listPositive(section) { return section.positive; });
  const negative = sections.flatMap(function listNegative(section) { return section.negative; });
  return { positive, negative };
}

describe('WriteAdapter', function () {
  let root;
  let previousRoot;

  beforeEach(function () {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-mcp-write-'));
    previousRoot = process.env.FRAMEWORK_ROOT;
    process.env.FRAMEWORK_ROOT = root;
  });

  afterEach(function () {
    if (previousRoot === undefined) {
      delete process.env.FRAMEWORK_ROOT;
    } else {
      process.env.FRAMEWORK_ROOT = previousRoot;
    }
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('should store content as the decision rule of a framework lesson', async function () {
    // Arrange
    const adapter = new WriteAdapter();
    const rule = 'Write memory through the writer CLI, never by hand.';
    const options = { trigger: 'saving a lesson', context: 'User correction in review' };

    // Act
    const result = await adapter.write('framework', rule, options);

    // Assert
    assert.equal(result.success, true);
    assert.equal(result.status, 'written');
    assert.match(result.entry_id, /^K-\d{6}$/);
    const entries = readData(root, 'frameworkMemory.json').knowledge_base.entries;
    assert.equal(entries.length, 1);
    assert.equal(entries[0].decision_rule, rule);
    assert.equal(entries[0].trigger, 'saving a lesson');
    assert.equal(entries[0].details, 'User correction in review');
  });

  it('should use description as the trigger for clients that do not send one', async function () {
    // Arrange
    const adapter = new WriteAdapter();

    // Act
    await adapter.write('framework', 'Run the suite in a clean worktree first.', { description: 'before a commit' });

    // Assert
    const entries = readData(root, 'frameworkMemory.json').knowledge_base.entries;
    assert.equal(entries[0].trigger, 'before a commit');
  });

  it('should report a repeated lesson as a duplicate with the existing id', async function () {
    // Arrange
    const adapter = new WriteAdapter();
    const options = { trigger: 'saving a lesson' };
    const first = await adapter.write('framework', 'Write memory through the writer CLI.', options);

    // Act
    const second = await adapter.write('framework', 'write memory through the writer CLI', options);

    // Assert
    assert.equal(second.status, 'duplicate');
    assert.equal(second.entry_id, first.entry_id);
    assert.equal(readData(root, 'frameworkMemory.json').knowledge_base.entries.length, 1);
  });

  it('should store id_prefix N as a negative mais pattern and return its N- id', async function () {
    // Arrange
    const adapter = new WriteAdapter();
    const options = { id_prefix: 'N', trigger: 'reporting figures' };

    // Act
    const result = await adapter.write('mais', 'Never publish a number that no command produced.', options);

    // Assert
    assert.equal(result.status, 'written');
    assert.match(result.entry_id, /^N-\d{6}$/);
    const patterns = allMaisPatterns(root);
    assert.equal(patterns.negative.length, 1);
    assert.equal(patterns.positive.length, 0);
  });

  it('should store a mais pattern as positive when id_prefix is not N', async function () {
    // Arrange
    const adapter = new WriteAdapter();
    const options = { trigger: 'verifying a change' };

    // Act
    const result = await adapter.write('mais', 'Verify each change in a clean worktree.', options);

    // Assert
    assert.match(result.entry_id, /^P-\d{6}$/);
    assert.equal(allMaisPatterns(root).positive.length, 1);
  });

  it('should write an agent activity entry', async function () {
    // Arrange
    const adapter = new WriteAdapter();

    // Act
    const result = await adapter.write('agent', 'Indexed the memory files after the review.', { description: 'reindex' });

    // Assert
    assert.equal(result.status, 'written');
    assert.match(result.entry_id, /^MB-/);
  });
});

describe('WriteAdapter error paths', function () {
  let root;
  let previousRoot;

  beforeEach(function () {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-mcp-write-'));
    previousRoot = process.env.FRAMEWORK_ROOT;
    process.env.FRAMEWORK_ROOT = root;
  });

  afterEach(function () {
    if (previousRoot === undefined) {
      delete process.env.FRAMEWORK_ROOT;
    } else {
      process.env.FRAMEWORK_ROOT = previousRoot;
    }
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('should throw MCP_ERR_004 for an unknown tier', async function () {
    // Arrange
    const adapter = new WriteAdapter();

    // Act + Assert
    await assert.rejects(
      async function () {
        await adapter.write('nonexistent_tier', 'This content targets a tier that does not exist.', {});
      },
      function (err) {
        assert.ok(err instanceof McpError, `Expected McpError, got ${err.constructor.name}: ${err.message}`);
        assert.equal(err.code, 'MCP_ERR_004');
        return true;
      }
    );
  });

  it('should throw MCP_ERR_004 instead of reporting success when the lesson has no trigger', async function () {
    // Arrange
    const adapter = new WriteAdapter();

    // Act + Assert
    await assert.rejects(
      async function () {
        await adapter.write('framework', 'A rule long enough but with no trigger at all.', {});
      },
      function (err) {
        assert.ok(err instanceof McpError);
        assert.equal(err.code, 'MCP_ERR_004');
        assert.match(err.message, /rejected/);
        return true;
      }
    );
    const memoryFile = path.join(root, MEMORY_DIR, 'frameworkMemory.json');
    assert.equal(fs.existsSync(memoryFile), false, 'a rejected lesson writes nothing');
  });

  it('should throw MCP_ERR_004 when the rule is too short to act on', async function () {
    // Arrange
    const adapter = new WriteAdapter();

    // Act + Assert
    await assert.rejects(
      async function () {
        await adapter.write('mais', 'x', { trigger: 'anything' });
      },
      function (err) {
        assert.equal(err.code, 'MCP_ERR_004');
        return true;
      }
    );
  });
});
