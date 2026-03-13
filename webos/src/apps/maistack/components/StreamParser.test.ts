// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { parseStreamChunk } from './StreamParser';

describe('StreamParser — parseStreamChunk()', () => {
  // -------------------------
  // text_delta chunks
  // -------------------------
  describe('when given a text_delta chunk', () => {
    it('should return a TextChunk with type "text" and the delta text', () => {
      // Arrange
      const line = JSON.stringify({
        type: 'content_block_delta',
        delta: { type: 'text_delta', text: 'Hello, world!' },
      });

      // Act
      const result = parseStreamChunk(line);

      // Assert
      expect(result).not.toBeNull();
      expect(result?.type).toBe('text');
      if (result?.type === 'text') {
        expect(result.text).toBe('Hello, world!');
      }
    });

    it('should return a TextChunk with empty string when text field is missing', () => {
      // Arrange
      const line = JSON.stringify({
        type: 'content_block_delta',
        delta: { type: 'text_delta' },
      });

      // Act
      const result = parseStreamChunk(line);

      // Assert
      expect(result).not.toBeNull();
      expect(result?.type).toBe('text');
      if (result?.type === 'text') {
        expect(result.text).toBe('');
      }
    });

    it('should return a ToolInputChunk when delta type is input_json_delta', () => {
      // Arrange
      const line = JSON.stringify({
        type: 'content_block_delta',
        delta: { type: 'input_json_delta', partial_json: '{"key": "val' },
      });

      // Act
      const result = parseStreamChunk(line);

      // Assert
      expect(result).not.toBeNull();
      expect(result?.type).toBe('tool_input');
      if (result?.type === 'tool_input') {
        expect(result.partialJson).toBe('{"key": "val');
      }
    });

    it('should return null when content_block_delta has an unknown delta type', () => {
      // Arrange
      const line = JSON.stringify({
        type: 'content_block_delta',
        delta: { type: 'unknown_type', data: 'x' },
      });

      // Act
      const result = parseStreamChunk(line);

      // Assert
      expect(result).toBeNull();
    });
  });

  // -------------------------
  // tool_use start/stop chunks
  // -------------------------
  describe('when given tool_use lifecycle chunks', () => {
    it('should return a ToolStartChunk when content_block_start has a tool_use block', () => {
      // Arrange
      const line = JSON.stringify({
        type: 'content_block_start',
        content_block: { type: 'tool_use', id: 'tool_abc123', name: 'bash' },
      });

      // Act
      const result = parseStreamChunk(line);

      // Assert
      expect(result).not.toBeNull();
      expect(result?.type).toBe('tool_start');
      if (result?.type === 'tool_start') {
        expect(result.toolId).toBe('tool_abc123');
        expect(result.toolName).toBe('bash');
      }
    });

    it('should return null when content_block_start has a non-tool_use block', () => {
      // Arrange
      const line = JSON.stringify({
        type: 'content_block_start',
        content_block: { type: 'text' },
      });

      // Act
      const result = parseStreamChunk(line);

      // Assert
      expect(result).toBeNull();
    });

    it('should return a ToolDoneChunk when type is content_block_stop', () => {
      // Arrange
      const line = JSON.stringify({ type: 'content_block_stop' });

      // Act
      const result = parseStreamChunk(line);

      // Assert
      expect(result).not.toBeNull();
      expect(result?.type).toBe('tool_done');
    });
  });

  // -------------------------
  // message_stop / done
  // -------------------------
  describe('when given stream completion chunks', () => {
    it('should return a DoneChunk when type is message_stop', () => {
      // Arrange
      const line = JSON.stringify({ type: 'message_stop' });

      // Act
      const result = parseStreamChunk(line);

      // Assert
      expect(result).not.toBeNull();
      expect(result?.type).toBe('done');
    });

    it('should return a DoneChunk when type is "done"', () => {
      // Arrange
      const line = JSON.stringify({ type: 'done' });

      // Act
      const result = parseStreamChunk(line);

      // Assert
      expect(result).not.toBeNull();
      expect(result?.type).toBe('done');
    });
  });

  // -------------------------
  // error chunks
  // -------------------------
  describe('when given error chunks', () => {
    it('should return an ErrorChunk with the error message', () => {
      // Arrange
      const line = JSON.stringify({
        type: 'error',
        error: { type: 'overloaded_error', message: 'API overloaded' },
      });

      // Act
      const result = parseStreamChunk(line);

      // Assert
      expect(result).not.toBeNull();
      expect(result?.type).toBe('error');
      if (result?.type === 'error') {
        expect(result.message).toBe('API overloaded');
      }
    });

    it('should return a generic error message when error.message is absent', () => {
      // Arrange
      const line = JSON.stringify({ type: 'error', error: {} });

      // Act
      const result = parseStreamChunk(line);

      // Assert
      expect(result).not.toBeNull();
      expect(result?.type).toBe('error');
      if (result?.type === 'error') {
        expect(result.message).toBe('Unknown stream error');
      }
    });

    it('should return a generic error message when error field is entirely missing', () => {
      // Arrange
      const line = JSON.stringify({ type: 'error' });

      // Act
      const result = parseStreamChunk(line);

      // Assert
      expect(result).not.toBeNull();
      expect(result?.type).toBe('error');
      if (result?.type === 'error') {
        expect(result.message).toBe('Unknown stream error');
      }
    });
  });

  // -------------------------
  // malformed / empty input
  // -------------------------
  describe('when given malformed or empty input', () => {
    it('should return null for malformed JSON', () => {
      // Arrange
      const line = '{ type: "content_block_delta", delta: not json }';

      // Act
      const result = parseStreamChunk(line);

      // Assert
      expect(result).toBeNull();
    });

    it('should return null for an empty string', () => {
      // Arrange
      const line = '';

      // Act
      const result = parseStreamChunk(line);

      // Assert
      expect(result).toBeNull();
    });

    it('should return null for a whitespace-only string', () => {
      // Arrange
      const line = '   ';

      // Act
      const result = parseStreamChunk(line);

      // Assert
      expect(result).toBeNull();
    });

    it('should return null for a JSON object with an unknown top-level type', () => {
      // Arrange
      const line = JSON.stringify({ type: 'message_start', message: { role: 'assistant' } });

      // Act
      const result = parseStreamChunk(line);

      // Assert
      expect(result).toBeNull();
    });

    it('should return null for a JSON array (not an object)', () => {
      // Arrange
      const line = JSON.stringify([{ type: 'message_stop' }]);

      // Act
      const result = parseStreamChunk(line);

      // Assert
      expect(result).toBeNull();
    });
  });
});
