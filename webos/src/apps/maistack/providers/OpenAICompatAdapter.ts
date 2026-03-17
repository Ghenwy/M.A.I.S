// OpenAICompatAdapter: PORT-001 adapter for any OpenAI-compatible API.
// Compatible with: local Ollama, LM Studio, OpenAI, Azure OpenAI, etc.
// Reads baseUrl + apiKey from injected settings — never hardcoded.
// Streaming via SSE (text/event-stream) using OpenAI chat completions format.

import type {
  ProviderAdapter,
  SendOptions,
  StreamChunk,
  HealthStatus,
} from '../domain/providers/ProviderAdapter';

export interface OpenAICompatSettings {
  baseUrl: string;
  apiKey: string;
  model: string;
}

// Timeouts (ms) — connect and read distinct via AbortController cascade.
const CONNECT_TIMEOUT_MS = 5_000;
const READ_TIMEOUT_MS = 90_000;

// OpenAI SSE delta shape (subset).
interface OpenAIStreamChunk {
  choices?: Array<{
    delta?: { content?: string; role?: string };
    finish_reason?: string | null;
  }>;
  error?: { message: string; type?: string };
}

export class OpenAICompatAdapter implements ProviderAdapter {
  readonly id = 'openai-compat';
  readonly name = 'OpenAI Compatible';

  private settings: OpenAICompatSettings;
  private abortControllers: Map<string, AbortController> = new Map();

  constructor(settings: OpenAICompatSettings) {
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
      const endpoint = this.settings.baseUrl.replace(/\/$/, '') + '/chat/completions';

      const messages: Array<{ role: string; content: string }> = [];
      if (opts?.systemPrompt) {
        messages.push({ role: 'system', content: opts.systemPrompt });
      }
      for (const h of opts?.history ?? []) {
        messages.push({ role: h.role, content: h.content });
      }
      messages.push({ role: 'user', content: message });

      const body: Record<string, unknown> = {
        model: opts?.model ?? this.settings.model,
        messages,
        stream: true,
      };
      if (opts?.temperature !== undefined) {
        body['temperature'] = opts.temperature;
      }

      // Connect timeout — race AbortController abort after 5s if no response headers.
      const connectTimeout = setTimeout(() => abortController.abort(), CONNECT_TIMEOUT_MS);

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.settings.apiKey ? { Authorization: `Bearer ${this.settings.apiKey}` } : {}),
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
        yield { type: 'error', error: 'No response body from OpenAI-compat endpoint' };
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

            let event: OpenAIStreamChunk;
            try {
              event = JSON.parse(data) as OpenAIStreamChunk;
            } catch {
              // Malformed SSE event: skip and continue (graceful degradation)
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

      // Use /models as a lightweight health probe.
      const endpoint = this.settings.baseUrl.replace(/\/$/, '') + '/models';
      const res = await fetch(endpoint, {
        method: 'GET',
        headers: {
          ...(this.settings.apiKey ? { Authorization: `Bearer ${this.settings.apiKey}` } : {}),
        },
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
