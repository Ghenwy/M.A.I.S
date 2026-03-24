// SessionManager: manages JSONL session files via the WebOS server filesystem API.
// Each session is a JSONL file in sessions/ dir — append-only message log.

import type { Message } from '../chat/Message';
import { randomUUID } from '../../utils/uuid';
import { MetaWriteQueue } from './MetaWriteQueue';

export interface SessionMeta {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  providerId: string;
  model?: string;
  messageCount: number;
  claudeSessionId?: string;  // Claude CLI session ID for --resume
  permissionMode?: string;   // Active permission mode for this session (for fork detection)
  favorite?: boolean;        // true = pinned to top of session list
}

export interface Session extends SessionMeta {
  messages: Message[];
}

import { fetchWithCsrf } from '../../../../services/CsrfService';

// Base API path for filesystem operations — served by the WebOS Express server.
const FS_API_BASE = '/api/fs';

// Sessions are stored relative to the WebOS server root.
// The actual path is constructed server-side from the request.
const SESSIONS_SUBPATH = 'webos/src/apps/maistack/sessions';

export class SessionManager {
  private readonly metaQueue = new MetaWriteQueue();

  constructor(private readonly maisRoot: string) {}

  private sessionPath(sessionId: string): string {
    return `${this.maisRoot}/${SESSIONS_SUBPATH}/${sessionId}.jsonl`;
  }

  private metaPath(sessionId: string): string {
    return `${this.maisRoot}/${SESSIONS_SUBPATH}/${sessionId}.meta.json`;
  }

  async createSession(providerId: string, model?: string, permissionMode?: string): Promise<SessionMeta> {
    const id = randomUUID();
    const meta: SessionMeta = {
      id,
      title: `Session ${new Date().toLocaleString()}`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      providerId,
      model,
      messageCount: 0,
      permissionMode,
    };

    await this.writeMeta(meta);
    // Create empty JSONL file
    await this.writeRaw(this.sessionPath(id), '');
    return meta;
  }

  async saveMessage(sessionId: string, message: Message): Promise<void> {
    const line = JSON.stringify(message) + '\n';
    await this.appendRaw(this.sessionPath(sessionId), line);

    // Serialize meta updates to prevent race conditions
    await this.metaQueue.enqueue(sessionId, async () => {
      const meta = await this.loadMeta(sessionId);
      if (meta) {
        meta.updatedAt = Date.now();
        meta.messageCount += 1;
        // Use first user message as title if still generic
        if (message.role === 'user' && meta.messageCount === 1) {
          meta.title = message.content.slice(0, 60) + (message.content.length > 60 ? '...' : '');
        }
        await this.writeMeta(meta);
      }
    });
  }

  async loadSession(sessionId: string): Promise<Session | null> {
    const meta = await this.loadMeta(sessionId);
    if (!meta) return null;

    const raw = await this.readRaw(this.sessionPath(sessionId));
    if (raw === null) return null;

    const messages: Message[] = raw
      .split('\n')
      .filter((line) => line.trim().length > 0)
      .flatMap((line) => {
        try {
          return [JSON.parse(line) as Message];
        } catch {
          // Skip malformed JSONL lines
          return [];
        }
      });

    return { ...meta, messages };
  }

  /**
   * Load the last `limit` messages of a session (P2-4: lazy tail-load).
   * Returns null if session not found. Returns isTruncated=true if the file has more lines.
   */
  async loadSessionTail(
    sessionId: string,
    limit = 100
  ): Promise<(Session & { isTruncated: boolean }) | null> {
    const meta = await this.loadMeta(sessionId);
    if (!meta) return null;

    // Use read-tail for efficiency on large sessions
    const tailRes = await fetch(
      `${FS_API_BASE}/read-tail?path=${encodeURIComponent(this.sessionPath(sessionId))}&lines=${limit}`
    );
    if (!tailRes.ok) return null;
    const tailJson = await tailRes.json() as { ok: boolean; data?: string[] };
    if (!tailJson.ok || !tailJson.data) return null;

    const messages: Message[] = tailJson.data.flatMap((line) => {
      try {
        return [JSON.parse(line) as Message];
      } catch {
        return [];
      }
    });

    const isTruncated = meta.messageCount > limit;
    return { ...meta, messages, isTruncated };
  }

  async listSessions(): Promise<SessionMeta[]> {
    try {
      // Request 1: list directory to find meta files
      const listRes = await fetch(`${FS_API_BASE}/list?path=${encodeURIComponent(`${this.maisRoot}/${SESSIONS_SUBPATH}`)}`);
      if (!listRes.ok) return [];
      interface FsEntry { name: string; path: string; type: string }
      const listJson = await listRes.json() as { ok: boolean; data?: FsEntry[] };
      if (!listJson.ok || !listJson.data) return [];

      const metaFiles = (listJson.data ?? []).filter((e) => e.name.endsWith('.meta.json'));
      if (metaFiles.length === 0) return [];

      // Request 2: batch-read all meta files in one shot (P2-5: collapses N+1 → 2 requests)
      const metaPaths = metaFiles.map((e) => e.path);
      let batchData: Array<{ path: string; content: string | null }> = [];
      try {
        const batchRes = await fetchWithCsrf(`${FS_API_BASE}/batch-read`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ paths: metaPaths }),
        });
        if (batchRes.ok) {
          const batchJson = await batchRes.json() as { ok: boolean; data?: Array<{ path: string; content: string | null }> };
          if (batchJson.ok && batchJson.data) {
            batchData = batchJson.data;
          }
        }
      } catch {
        // Batch endpoint unavailable — fall back to sequential reads
      }

      // Fallback: sequential reads when batch endpoint failed or returned nothing
      if (batchData.length === 0 && metaFiles.length > 0) {
        batchData = await Promise.all(
          metaFiles.map(async (entry) => {
            const id = entry.name.replace('.meta.json', '');
            const content = await this.readRaw(this.metaPath(id));
            return { path: entry.path, content };
          })
        );
      }

      const sessions: SessionMeta[] = [];
      for (const entry of batchData) {
        if (!entry.content) continue;
        try {
          sessions.push(JSON.parse(entry.content) as SessionMeta);
        } catch {
          // Skip malformed meta files
        }
      }

      return sessions.sort((a, b) => {
        const aF = a.favorite ?? false;
        const bF = b.favorite ?? false;
        if (aF !== bF) return aF ? -1 : 1;  // favorites first
        return b.updatedAt - a.updatedAt;
      });
    } catch {
      return [];
    }
  }

  async deleteSession(sessionId: string): Promise<void> {
    await Promise.all([
      this.deleteRaw(this.sessionPath(sessionId)),
      this.deleteRaw(this.metaPath(sessionId)),
    ]);
  }

  async updateMeta(sessionId: string, patch: Partial<SessionMeta>): Promise<void> {
    await this.metaQueue.enqueue(sessionId, async () => {
      const meta = await this.loadMeta(sessionId);
      if (meta) {
        await this.writeMeta({ ...meta, ...patch, id: meta.id });
      }
    });
  }

  private async loadMeta(sessionId: string): Promise<SessionMeta | null> {
    const raw = await this.readRaw(this.metaPath(sessionId));
    if (raw === null) return null;
    try {
      return JSON.parse(raw) as SessionMeta;
    } catch {
      return null;
    }
  }

  private async writeMeta(meta: SessionMeta): Promise<void> {
    await this.writeRaw(this.metaPath(meta.id), JSON.stringify(meta, null, 2));
  }

  private async readRaw(path: string): Promise<string | null> {
    try {
      const res = await fetch(`${FS_API_BASE}/read?path=${encodeURIComponent(path)}`);
      if (!res.ok) return null;
      const json = await res.json() as { ok: boolean; data?: string };
      return json.ok && json.data !== undefined ? json.data : null;
    } catch {
      return null;
    }
  }

  private async writeRaw(path: string, content: string): Promise<void> {
    const res = await fetchWithCsrf(`${FS_API_BASE}/write`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path, content }),
    });
    if (!res.ok) {
      throw new Error(`[SessionManager] writeRaw failed: HTTP ${res.status} for ${path}`);
    }
  }

  private async appendRaw(path: string, content: string): Promise<void> {
    const res = await fetchWithCsrf(`${FS_API_BASE}/append`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path, content }),
    });
    if (!res.ok) {
      throw new Error(`[SessionManager] appendRaw failed: HTTP ${res.status} for ${path}`);
    }
  }

  private async deleteRaw(path: string): Promise<void> {
    await fetchWithCsrf(`${FS_API_BASE}/delete`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path }),
    });
  }
}
