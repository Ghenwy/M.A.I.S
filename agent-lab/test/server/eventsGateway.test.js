// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { createEventsGateway } from '../../server/capabilities/events-gateway/service.js';

describe('events gateway', () => {
  it('parses stream-json assistant text into terminal text', () => {
    const gateway = createEventsGateway(() => {});
    const line = JSON.stringify({
      type: 'assistant',
      message: {
        content: [{ type: 'text', text: 'hello world' }],
      },
    });

    expect(gateway.parseClaudeStreamLine(line)).toBe('hello world');
  });

  it('registers SSE clients and sends connected event', () => {
    const gateway = createEventsGateway(() => {});
    const writes = [];
    const req = { on: vi.fn() };
    const res = {
      writeHead: vi.fn(),
      write: vi.fn((chunk) => writes.push(chunk)),
    };

    gateway.handleEventsRoute(req, res);

    expect(res.writeHead).toHaveBeenCalledWith(200, expect.objectContaining({
      'Content-Type': 'text/event-stream',
    }));
    expect(writes[0]).toContain('"connected"');
    expect(req.on).toHaveBeenCalledWith('close', expect.any(Function));
  });
});
