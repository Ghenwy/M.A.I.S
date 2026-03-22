import { describe, it, expect } from 'vitest';
import { forkConversation } from '../MessageEditor';
import type { Message } from '../Message';

describe('MessageEditor', () => {
  describe('forkConversation', () => {
    const createMessage = (id: string, role: 'user' | 'assistant', content: string): Message => ({
      id,
      role,
      content,
      timestamp: Date.now(),
      conversationId: 'conv-1',
    });

    it('should truncate messages after editIndex', () => {
      const messages: Message[] = [
        createMessage('msg-1', 'user', 'First message'),
        createMessage('msg-2', 'assistant', 'Response 1'),
        createMessage('msg-3', 'user', 'Second message'),
        createMessage('msg-4', 'assistant', 'Response 2'),
      ];

      const result = forkConversation(messages, 2, 'Edited message');
      expect(result).toHaveLength(3);
      expect(result[2].content).toBe('Edited message');
    });

    it('should replace content at editIndex with new text', () => {
      const messages: Message[] = [
        createMessage('msg-1', 'user', 'Original text'),
        createMessage('msg-2', 'assistant', 'Response'),
      ];

      const result = forkConversation(messages, 0, 'New text');
      expect(result[0].content).toBe('New text');
    });

    it('should preserve messages before editIndex', () => {
      const messages: Message[] = [
        createMessage('msg-1', 'user', 'Message 1'),
        createMessage('msg-2', 'assistant', 'Message 2'),
        createMessage('msg-3', 'user', 'Message 3'),
      ];

      const result = forkConversation(messages, 2, 'Edited');
      expect(result[0].id).toBe('msg-1');
      expect(result[0].content).toBe('Message 1');
      expect(result[1].id).toBe('msg-2');
      expect(result[1].content).toBe('Message 2');
    });

    it('should return a NEW array (immutable)', () => {
      const messages: Message[] = [
        createMessage('msg-1', 'user', 'Message 1'),
        createMessage('msg-2', 'assistant', 'Message 2'),
      ];

      const result = forkConversation(messages, 0, 'Edited');
      expect(result).not.toBe(messages);
      expect(messages[0].content).toBe('Message 1'); // Original unchanged
    });

    it('should preserve original message id at editIndex', () => {
      const messages: Message[] = [
        createMessage('msg-1', 'user', 'Original'),
        createMessage('msg-2', 'assistant', 'Response'),
      ];

      const result = forkConversation(messages, 0, 'Edited');
      expect(result[0].id).toBe('msg-1');
    });

    it('should update timestamp at editIndex', () => {
      const messages: Message[] = [
        createMessage('msg-1', 'user', 'Original'),
      ];

      const beforeTime = Date.now();
      const result = forkConversation(messages, 0, 'Edited');
      const afterTime = Date.now();

      expect(result[0].timestamp).toBeGreaterThanOrEqual(beforeTime);
      expect(result[0].timestamp).toBeLessThanOrEqual(afterTime + 100);
    });

    it('should return empty array when editIndex equals array length', () => {
      const messages: Message[] = [
        createMessage('msg-1', 'user', 'Message 1'),
        createMessage('msg-2', 'assistant', 'Message 2'),
      ];

      const result = forkConversation(messages, 2, 'New');
      expect(result).toEqual([]);
    });

    it('should return empty array when editIndex is negative', () => {
      const messages: Message[] = [
        createMessage('msg-1', 'user', 'Message 1'),
      ];

      const result = forkConversation(messages, -1, 'New');
      expect(result).toEqual([]);
    });

    it('should handle editing the first message in a long conversation', () => {
      const messages: Message[] = [
        createMessage('msg-1', 'user', 'First'),
        createMessage('msg-2', 'assistant', 'Response 1'),
        createMessage('msg-3', 'user', 'Second'),
        createMessage('msg-4', 'assistant', 'Response 2'),
        createMessage('msg-5', 'user', 'Third'),
      ];

      const result = forkConversation(messages, 0, 'Edited first');
      expect(result).toHaveLength(1);
      expect(result[0].content).toBe('Edited first');
      expect(result[0].id).toBe('msg-1');
    });

    it('should handle editing a middle message', () => {
      const messages: Message[] = [
        createMessage('msg-1', 'user', 'Message 1'),
        createMessage('msg-2', 'assistant', 'Response 1'),
        createMessage('msg-3', 'user', 'Message 3'),
        createMessage('msg-4', 'assistant', 'Response 2'),
      ];

      const result = forkConversation(messages, 2, 'Edited middle');
      expect(result).toHaveLength(3);
      expect(result[2].id).toBe('msg-3');
      expect(result[2].content).toBe('Edited middle');
    });
  });
});
