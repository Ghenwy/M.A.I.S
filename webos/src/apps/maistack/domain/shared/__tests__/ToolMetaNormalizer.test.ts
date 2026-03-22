// @vitest-environment jsdom
// Unit tests for ToolMetaNormalizer shared utilities.
// BDD format: describe + it('should...'). AAA pattern.
// Pure functions — no I/O, no mocks required.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  normalizeToolMeta,
  inferToolKind,
  deriveToolDisplayName,
  deriveToolSummary,
  normalizeGroupKey,
} from '../ToolMetaNormalizer';
import { initSkillRegistry } from '../SkillRegistry';

// ─── normalizeToolMeta ──────────────────────────────────────────────────────

describe('normalizeToolMeta()', () => {
  it('should return a complete ToolMeta with all required fields', () => {
    // Arrange
    const rawName = 'Bash';
    const input = { command: 'ls -la' };
    const toolId = 'tool-id-abc';
    const observedAt = 1000000;
    // Act
    const meta = normalizeToolMeta(rawName, input, toolId, observedAt);
    // Assert
    expect(meta).toMatchObject({
      rawName: 'Bash',
      kind: 'tool',
      groupKey: 'bash',
      startedAt: 1000000,
    });
    expect(typeof meta.displayName).toBe('string');
  });

  it('should derive agent kind for Tool named Agent', () => {
    // Arrange
    const meta = normalizeToolMeta('Agent', { subagent_type: 'mais_back_one' }, 'id-1', 0);
    // Assert
    expect(meta.kind).toBe('agent');
    expect(meta.displayName).toBe('mais_back_one');
  });

  it('should derive summary from input description field', () => {
    // Arrange
    const input = { description: 'Fixes the auth bug in login module' };
    const meta = normalizeToolMeta('Task', input, 'id-2', 0);
    // Assert
    expect(meta.summary).toBe('Fixes the auth bug in login module');
  });

  it('should truncate summary to 90 chars with ellipsis when description is long', () => {
    // Arrange
    const longDesc = 'A'.repeat(100);
    const meta = normalizeToolMeta('Bash', { description: longDesc }, 'id-3', 0);
    // Assert
    expect(meta.summary).toHaveLength(90);
    expect(meta.summary!.endsWith('...')).toBe(true);
  });
});

// ─── inferToolKind ──────────────────────────────────────────────────────────

describe('inferToolKind()', () => {
  it('should return "agent" for tool named Agent', () => {
    expect(inferToolKind('Agent', {})).toBe('agent');
  });

  it('should return "agent" for tool named Task', () => {
    expect(inferToolKind('Task', {})).toBe('agent');
  });

  it('should return "agent" for tool names starting with Task', () => {
    expect(inferToolKind('TaskExecutor', {})).toBe('agent');
  });

  it('should return "agent" when input has subagent_type field', () => {
    expect(inferToolKind('CustomTool', { subagent_type: 'mais_qa_one' })).toBe('agent');
  });

  it('should return "agent" when input has subject field', () => {
    expect(inferToolKind('CustomTool', { subject: 'Analyze test coverage' })).toBe('agent');
  });

  it('should return "tool" for standard tool names like Bash', () => {
    expect(inferToolKind('Bash', { command: 'ls' })).toBe('tool');
  });

  it('should return "tool" for Read tool with no agent indicators', () => {
    expect(inferToolKind('Read', { file_path: '/tmp/x' })).toBe('tool');
  });

  it('should return "tool" when input is null or not an object', () => {
    expect(inferToolKind('SomeTool', null)).toBe('tool');
    expect(inferToolKind('SomeTool', 'string input')).toBe('tool');
  });
});

// ─── inferToolKind — skill detection ────────────────────────────────────────

describe('inferToolKind() — skill detection', () => {
  beforeEach(() => {
    initSkillRegistry(['mais-git-sync', 'mais-context', 'mais-learn']);
  });

  afterEach(() => {
    initSkillRegistry([]); // reset to avoid contaminating other suites
  });

  it('should return "skill" for mais-git-sync when registry is populated', () => {
    expect(inferToolKind('mais-git-sync', {})).toBe('skill');
  });

  it('should return "skill" for mais-context when registry is populated', () => {
    expect(inferToolKind('mais-context', {})).toBe('skill');
  });

  it('should return "tool" for Bash (not in skill registry)', () => {
    expect(inferToolKind('Bash', { command: 'ls' })).toBe('tool');
  });

  it('should return "agent" for Agent even with skill registry populated', () => {
    expect(inferToolKind('Agent', { subagent_type: 'mais_back_one' })).toBe('agent');
  });

  it('should return "tool" for mais-git-sync when registry is empty (graceful degradation)', () => {
    // Arrange: override to empty registry
    initSkillRegistry([]);
    // Act + Assert
    expect(inferToolKind('mais-git-sync', {})).toBe('tool');
  });
});

// ─── deriveToolDisplayName ──────────────────────────────────────────────────

describe('deriveToolDisplayName()', () => {
  it('should return subagent_type when present in input', () => {
    // Arrange
    const displayName = deriveToolDisplayName('agent', 'Task', { subagent_type: 'mais_cto' }, 'id-1');
    // Assert
    expect(displayName).toBe('mais_cto');
  });

  it('should return name field from input when subagent_type absent', () => {
    // Arrange
    const displayName = deriveToolDisplayName('agent', 'Agent', { name: 'ReportAgent' }, 'id-2');
    // Assert
    expect(displayName).toBe('ReportAgent');
  });

  it('should return subject field when neither subagent_type nor name present', () => {
    // Arrange
    const displayName = deriveToolDisplayName('agent', 'Agent', { subject: 'Code review task' }, 'id-3');
    // Assert
    expect(displayName).toBe('Code review task');
  });

  it('should fall back to agent:<toolId prefix> for agent kind with no named input', () => {
    // Arrange
    const displayName = deriveToolDisplayName('agent', 'Agent', {}, 'abcdef1234');
    // Assert
    expect(displayName).toBe('agent:abcdef12');
  });

  it('should return rawName for non-agent tools', () => {
    // Arrange
    const displayName = deriveToolDisplayName('tool', 'Bash', {}, 'id-4');
    // Assert
    expect(displayName).toBe('Bash');
  });

  it('should ignore whitespace-only preferred name values', () => {
    // Arrange — subagent_type is whitespace only
    const displayName = deriveToolDisplayName('agent', 'Agent', { subagent_type: '   ' }, 'abcdef1234');
    // Assert — falls back to agent:<id prefix>
    expect(displayName).toBe('agent:abcdef12');
  });
});

// ─── deriveToolSummary ──────────────────────────────────────────────────────

describe('deriveToolSummary()', () => {
  it('should return undefined for null input', () => {
    expect(deriveToolSummary(null)).toBeUndefined();
  });

  it('should return undefined for non-object input', () => {
    expect(deriveToolSummary('string')).toBeUndefined();
  });

  it('should return undefined when no description/prompt/subject fields', () => {
    expect(deriveToolSummary({ command: 'ls' })).toBeUndefined();
  });

  it('should return description field when present and non-empty', () => {
    expect(deriveToolSummary({ description: 'Fix bug in auth' })).toBe('Fix bug in auth');
  });

  it('should fall back to prompt field when description absent', () => {
    expect(deriveToolSummary({ prompt: 'Explain this code' })).toBe('Explain this code');
  });

  it('should fall back to subject field when description and prompt absent', () => {
    expect(deriveToolSummary({ subject: 'Analyze performance' })).toBe('Analyze performance');
  });

  it('should return undefined when description field is empty string', () => {
    expect(deriveToolSummary({ description: '   ' })).toBeUndefined();
  });
});

// ─── normalizeGroupKey ──────────────────────────────────────────────────────

describe('normalizeGroupKey()', () => {
  it('should lowercase the raw name', () => {
    expect(normalizeGroupKey('Bash')).toBe('bash');
  });

  it('should replace spaces with hyphens', () => {
    expect(normalizeGroupKey('Read File')).toBe('read-file');
  });

  it('should trim leading and trailing whitespace', () => {
    expect(normalizeGroupKey('  Grep  ')).toBe('grep');
  });

  it('should collapse multiple spaces into single hyphen', () => {
    expect(normalizeGroupKey('multi  space  name')).toBe('multi-space-name');
  });

  it('should handle empty string input', () => {
    expect(normalizeGroupKey('')).toBe('');
  });
});
