// AnthropicAdapter: PORT-001 adapter for Anthropic REST API with streaming.
// API key is read from the WebOS server settings endpoint (never hardcoded).
// Uses fetch with SSE streaming against the Anthropic messages API.

import type {
  ProviderAdapter,
  SendOptions,
  StreamChunk,
  HealthStatus,
} from '../domain/providers/ProviderAdapter';

// WebOS server proxy endpoint — keeps the API key server-side (not in browser).
const ANTHROPIC_PROXY_ENDPOINT = '/api/anthropic/messages';
const ANTHROPIC_HEALTH_ENDPOINT = '/api/anthropic/health';

// Default model - overridable via SendOptions.model.
const DEFAULT_MODEL = 'claude-3-5-sonnet-20241022';

// Timeouts (ms)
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

export class AnthropicAdapter implements ProviderAdapter {
  readonly id = 'anthropic-api';
  readonly name = 'Anthropic API';

  private abortControllers: Map<string, AbortController> = new Map();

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
        model: opts?.model ?? DEFAULT_MODEL,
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

      const res = await fetch(ANTHROPIC_PROXY_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId, payload: body }),
        signal: abortController.signal,
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => res.statusText);
        yield { type: 'error', error: `HTTP ${res.status}: ${errText}` };
        yield { type: 'done' };
        return;
      }

      if (!res.body) {
        yield { type: 'error', error: 'No response body from Anthropic proxy' };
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
              // Malformed SSE event: skip and continue parsing (graceful degradation)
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

      const res = await fetch(ANTHROPIC_HEALTH_ENDPOINT, {
        method: 'GET',
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const latencyMs = Date.now() - start;

      if (!res.ok) {
        return { ok: false, latencyMs, error: `HTTP ${res.status}` };
      }

      const json = await res.json() as { ok?: boolean; error?: string };
      if (!json.ok) {
        return { ok: false, latencyMs, error: json.error ?? 'API key not configured' };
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
      return { type: 'error', error: event.error?.message ?? 'Anthropic stream error' };
    }

    return null;
  }
}
