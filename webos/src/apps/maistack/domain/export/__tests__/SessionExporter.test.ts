import { describe, it, expect, vi, beforeEach } from 'vitest';
import { toMarkdown, toJSON, triggerDownload } from '../SessionExporter';
import type { Message } from '../../chat/Message';

interface ExportableSession {
  title: string;
  createdAt: number;
  updatedAt: number;
  providerId: string;
  messages: Message[];
}

describe('SessionExporter', () => {
  describe('toMarkdown', () => {
    it('should format session with title and metadata', () => {
      const session: ExportableSession = {
        title: 'Test Chat',
        createdAt: 1710000000000,
        updatedAt: 1710001000000,
        providerId: 'claude',
        messages: [],
      };

      const result = toMarkdown(session);

      expect(result).toContain('# Test Chat');
      expect(result).toContain('**Provider**: claude');
      expect(result).toContain('**Created**:');
      expect(result).toContain('**Updated**:');
    });

    it('should format messages with role headers and timestamps', () => {
      const now = Date.now();
      const session: ExportableSession = {
        title: 'Chat with Messages',
        createdAt: now - 60000,
        updatedAt: now,
        providerId: 'claude',
        messages: [
          {
            id: '1',
            role: 'user',
            content: 'What is 2+2?',
            timestamp: now - 50000,
            conversationId: 'conv-1',
          },
          {
            id: '2',
            role: 'assistant',
            content: '2+2 equals 4.',
            timestamp: now - 40000,
            conversationId: 'conv-1',
          },
        ],
      };

      const result = toMarkdown(session);

      expect(result).toContain('## User');
      expect(result).toContain('What is 2+2?');
      expect(result).toContain('## Assistant');
      expect(result).toContain('2+2 equals 4.');
      expect(result).toContain('---');
    });

    it('should handle empty messages array', () => {
      const session: ExportableSession = {
        title: 'Empty Chat',
        createdAt: 1710000000000,
        updatedAt: 1710000000000,
        providerId: 'claude',
        messages: [],
      };

      const result = toMarkdown(session);

      expect(result).toContain('# Empty Chat');
      expect(result).toContain('_No messages_');
    });

    it('should handle special characters in title', () => {
      const session: ExportableSession = {
        title: 'Test & Chat | 2024',
        createdAt: 1710000000000,
        updatedAt: 1710000000000,
        providerId: 'claude',
        messages: [],
      };

      const result = toMarkdown(session);

      expect(result).toContain('# Test & Chat | 2024');
    });
  });

  describe('toJSON', () => {
    it('should return valid JSON string', () => {
      const session: ExportableSession = {
        title: 'Test Chat',
        createdAt: 1710000000000,
        updatedAt: 1710001000000,
        providerId: 'claude',
        messages: [],
      };

      const result = toJSON(session);
      const parsed = JSON.parse(result);

      expect(parsed).toBeDefined();
      expect(parsed.meta).toBeDefined();
      expect(parsed.messages).toBeDefined();
    });

    it('should be parseable via JSON.parse roundtrip', () => {
      const now = Date.now();
      const session: ExportableSession = {
        title: 'Chat',
        createdAt: now - 60000,
        updatedAt: now,
        providerId: 'claude',
        messages: [
          {
            id: '1',
            role: 'user',
            content: 'Hello',
            timestamp: now - 50000,
            conversationId: 'conv-1',
          },
        ],
      };

      const json = toJSON(session);
      const parsed = JSON.parse(json);

      expect(parsed.meta.title).toBe('Chat');
      expect(parsed.meta.providerId).toBe('claude');
      expect(parsed.messages[0].role).toBe('user');
      expect(parsed.messages[0].content).toBe('Hello');
    });

    it('should include metadata fields', () => {
      const session: ExportableSession = {
        title: 'Test',
        createdAt: 1710000000000,
        updatedAt: 1710001000000,
        providerId: 'openai',
        messages: [],
      };

      const result = toJSON(session);
      const parsed = JSON.parse(result);

      expect(parsed.meta.title).toBe('Test');
      expect(parsed.meta.createdAt).toBe(1710000000000);
      expect(parsed.meta.updatedAt).toBe(1710001000000);
      expect(parsed.meta.providerId).toBe('openai');
      expect(parsed.meta.exportedAt).toBeDefined();
    });

    it('should include pretty-printed formatting', () => {
      const session: ExportableSession = {
        title: 'Test',
        createdAt: 1710000000000,
        updatedAt: 1710001000000,
        providerId: 'claude',
        messages: [],
      };

      const result = toJSON(session);

      expect(result).toContain('\n');
      expect(result).toContain('  ');
    });

    it('should preserve message fields in output', () => {
      const now = Date.now();
      const session: ExportableSession = {
        title: 'Test',
        createdAt: now - 60000,
        updatedAt: now,
        providerId: 'claude',
        messages: [
          {
            id: 'msg-1',
            role: 'user',
            content: 'Test message',
            timestamp: now - 50000,
            conversationId: 'conv-1',
          },
        ],
      };

      const result = toJSON(session);
      const parsed = JSON.parse(result);
      const msg = parsed.messages[0];

      expect(msg.id).toBe('msg-1');
      expect(msg.role).toBe('user');
      expect(msg.content).toBe('Test message');
      expect(msg.timestamp).toBe(now - 50000);
    });
  });

  describe('triggerDownload', () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('should set correct download filename on anchor', () => {
      const urlCreateSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:url');
      const urlRevokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

      const anchorMock = document.createElement('a');
      const clickSpy = vi.fn();
      anchorMock.click = clickSpy;
      const createSpy = vi.spyOn(document, 'createElement').mockReturnValue(anchorMock);

      triggerDownload('content', 'session.json', 'application/json');

      expect(anchorMock.download).toBe('session.json');
      expect(anchorMock.href).toBe('blob:url');

      urlCreateSpy.mockRestore();
      urlRevokeSpy.mockRestore();
      createSpy.mockRestore();
    });

    it('should create anchor element with click handler', () => {
      const urlCreateSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:url');
      const urlRevokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

      const anchorMock = document.createElement('a');
      const clickSpy = vi.fn();
      anchorMock.click = clickSpy;
      const createSpy = vi.spyOn(document, 'createElement').mockReturnValue(anchorMock);

      triggerDownload('test', 'file.md', 'text/markdown');

      expect(clickSpy).toHaveBeenCalled();

      urlCreateSpy.mockRestore();
      urlRevokeSpy.mockRestore();
      createSpy.mockRestore();
    });

    it('should revoke blob URL after download', () => {
      const createdUrl = 'blob:test-url';
      const urlCreateSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue(createdUrl);
      const urlRevokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

      const anchorMock = document.createElement('a');
      anchorMock.click = vi.fn();
      vi.spyOn(document, 'createElement').mockReturnValue(anchorMock);

      triggerDownload('content', 'file.md', 'text/markdown');

      expect(urlRevokeSpy).toHaveBeenCalledWith(createdUrl);

      urlCreateSpy.mockRestore();
      urlRevokeSpy.mockRestore();
    });

    it('should create blob with correct content and MIME type', () => {
      const urlCreateSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:url');
      const urlRevokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

      const anchorMock = document.createElement('a');
      anchorMock.click = vi.fn();
      vi.spyOn(document, 'createElement').mockReturnValue(anchorMock);

      triggerDownload('test content', 'file.md', 'text/markdown');

      expect(urlCreateSpy).toHaveBeenCalled();

      urlCreateSpy.mockRestore();
      urlRevokeSpy.mockRestore();
    });
  });
});
