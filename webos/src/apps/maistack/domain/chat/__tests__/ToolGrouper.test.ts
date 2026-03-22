import { describe, it, expect } from 'vitest';
import { deriveLegacyToolGroups } from '../ToolGrouper';
import type { ToolUse } from '../Message';

describe('ToolGrouper', () => {
  describe('deriveLegacyToolGroups', () => {
    it('should return empty array when message has no toolUses', () => {
      // Arrange
      const message = {};

      // Act
      const result = deriveLegacyToolGroups(message);

      // Assert
      expect(result).toEqual([]);
    });

    it('should return empty array when toolUses is empty', () => {
      // Arrange
      const message = { toolUses: [] };

      // Act
      const result = deriveLegacyToolGroups(message);

      // Assert
      expect(result).toEqual([]);
    });

    it('should filter out agent-kind tools', () => {
      // Arrange
      const message = {
        toolUses: [
          {
            id: 'tool-1',
            name: 'my_agent',
            kind: 'agent',
            input: {},
          } as ToolUse,
          {
            id: 'tool-2',
            name: 'my_tool',
            kind: 'tool',
            input: {},
          } as ToolUse,
        ],
      };

      // Act
      const result = deriveLegacyToolGroups(message);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].groupKey).toBe('my_tool');
    });

    it('should create single tool group with running status', () => {
      // Arrange
      const message = {
        toolUses: [
          {
            id: 'tool-1',
            name: 'fetch_url',
            input: {},
            status: 'running',
          } as ToolUse,
        ],
      };

      // Act
      const result = deriveLegacyToolGroups(message);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        groupKey: 'fetch_url',
        displayName: 'fetch_url',
        count: 1,
        runningCount: 1,
        doneCount: 0,
        errorCount: 0,
        cancelledCount: 0,
        status: 'running',
        toolIds: ['tool-1'],
      });
    });

    it('should infer status as "done" when result is defined and status is undefined', () => {
      // Arrange
      const message = {
        toolUses: [
          {
            id: 'tool-1',
            name: 'compute',
            input: {},
            result: { value: 42 },
          } as ToolUse,
        ],
      };

      // Act
      const result = deriveLegacyToolGroups(message);

      // Assert
      expect(result[0].status).toBe('done');
      expect(result[0].doneCount).toBe(1);
    });

    it('should infer status as "running" when result is undefined and status is undefined', () => {
      // Arrange
      const message = {
        toolUses: [
          {
            id: 'tool-1',
            name: 'processing',
            input: {},
          } as ToolUse,
        ],
      };

      // Act
      const result = deriveLegacyToolGroups(message);

      // Assert
      expect(result[0].status).toBe('running');
      expect(result[0].runningCount).toBe(1);
    });

    it('should use groupKey when provided, fallback to rawName, then name', () => {
      // Arrange
      const message = {
        toolUses: [
          {
            id: 'tool-1',
            groupKey: 'custom_group',
            rawName: 'raw_name',
            name: 'fallback_name',
            input: {},
          } as ToolUse,
        ],
      };

      // Act
      const result = deriveLegacyToolGroups(message);

      // Assert
      expect(result[0].groupKey).toBe('custom_group');
    });

    it('should use displayName when provided, fallback to rawName, then name', () => {
      // Arrange
      const message = {
        toolUses: [
          {
            id: 'tool-1',
            name: 'base_name',
            displayName: 'Pretty Display Name',
            input: {},
          } as ToolUse,
        ],
      };

      // Act
      const result = deriveLegacyToolGroups(message);

      // Assert
      expect(result[0].displayName).toBe('Pretty Display Name');
    });

    it('should group multiple tools by groupKey and aggregate counts', () => {
      // Arrange
      const message = {
        toolUses: [
          {
            id: 'tool-1',
            groupKey: 'api_calls',
            name: 'fetch',
            status: 'running',
            input: {},
          } as ToolUse,
          {
            id: 'tool-2',
            groupKey: 'api_calls',
            name: 'request',
            status: 'done',
            result: { ok: true },
            input: {},
          } as ToolUse,
          {
            id: 'tool-3',
            groupKey: 'api_calls',
            name: 'query',
            status: 'done',
            result: { ok: true },
            input: {},
          } as ToolUse,
        ],
      };

      // Act
      const result = deriveLegacyToolGroups(message);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        groupKey: 'api_calls',
        count: 3,
        runningCount: 1,
        doneCount: 2,
        errorCount: 0,
        cancelledCount: 0,
        toolIds: ['tool-1', 'tool-2', 'tool-3'],
      });
    });

    it('should set group status to "running" when any tool in group is running', () => {
      // Arrange
      const message = {
        toolUses: [
          {
            id: 'tool-1',
            groupKey: 'process',
            name: 'step1',
            status: 'done',
            result: {},
            input: {},
          } as ToolUse,
          {
            id: 'tool-2',
            groupKey: 'process',
            name: 'step2',
            status: 'running',
            input: {},
          } as ToolUse,
        ],
      };

      // Act
      const result = deriveLegacyToolGroups(message);

      // Assert
      expect(result[0].status).toBe('running');
    });

    it('should prioritize error status over done when no running tools', () => {
      // Arrange
      const message = {
        toolUses: [
          {
            id: 'tool-1',
            groupKey: 'batch',
            name: 'task1',
            status: 'done',
            result: {},
            input: {},
          } as ToolUse,
          {
            id: 'tool-2',
            groupKey: 'batch',
            name: 'task2',
            status: 'error',
            result: new Error('failed'),
            input: {},
          } as ToolUse,
        ],
      };

      // Act
      const result = deriveLegacyToolGroups(message);

      // Assert
      expect(result[0].status).toBe('error');
      expect(result[0].errorCount).toBe(1);
    });

    it('should prioritize cancelled status when no running or error tools', () => {
      // Arrange
      const message = {
        toolUses: [
          {
            id: 'tool-1',
            groupKey: 'workflow',
            name: 'task1',
            status: 'done',
            result: {},
            input: {},
          } as ToolUse,
          {
            id: 'tool-2',
            groupKey: 'workflow',
            name: 'task2',
            status: 'cancelled',
            input: {},
          } as ToolUse,
        ],
      };

      // Act
      const result = deriveLegacyToolGroups(message);

      // Assert
      expect(result[0].status).toBe('cancelled');
      expect(result[0].cancelledCount).toBe(1);
    });

    it('should keep status as "done" when all tools are done', () => {
      // Arrange
      const message = {
        toolUses: [
          {
            id: 'tool-1',
            groupKey: 'jobs',
            name: 'job1',
            status: 'done',
            result: {},
            input: {},
          } as ToolUse,
          {
            id: 'tool-2',
            groupKey: 'jobs',
            name: 'job2',
            status: 'done',
            result: {},
            input: {},
          } as ToolUse,
        ],
      };

      // Act
      const result = deriveLegacyToolGroups(message);

      // Assert
      expect(result[0].status).toBe('done');
    });

    it('should handle status priority: running > error > cancelled > done', () => {
      // Arrange
      const message = {
        toolUses: [
          {
            id: 'tool-1',
            groupKey: 'priority_test',
            name: 'done',
            status: 'done',
            result: {},
            input: {},
          } as ToolUse,
          {
            id: 'tool-2',
            groupKey: 'priority_test',
            name: 'cancelled',
            status: 'cancelled',
            input: {},
          } as ToolUse,
          {
            id: 'tool-3',
            groupKey: 'priority_test',
            name: 'error',
            status: 'error',
            result: new Error('failed'),
            input: {},
          } as ToolUse,
          {
            id: 'tool-4',
            groupKey: 'priority_test',
            name: 'running',
            status: 'running',
            input: {},
          } as ToolUse,
        ],
      };

      // Act
      const result = deriveLegacyToolGroups(message);

      // Assert
      expect(result[0].status).toBe('running');
      expect(result[0].runningCount).toBe(1);
      expect(result[0].errorCount).toBe(1);
      expect(result[0].cancelledCount).toBe(1);
      expect(result[0].doneCount).toBe(1);
    });

    it('should handle multiple separate groups', () => {
      // Arrange
      const message = {
        toolUses: [
          {
            id: 'tool-1',
            groupKey: 'group_a',
            name: 'tool_a1',
            status: 'done',
            result: {},
            input: {},
          } as ToolUse,
          {
            id: 'tool-2',
            groupKey: 'group_b',
            name: 'tool_b1',
            status: 'running',
            input: {},
          } as ToolUse,
          {
            id: 'tool-3',
            groupKey: 'group_a',
            name: 'tool_a2',
            status: 'running',
            input: {},
          } as ToolUse,
        ],
      };

      // Act
      const result = deriveLegacyToolGroups(message);

      // Assert
      expect(result).toHaveLength(2);
      const groupA = result.find((g) => g.groupKey === 'group_a');
      const groupB = result.find((g) => g.groupKey === 'group_b');
      expect(groupA?.count).toBe(2);
      expect(groupA?.status).toBe('running');
      expect(groupB?.count).toBe(1);
      expect(groupB?.status).toBe('running');
    });

    it('should include all tool IDs in toolIds array in order', () => {
      // Arrange
      const message = {
        toolUses: [
          {
            id: 'first-tool',
            groupKey: 'batch',
            name: 'tool1',
            input: {},
          } as ToolUse,
          {
            id: 'second-tool',
            groupKey: 'batch',
            name: 'tool2',
            input: {},
          } as ToolUse,
          {
            id: 'third-tool',
            groupKey: 'batch',
            name: 'tool3',
            input: {},
          } as ToolUse,
        ],
      };

      // Act
      const result = deriveLegacyToolGroups(message);

      // Assert
      expect(result[0].toolIds).toEqual(['first-tool', 'second-tool', 'third-tool']);
    });
  });
});
