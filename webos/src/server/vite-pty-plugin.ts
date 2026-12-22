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
 *
 * Flags de entorno (se leen en configureServer, al arrancar Vite):
 *   MAIS_DISABLE_PTY=1
 *     Desactiva el plugin por completo: no registra el WebSocket ni comprueba
 *     node-pty. Tiene prioridad sobre MAIS_ALLOW_PTY_FALLBACK.
 *   MAIS_ALLOW_PTY_FALLBACK=1
 *     Si node-pty no carga, el plugin NO falla al arrancar. Emite un aviso y
 *     deja el WebSocket listo para usar el fallback de bash al conectar.
 *     Sin este flag, si node-pty no carga, configureServer lanza y Vite no arranca.
 */
import type { Plugin, ViteDevServer } from 'vite';
import * as childProcess from 'node:child_process';
import * as os from 'node:os';
import { WebSocketServer, type WebSocket } from 'ws';
import { z } from 'zod';
import { registerWsServer } from './server-registry.ts';
import { authorizeWebSocketUpgrade, LOCAL_TOKEN_ENV, rejectUpgrade } from './capabilities/_shared/trust.ts';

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

type TerminalBridge = {
  write(data: string): void;
  resize(cols: number, rows: number): void;
  kill(): void;
  onData(listener: (data: string) => void): void;
  onExit(listener: () => void): void;
};

function createShellEnv(): NodeJS.ProcessEnv {
  const { CLAUDECODE: _removed, ...cleanEnv } = process.env;
  // W.1.0a: el token local de la API no pasa a la shell.
  delete cleanEnv[LOCAL_TOKEN_ENV];

  return {
    ...cleanEnv,
    TERM: 'xterm-256color',
    COLORTERM: 'truecolor',
  };
}

function createSpawnFallbackBridge(cwd: string, env: NodeJS.ProcessEnv): TerminalBridge {
  const child = childProcess.spawn('bash', [], {
    cwd,
    env,
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');

  return {
    write(data: string) {
      if (!child.killed) {
        child.stdin.write(data);
      }
    },
    resize() {
      // Plain child_process streams do not support PTY resize.
    },
    kill() {
      if (!child.killed) {
        child.kill();
      }
    },
    onData(listener: (data: string) => void) {
      child.stdout.on('data', (chunk: string) => listener(chunk));
      child.stderr.on('data', (chunk: string) => listener(chunk));
    },
    onExit(listener: () => void) {
      let settled = false;
      const once = () => {
        if (settled) return;
        settled = true;
        listener();
      };

      child.on('close', once);
      child.on('error', (error) => {
        console.error('[PTY] Fallback shell failed:', error);
        once();
      });
    },
  };
}

async function createTerminalBridge(cwd: string): Promise<TerminalBridge> {
  const env = createShellEnv();

  try {
    const nodePty = await import('node-pty');
    const pty = nodePty.spawn('bash', [], {
      name: 'xterm-256color',
      cols: 80,
      rows: 24,
      cwd,
      env: env as Record<string, string>,
    });

    return {
      write(data: string) {
        pty.write(data);
      },
      resize(cols: number, rows: number) {
        pty.resize(cols, rows);
      },
      kill() {
        pty.kill();
      },
      onData(listener: (data: string) => void) {
        pty.onData(listener);
      },
      onExit(listener: () => void) {
        pty.onExit(() => listener());
      },
    };
  } catch (error) {
    if (process.env.MAIS_ALLOW_PTY_FALLBACK === '1') {
      console.warn('[PTY] node-pty unavailable, using spawned bash fallback');
      void error;
      return createSpawnFallbackBridge(cwd, env);
    }
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(
      `[PTY] node-pty no está disponible; la terminal no arranca en modo degradado. ${reason}`,
    );
  }
}

async function assertNodePtyAvailable(): Promise<void> {
  try {
    const nodePty = await import('node-pty');
    if (typeof nodePty.spawn !== 'function') {
      throw new Error('el módulo node-pty no exporta spawn');
    }
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(
      `[PTY] comprobación de arranque fallida: node-pty no carga. ${reason}`,
    );
  }
}

/**
 * Attach the /api/terminal/ws WebSocket to an HTTP server, honouring the
 * MAIS_DISABLE_PTY and MAIS_ALLOW_PTY_FALLBACK flags. Returns the WebSocket
 * server, or null when the terminal is disabled. Under plain `vite dev` the
 * plugin calls it with Vite's server; webos/server/main.ts calls it through the
 * plugin's `api`, so the WebSocket shares module state with the plugin.
 */
export async function attachPtyWebSocket(
  httpServer: NonNullable<ViteDevServer['httpServer']>,
): Promise<WebSocketServer | null> {
  if (process.env.MAIS_DISABLE_PTY === '1') {
    console.warn('[PTY] plugin desactivado (MAIS_DISABLE_PTY=1)');
    return null;
  }

  if (process.env.MAIS_ALLOW_PTY_FALLBACK === '1') {
    try {
      await assertNodePtyAvailable();
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      console.warn(
        `[PTY] node-pty no carga; se continúa con el fallback de bash (MAIS_ALLOW_PTY_FALLBACK=1). ${reason}`,
      );
    }
  } else {
    await assertNodePtyAvailable();
  }

  const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });

  // Register WebSocket server for graceful shutdown (WEBOS-FIND-016)
  registerWsServer(wss);

  httpServer.on('upgrade', (req, socket, head) => {
    const pathname = new URL(req.url || '/', 'http://localhost').pathname;
    if (pathname !== '/api/terminal/ws') return;

    // W.1.0a (crítico): Origin EXACTO del propio servidor (esquema + host +
    // puerto) o, sin Origin, el token local. Sin Origin y sin credencial,
    // o con un Origin ajeno (incluido localhost en otro puerto): 403 y no
    // se crea ninguna shell. Los tickets de un solo uso siguen en W.1.2.
    if (!authorizeWebSocketUpgrade(req).ok) {
      rejectUpgrade(socket);
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  });

  wss.on('connection', async (ws: WebSocket) => {
    let terminalProcess: TerminalBridge | null = null;

    try {
      terminalProcess = await createTerminalBridge(os.homedir());

      terminalProcess.onData((data: string) => {
        if (ws.readyState === ws.OPEN) {
          ws.send(data);
        }
      });

      terminalProcess.onExit(() => {
        if (ws.readyState === ws.OPEN) {
          ws.close();
        }
      });

      ws.on('message', (raw: Buffer | string) => {
        if (!terminalProcess) return;
        const rawStr = raw.toString();

        // AP-SEC-010: Validate WebSocket messages with Zod
        try {
          const msg = JSON.parse(rawStr);
          const validated = wsMessageSchema.safeParse(msg);

          if (validated.success) {
            if (validated.data.type === 'input') {
              terminalProcess.write(validated.data.data);
            } else if (validated.data.type === 'resize') {
              terminalProcess.resize(validated.data.cols, validated.data.rows);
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
        terminalProcess?.kill();
        terminalProcess = null;
      });
    } catch (err) {
      console.error('[PTY] Failed to spawn:', err);
      if (ws.readyState === ws.OPEN) {
        ws.send(`\r\nError: PTY spawn failed -- ${err}\r\n`);
        ws.close();
      }
    }
  });

  return wss;
}

export function vitePtyPlugin(): Plugin {
  return {
    name: 'mais-webos-pty',
    api: { attachHttpServer: attachPtyWebSocket },
    async configureServer(server) {
      // Under the WebOS server (middlewareMode) there is no httpServer here:
      // webos/server/main.ts attaches the WebSocket itself.
      if (!server.httpServer) return;
      await attachPtyWebSocket(server.httpServer);
    },
  };
}
