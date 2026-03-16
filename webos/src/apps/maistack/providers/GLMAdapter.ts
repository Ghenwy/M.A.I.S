// GLMAdapter: PORT-001 adapter for ZhipuAI GLM API (api.bigmodel.cn).
// Uses OpenAI-compatible SSE streaming format.
// API key injected from settings — never hardcoded.
// Default model: glm-4-flash.

import type {
  ProviderAdapter,
  SendOptions,
  StreamChunk,
  HealthStatus,
} from '../domain/providers/ProviderAdapter';

export interface GLMSettings {
  apiKey: string;
  model: string;
}

const GLM_BASE_URL = 'https://api.bigmodel.cn/api/paas/v4';
const DEFAULT_MODEL = 'glm-4-flash';

const CONNECT_TIMEOUT_MS = 5_000;
const READ_TIMEOUT_MS = 90_000;

// GLM uses OpenAI-compatible SSE format.
interface GLMStreamChunk {
  choices?: Array<{
    delta?: { content?: string; role?: string };
    finish_reason?: string | null;
  }>;
  error?: { message: string; code?: string };
}

export class GLMAdapter implements ProviderAdapter {
  readonly id = 'glm';
  readonly name = 'ZhipuAI GLM';

  private settings: GLMSettings;
  private abortControllers: Map<string, AbortController> = new Map();

  constructor(settings: GLMSettings) {
    this.settings = settings;
  }

  async *send(
    message: string,
    conversationId: string,
    opts?: SendOptions,
  ): AsyncIterable<StreamChunk> {
    const abortController = new AbortController();
    this.abortControllers.set(conversationId, abortController);

    const timeoutId = setTimeout(() => abortController.abort(), READ_TIMEOUT_MS);

    try {
      const endpoint = `${GLM_BASE_URL}/chat/completions`;

      const messages: Array<{ role: string; content: string }> = [];
      if (opts?.systemPrompt) {
        messages.push({ role: 'system', content: opts.systemPrompt });
      }
      for (const h of opts?.history ?? []) {
        messages.push({ role: h.role, content: h.content });
      }
      messages.push({ role: 'user', content: message });

      const body: Record<string, unknown> = {
        model: opts?.model ?? this.settings.model ?? DEFAULT_MODEL,
        messages,
        stream: true,
      };
      if (opts?.temperature !== undefined) {
        body['temperature'] = opts.temperature;
      }

      const connectTimeout = setTimeout(() => abortController.abort(), CONNECT_TIMEOUT_MS);

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.settings.apiKey}`,
        },
        body: JSON.stringify(body),
        signal: abortController.signal,
      });

      clearTimeout(connectTimeout);

      if (!res.ok) {
        const errText = await res.text().catch(() => res.statusText);
        yield { type: 'error', error: `HTTP ${res.status}: ${errText}` };
        yield { type: 'done' };
        return;
      }

      if (!res.body) {
        yield { type: 'error', error: 'No response body from GLM endpoint' };
        yield { type: 'done' };
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith(':')) continue;

          if (trimmed.startsWith('data: ')) {
            const data = trimmed.slice(6);
            if (data === '[DONE]') {
              yield { type: 'done' };
              return;
            }

            let event: GLMStreamChunk;
            try {
              event = JSON.parse(data) as GLMStreamChunk;
            } catch {
              continue;
            }

            if (event.error) {
              yield { type: 'error', error: event.error.message };
              yield { type: 'done' };
              return;
            }

            const delta = event.choices?.[0]?.delta;
            if (delta?.content !== undefined && delta.content !== '') {
              yield { type: 'text', text: delta.content };
            }

            if (event.choices?.[0]?.finish_reason === 'stop') {
              yield { type: 'done' };
              return;
            }
          }
        }
      }

      yield { type: 'done' };
    } catch (err: unknown) {
      if ((err as { name?: string }).name === 'AbortError') {
        yield { type: 'done' };
      } else {
        const msg = err instanceof Error ? err.message : String(err);
        yield { type: 'error', error: msg };
        yield { type: 'done' };
      }
    } finally {
      clearTimeout(timeoutId);
      this.abortControllers.delete(conversationId);
    }
  }

  async healthCheck(): Promise<HealthStatus> {
    const start = Date.now();
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), CONNECT_TIMEOUT_MS);

      // GLM models endpoint for health probe.
      const res = await fetch(`${GLM_BASE_URL}/models`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${this.settings.apiKey}` },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const latencyMs = Date.now() - start;

      if (!res.ok) {
        return { ok: false, latencyMs, error: `HTTP ${res.status}` };
      }

      return { ok: true, latencyMs };
    } catch (err: unknown) {
      const latencyMs = Date.now() - start;
      const msg = err instanceof Error ? err.message : String(err);
      return { ok: false, latencyMs, error: msg };
    }
  }

  cancel(conversationId: string): void {
    const controller = this.abortControllers.get(conversationId);
    if (controller) {
      controller.abort();
      this.abortControllers.delete(conversationId);
    }
  }
}
