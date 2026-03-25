import os from 'os';
import { WebSocketServer } from 'ws';
import { isTrustedLocalRequest } from '../_shared/context.js';

export function createTerminalGateway(cleanEnv) {
  const wsTerminalClients = new Set();

  function broadcastTerminal(data) {
    for (const wsClient of wsTerminalClients) {
      if (wsClient.readyState === wsClient.OPEN) {
        wsClient.send(data);
      }
    }
  }

  function attach(server) {
    const wss = new WebSocketServer({
      server,
      path: '/ws/terminal',
      verifyClient: (info, cb) => {
        const trusted = isTrustedLocalRequest(info.req);
        cb(trusted, trusted ? 200 : 403, trusted ? 'OK' : 'Trusted local requests only');
      },
    });
    wss.on('connection', async (ws) => {
      wsTerminalClients.add(ws);
      ws.send('\r\n[Agent Lab Terminal]\r\nType commands or view eval output here.\r\n\r\n');

      let pty = null;
      try {
        const nodePty = await import('node-pty');
        pty = nodePty.spawn('bash', ['--norc', '--noprofile'], {
          name: 'xterm-256color',
          cols: 80,
          rows: 24,
          cwd: os.homedir(),
          env: {
            ...cleanEnv,
            TERM: 'xterm-256color',
            COLORTERM: 'truecolor',
          },
        });

        pty.onData((data) => {
          if (ws.readyState === ws.OPEN) {
            ws.send(data);
          }
        });

        pty.onExit(() => {
          wsTerminalClients.delete(ws);
          if (ws.readyState === ws.OPEN) {
            ws.close();
          }
        });

        ws.on('message', (raw) => {
          if (!pty) return;
          try {
            const msg = JSON.parse(raw.toString());
            if (msg.type === 'input' && typeof msg.data === 'string') {
              pty.write(msg.data);
            } else if (msg.type === 'resize' && typeof msg.cols === 'number' && typeof msg.rows === 'number') {
              pty.resize(Math.max(1, msg.cols), Math.max(1, msg.rows));
            }
          } catch {
            pty.write(raw.toString());
          }
        });
      } catch (error) {
        ws.send(`\r\n[PTY unavailable: ${error}]\r\nRead-only mode active.\r\n`);
      }

      ws.on('close', () => {
        wsTerminalClients.delete(ws);
        pty?.kill();
        pty = null;
      });
    });

    return wss;
  }

  return {
    attach,
    broadcastTerminal,
  };
}
