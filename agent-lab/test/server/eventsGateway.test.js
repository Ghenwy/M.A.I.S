// @vitest-environment node
import { EventEmitter } from 'events';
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

  it('should print the cost when a run ends with a successful result', () => {
    const gateway = createEventsGateway(() => {});
    const line = JSON.stringify({ type: 'result', subtype: 'success', is_error: false, result: 'done', total_cost_usd: 0.0421 });

    expect(gateway.parseClaudeStreamLine(line)).toBe('\r\n[CLAUDE DONE] ($0.0421)\r\n');
  });

  it('should print an error, not DONE, when the result carries is_error with subtype success', () => {
    const gateway = createEventsGateway(() => {});
    const line = JSON.stringify({ type: 'result', subtype: 'success', is_error: true, terminal_reason: 'api_error', result: 'Authentication error', total_cost_usd: 0 });

    const text = gateway.parseClaudeStreamLine(line);

    expect(text).toBe('\r\n[CLAUDE ERROR] claude reported an error (api_error): Authentication error ($0.0000)\r\n');
  });

  it('should report a claude that cannot start instead of throwing', () => {
    const terminal = [];
    const gateway = createEventsGateway((text) => terminal.push(text));
    const child = new EventEmitter();
    child.stdout = new EventEmitter();
    child.stderr = new EventEmitter();
    gateway.streamToTerminalAndParseIter(child, false);

    const emitError = () => child.emit('error', new Error('spawn /nope/claude ENOENT'));

    expect(emitError).not.toThrow();
    expect(terminal.join('')).toContain('[CLAUDE ERROR] claude could not start: spawn /nope/claude ENOENT');
  });
});
