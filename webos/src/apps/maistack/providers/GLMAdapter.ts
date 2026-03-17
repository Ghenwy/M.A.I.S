// GLMAdapter: PORT-001 adapter for Z.AI GLM via Anthropic-compatible API.
// Endpoint: https://api.z.ai/api/anthropic/v1/messages
// Auth: x-api-key header (Anthropic convention, not Bearer).
// Models: glm-5 (Opus), glm-4.7 (Sonnet), glm-4.6 (Haiku).
// API key injected from settings — never hardcoded.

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

export const GLM_MODELS = [
  { id: 'GLM-5',   label: 'GLM-5 (Opus)' },
  { id: 'GLM-4.7', label: 'GLM-4.7 (Sonnet)' },
  { id: 'GLM-4.6', label: 'GLM-4.6 (Haiku)' },
] as const;

export type GLMModelId = (typeof GLM_MODELS)[number]['id'];

// Local proxy — avoids CORS. Server calls Z.AI server-side.
const ZAI_PROXY_MESSAGES = '/api/zai/messages';
const ZAI_PROXY_HEALTH = '/api/zai/health';
const DEFAULT_MODEL: GLMModelId = 'GLM-5';

const CONNECT_TIMEOUT_MS = 5_000;
const READ_TIMEOUT_MS = 90_000;

// Anthropic SSE event shapes (subset needed for streaming).
interface AnthropicStreamEvent {
  type: string;
  index?: number;
  delta?: { type: string; text?: string };
  content_block?: { type: string; name?: string; input?: unknown };
  error?: { type: string; message: string };
}

export class GLMAdapter implements ProviderAdapter {
  readonly id = 'glm';
  readonly name = 'Z.AI GLM';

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
      const historyMessages = (opts?.history ?? []).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const body: Record<string, unknown> = {
        model: opts?.model ?? this.settings.model ?? DEFAULT_MODEL,
        max_tokens: 8096,
        stream: true,
        messages: [...historyMessages, { role: 'user', content: message }],
      };

      if (opts?.systemPrompt) {
        body['system'] = opts.systemPrompt;
      }
      if (opts?.temperature !== undefined) {
        body['temperature'] = opts.temperature;
      }

      const connectTimeout = setTimeout(() => abortController.abort(), CONNECT_TIMEOUT_MS);

      const res = await fetch(ZAI_PROXY_MESSAGES, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: this.settings.apiKey, payload: body }),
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
        yield { type: 'error', error: 'No response body from Z.AI proxy' };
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

            let event: AnthropicStreamEvent;
            try {
              event = JSON.parse(data) as AnthropicStreamEvent;
            } catch {
              // Malformed SSE event: skip and continue (graceful degradation)
              continue;
            }

            const chunk = this.parseStreamEvent(event);
            if (chunk) yield chunk;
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

      const res = await fetch(
        `${ZAI_PROXY_HEALTH}?apiKey=${encodeURIComponent(this.settings.apiKey)}`,
        { method: 'GET', signal: controller.signal },
      );

      clearTimeout(timeoutId);
      const latencyMs = Date.now() - start;

      if (!res.ok) {
        return { ok: false, latencyMs, error: `HTTP ${res.status}` };
      }

      const json = await res.json() as { ok?: boolean; error?: string; latencyMs?: number };
      if (!json.ok) {
        return { ok: false, latencyMs, error: json.error ?? 'Z.AI API key not valid' };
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

  private parseStreamEvent(event: AnthropicStreamEvent): StreamChunk | null {
    if (event.type === 'content_block_delta') {
      if (event.delta?.type === 'text_delta' && event.delta.text !== undefined) {
        return { type: 'text', text: event.delta.text };
      }
    }

    if (event.type === 'content_block_start') {
      if (event.content_block?.type === 'tool_use') {
        return {
          type: 'tool_use',
          toolName: String(event.content_block.name ?? ''),
          toolInput: event.content_block.input,
        };
      }
    }

    if (event.type === 'message_stop') {
      return { type: 'done' };
    }

    if (event.type === 'error') {
      return { type: 'error', error: event.error?.message ?? 'Z.AI stream error' };
    }

    return null;
  }
}
