/**
 * Vite plugin -- PTY WebSocket bridge for xterm.js
 *
 * Spawns a real bash shell via node-pty per WebSocket connection.
 * Browser (xterm.js) <-- WebSocket /api/terminal/ws --> PTY (bash)
 *
 * Protocol (client -> server):
 *   { type: 'input', data: string }   -- keystrokes
 *   { type: 'resize', cols, rows }    -- terminal resize
 *
 * Protocol (server -> client):
 *   raw string data from PTY stdout
 *
 * AP-SEC-010: Input validation via Zod schemas on WebSocket messages.
 */
import type { Plugin } from 'vite';
import * as os from 'node:os';
import { WebSocketServer, type WebSocket } from 'ws';
import { z } from 'zod';
import { registerWsServer } from './server-registry';

// AP-SEC-010: Zod validation schemas for WebSocket messages
const inputMessageSchema = z.object({
  type: z.literal('input'),
  data: z.string().max(8192, 'input data too large'),
});

const resizeMessageSchema = z.object({
  type: z.literal('resize'),
  cols: z.number().int().min(1).max(1024),
  rows: z.number().int().min(1).max(512),
});

const wsMessageSchema = z.discriminatedUnion('type', [inputMessageSchema, resizeMessageSchema]);

export function vitePtyPlugin(): Plugin {
  return {
    name: 'mais-webos-pty',
    configureServer(server) {
      const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });

      // Register WebSocket server for graceful shutdown (WEBOS-FIND-016)
      registerWsServer(wss);

      server.httpServer?.on('upgrade', (req, socket, head) => {
        const url = new URL(req.url || '/', `http://${req.headers.host}`);
        if (url.pathname !== '/api/terminal/ws') return;

        const origin = req.headers.origin || '';
        const allowedHosts = ['localhost', '127.0.0.1', '[::1]', '0.0.0.0'];
        const isAllowed = !origin || (() => {
          try {
            const hostname = new URL(origin).hostname;
            return allowedHosts.includes(hostname);
          } catch { return false; }
        })();
        if (!isAllowed) {
          socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
          socket.destroy();
          return;
        }

        wss.handleUpgrade(req, socket, head, (ws) => {
          wss.emit('connection', ws, req);
        });
      });

      wss.on('connection', async (ws: WebSocket) => {
        let pty: ReturnType<typeof import('node-pty').spawn> | null = null;

        try {
          const nodePty = await import('node-pty');
          const { CLAUDECODE, ...cleanEnv } = process.env;
          void CLAUDECODE;

          pty = nodePty.spawn('bash', [], {
            name: 'xterm-256color',
            cols: 80,
            rows: 24,
            cwd: os.homedir(),
            env: {
              ...cleanEnv,
              TERM: 'xterm-256color',
              COLORTERM: 'truecolor',
            } as Record<string, string>,
          });

          pty.onData((data: string) => {
            if (ws.readyState === ws.OPEN) {
              ws.send(data);
            }
          });

          pty.onExit(() => {
            if (ws.readyState === ws.OPEN) {
              ws.close();
            }
          });

          ws.on('message', (raw: Buffer | string) => {
            if (!pty) return;
            const rawStr = raw.toString();

            // AP-SEC-010: Validate WebSocket messages with Zod
            try {
              const msg = JSON.parse(rawStr);
              const validated = wsMessageSchema.safeParse(msg);

              if (validated.success) {
                if (validated.data.type === 'input') {
                  pty.write(validated.data.data);
                } else if (validated.data.type === 'resize') {
                  pty.resize(validated.data.cols, validated.data.rows);
                }
              } else {
                // Invalid schema: send error but don't close connection
                ws.send(`\r\n[PTY] Invalid message format: ${validated.error.issues.map((e: { message: string }) => e.message).join(', ')}\r\n`);
              }
            } catch {
              // C-07 fix: Non-JSON messages are silently ignored.
              // Legacy raw-string protocol removed — writing unvalidated input to PTY is a security bypass.
            }
          });

          ws.on('close', () => {
            pty?.kill();
            pty = null;
          });
        } catch (err) {
          console.error('[PTY] Failed to spawn:', err);
          if (ws.readyState === ws.OPEN) {
            ws.send(`\r\nError: PTY spawn failed -- ${err}\r\n`);
            ws.close();
          }
        }
      });
    },
  };
}
