import os from 'os';
import { WebSocketServer } from 'ws';
import { verifyWebSocketClient } from '../_shared/trust.js';
import { buildTerminalEnv } from './terminal-env.js';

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
      // HF-SEC-2b-01b: Origin exacto o, sin Origin, token local; si no, 403
      // antes de crear nada.
      verifyClient: verifyWebSocketClient,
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
          // HF-SEC-2b-01b: lista blanca mínima y lista negra; ni el token local
          // ni ANTHROPIC_API_KEY ni ningún otro secreto llegan a bash.
          env: buildTerminalEnv(cleanEnv),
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
