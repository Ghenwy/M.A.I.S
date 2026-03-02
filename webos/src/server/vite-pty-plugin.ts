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
 */
import type { Plugin } from 'vite';
import * as os from 'node:os';
import { WebSocketServer, type WebSocket } from 'ws';

export function vitePtyPlugin(): Plugin {
  return {
    name: 'mais-webos-pty',
    configureServer(server) {
      const wss = new WebSocketServer({ noServer: true });

      server.httpServer?.on('upgrade', (req, socket, head) => {
        const url = new URL(req.url || '/', `http://${req.headers.host}`);
        if (url.pathname !== '/api/terminal/ws') return;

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
            try {
              const msg = JSON.parse(raw.toString());
              if (msg.type === 'input' && typeof msg.data === 'string') {
                pty.write(msg.data);
              } else if (msg.type === 'resize' && msg.cols && msg.rows) {
                pty.resize(
                  Math.max(1, Math.floor(msg.cols)),
                  Math.max(1, Math.floor(msg.rows)),
                );
              }
            } catch {
              // Non-JSON: treat as raw input
              pty.write(raw.toString());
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
