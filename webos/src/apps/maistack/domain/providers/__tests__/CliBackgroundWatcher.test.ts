// @vitest-environment jsdom
// Unit tests for CliBackgroundWatcher domain service.
// BDD format: describe + it('should...'). AAA pattern.
// CliBackgroundWatcher is pure TS — no I/O, no framework deps.
import { describe, it, expect } from 'vitest';
import { CliBackgroundWatcher } from '../CliBackgroundWatcher';
import type { CliStreamState } from '../CliStreamParser';
import type { SessionLogRecord } from '../CliBackgroundWatcher';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeState(overrides: Partial<CliStreamState> = {}): CliStreamState {
  return {
    seenToolUseIds: new Set(),
    seenToolResultIds: new Set(),
    lastAssistantText: '',
    toolMetaById: new Map(),
    taskStateByTaskId: new Map(),
    pendingAsyncAgentToolIds: new Set(),
    stdoutBuffer: '',
    seenSessionLogRecordKeys: new Set(),
    ...overrides,
  };
}

function makeWatcher(state: CliStreamState, watchStartedAt = 0): CliBackgroundWatcher {
  return new CliBackgroundWatcher(state, watchStartedAt);
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('CliBackgroundWatcher', () => {

  // ── shouldContinue lifecycle ────────────────────────────────────────────────

  describe('shouldContinue()', () => {
    it('should return true when there are pending async agent tool IDs', () => {
      // Arrange
      const state = makeState({ pendingAsyncAgentToolIds: new Set(['tool-1']) });
      const watcher = makeWatcher(state);
      // Act + Assert
      expect(watcher.shouldContinue()).toBe(true);
    });

    it('should return true within 60s after all tasks complete but no assistant text received', () => {
      // Arrange — pendingAsyncAgentToolIds is empty; no text received yet
      const state = makeState({ pendingAsyncAgentToolIds: new Set() });
      const watcher = makeWatcher(state);
      // Act + Assert — first check: allTasksCompletedAt not set yet, so within 60s
      expect(watcher.shouldContinue()).toBe(true);
    });

    it('should return false immediately when all tasks are done and background assistant text was received', () => {
      // Arrange — inject a text record so receivedBackgroundAssistantText = true
      const state = makeState({ pendingAsyncAgentToolIds: new Set() });
      const watchStartedAt = Date.now() - 1000; // started 1s ago
      const watcher = makeWatcher(state, watchStartedAt);

      const textRecord = {
        type: 'assistant',
        uuid: 'test-uuid-1',
        message: {
          content: [{ type: 'text', text: 'hello from background' }],
        },
      };
      watcher.parseSessionLogRecords([textRecord]);

      // Act + Assert
      expect(watcher.shouldContinue()).toBe(false);
    });

    it('should reset allTasksCompletedAt timer when new pending agents appear', () => {
      // Arrange — first call with empty set (starts timer), then add agent
      const state = makeState({ pendingAsyncAgentToolIds: new Set() });
      const watcher = makeWatcher(state);
      watcher.shouldContinue(); // sets allTasksCompletedAt

      // Act — add pending agent, which should reset the timer
      state.pendingAsyncAgentToolIds.add('tool-abc');
      expect(watcher.shouldContinue()).toBe(true);

      // Remove pending, add again — timer resets
      state.pendingAsyncAgentToolIds.clear();
      expect(watcher.shouldContinue()).toBe(true);
    });
  });

  // ── hasPendingAsyncAgents ───────────────────────────────────────────────────

  describe('hasPendingAsyncAgents()', () => {
    it('should return false when no pending async agent tool IDs exist', () => {
      // Arrange
      const state = makeState();
      const watcher = makeWatcher(state);
      // Act + Assert
      expect(watcher.hasPendingAsyncAgents()).toBe(false);
    });

    it('should return true when at least one pending async agent tool ID exists', () => {
      // Arrange
      const state = makeState({ pendingAsyncAgentToolIds: new Set(['tool-id-1']) });
      const watcher = makeWatcher(state);
      // Act + Assert
      expect(watcher.hasPendingAsyncAgents()).toBe(true);
    });
  });

  // ── parseSessionLogRecords — JSONL event parsing ────────────────────────────

  describe('parseSessionLogRecords()', () => {
    it('should return empty array for records with invalid or missing type field', () => {
      // Arrange
      const state = makeState();
      const watcher = makeWatcher(state, Date.now() - 1000);
      const invalidRecords = [
        null as unknown as SessionLogRecord,
        { type: 123 } as unknown as SessionLogRecord,
        {} as unknown as SessionLogRecord,
      ];
      // Act
      const chunks = watcher.parseSessionLogRecords(invalidRecords);
      // Assert
      expect(chunks).toHaveLength(0);
    });

    it('should deduplicate records with the same uuid (idempotent)', () => {
      // Arrange
      const state = makeState();
      const watchStartedAt = Date.now() - 1000;
      const watcher = makeWatcher(state, watchStartedAt);
      const record = {
        type: 'assistant',
        uuid: 'dedup-uuid',
        message: { content: [{ type: 'text', text: 'hello' }] },
      };
      // Act — parse same record twice
      const first = watcher.parseSessionLogRecords([record]);
      const second = watcher.parseSessionLogRecords([record]);
      // Assert — second parse produces no chunks (already seen)
      expect(first.length).toBeGreaterThanOrEqual(1);
      expect(second).toHaveLength(0);
    });

    it('should parse assistant text records after watchStartedAt and emit text chunks', () => {
      // Arrange
      const state = makeState();
      const watchStartedAt = Date.now() - 5000; // started 5s ago
      const watcher = makeWatcher(state, watchStartedAt);
      const record = {
        type: 'assistant',
        uuid: 'text-uuid-1',
        timestamp: new Date().toISOString(),
        message: { content: [{ type: 'text', text: 'assistant response text' }] },
      };
      // Act
      const chunks = watcher.parseSessionLogRecords([record]);
      // Assert
      const textChunk = chunks.find((c) => c.type === 'text');
      expect(textChunk).toBeDefined();
      expect((textChunk as { type: 'text'; text: string }).text).toBe('assistant response text');
    });

    it('should NOT emit text chunks for records timestamped before watchStartedAt', () => {
      // Arrange
      const state = makeState();
      const watchStartedAt = Date.now(); // now
      const watcher = makeWatcher(state, watchStartedAt);
      const record = {
        type: 'assistant',
        uuid: 'old-uuid',
        timestamp: new Date(watchStartedAt - 10000).toISOString(), // 10s in the past
        message: { content: [{ type: 'text', text: 'old message' }] },
      };
      // Act
      const chunks = watcher.parseSessionLogRecords([record]);
      // Assert — no text chunks from old records
      expect(chunks.filter((c) => c.type === 'text')).toHaveLength(0);
    });

    it('should parse tool_use blocks in assistant records and emit tool_use chunks', () => {
      // Arrange
      const state = makeState();
      const watchStartedAt = Date.now() - 5000;
      const watcher = makeWatcher(state, watchStartedAt);
      const record = {
        type: 'assistant',
        uuid: 'tool-uuid-1',
        timestamp: new Date().toISOString(),
        message: {
          content: [
            {
              type: 'tool_use',
              id: 'tool-call-1',
              name: 'Bash',
              input: { command: 'ls' },
            },
          ],
        },
      };
      // Act
      const chunks = watcher.parseSessionLogRecords([record]);
      // Assert
      const toolUseChunk = chunks.find((c) => c.type === 'tool_use');
      expect(toolUseChunk).toBeDefined();
      expect((toolUseChunk as { toolId: string }).toolId).toBe('tool-call-1');
    });

    it('should not re-emit tool_use chunks for already-seen tool IDs', () => {
      // Arrange
      const state = makeState({ seenToolUseIds: new Set(['tool-call-dup']) });
      const watchStartedAt = Date.now() - 5000;
      const watcher = makeWatcher(state, watchStartedAt);
      const record = {
        type: 'assistant',
        uuid: 'dup-tool-uuid',
        timestamp: new Date().toISOString(),
        message: {
          content: [
            { type: 'tool_use', id: 'tool-call-dup', name: 'Read', input: { file_path: '/tmp/x' } },
          ],
        },
      };
      // Act
      const chunks = watcher.parseSessionLogRecords([record]);
      // Assert — tool_use already seen, should not re-emit
      expect(chunks.filter((c) => c.type === 'tool_use')).toHaveLength(0);
    });

    it('should process multiple records in order and return all resulting chunks', () => {
      // Arrange
      const state = makeState();
      const watchStartedAt = Date.now() - 5000;
      const watcher = makeWatcher(state, watchStartedAt);
      const records = [
        {
          type: 'assistant',
          uuid: 'multi-1',
          timestamp: new Date().toISOString(),
          message: { content: [{ type: 'text', text: 'first' }] },
        },
        {
          type: 'assistant',
          uuid: 'multi-2',
          timestamp: new Date().toISOString(),
          message: { content: [{ type: 'text', text: 'second' }] },
        },
      ];
      // Act
      const chunks = watcher.parseSessionLogRecords(records);
      // Assert
      const textChunks = chunks.filter((c) => c.type === 'text');
      expect(textChunks).toHaveLength(2);
    });
  });
});
