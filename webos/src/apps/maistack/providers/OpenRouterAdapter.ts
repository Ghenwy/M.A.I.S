// OpenRouterAdapter: PORT-001 adapter for OpenRouter API (openrouter.ai).
// OpenRouter uses OpenAI-compatible format with additional HTTP-Referer header.
// API key injected from settings — never hardcoded.
// Default model: anthropic/claude-3.5-sonnet.

import type {
  ProviderAdapter,
  SendOptions,
  StreamChunk,
  HealthStatus,
} from '../domain/providers/ProviderAdapter';

export interface OpenRouterSettings {
  apiKey: string;
  model: string;
}

const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';
const DEFAULT_MODEL = 'anthropic/claude-3.5-sonnet';

const CONNECT_TIMEOUT_MS = 5_000;
const READ_TIMEOUT_MS = 90_000;

// OpenRouter uses OpenAI-compatible SSE format.
interface OpenRouterStreamChunk {
  choices?: Array<{
    delta?: { content?: string; role?: string };
    finish_reason?: string | null;
  }>;
  error?: { message: string; code?: number };
}

export class OpenRouterAdapter implements ProviderAdapter {
  readonly id = 'openrouter';
  readonly name = 'OpenRouter';

  private settings: OpenRouterSettings;
  private abortControllers: Map<string, AbortController> = new Map();

  constructor(settings: OpenRouterSettings) {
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
      const endpoint = `${OPENROUTER_BASE_URL}/chat/completions`;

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
          // OpenRouter identifies the app via this header (not sensitive).
          'HTTP-Referer': 'https://mais.local',
          'X-Title': 'MaiStack IDE',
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
        yield { type: 'error', error: 'No response body from OpenRouter endpoint' };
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

            let event: OpenRouterStreamChunk;
            try {
              event = JSON.parse(data) as OpenRouterStreamChunk;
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

      const res = await fetch(`${OPENROUTER_BASE_URL}/models`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.settings.apiKey}`,
          'HTTP-Referer': 'https://mais.local',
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
