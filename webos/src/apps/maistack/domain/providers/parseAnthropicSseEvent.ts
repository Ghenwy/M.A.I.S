// Shared SSE event parser for Anthropic-compatible streaming APIs.
// Used by AnthropicAdapter and GLMAdapter.
// Pure function — no class, no state, no I/O.

import type { StreamChunk } from './ProviderAdapter';

export interface AnthropicStreamEvent {
  type: string;
  index?: number;
  delta?: { type: string; text?: string };
  content_block?: { type: string; name?: string; input?: unknown };
  error?: { type: string; message: string };
}

/**
 * Parse a single Anthropic SSE event into a StreamChunk.
 *
 * @param event - The parsed SSE event object
 * @param errorLabel - Provider-specific label for error messages (e.g. "Anthropic" or "Z.AI")
 * @param toolIndexTracker - Optional map to record content_block index -> toolId for multi-tool tracking
 * @returns A StreamChunk or null if the event is not actionable
 */
export function parseAnthropicSseEvent(
  event: AnthropicStreamEvent,
  errorLabel: string,
  toolIndexTracker?: Map<number, string>,
): StreamChunk | null {
  if (event.type === 'content_block_delta') {
    if (event.delta?.type === 'text_delta' && event.delta.text !== undefined) {
      return { type: 'text', text: event.delta.text };
    }
  }

  if (event.type === 'content_block_start') {
    if (event.content_block?.type === 'tool_use') {
      const toolId = `tool-${crypto.randomUUID()}`;
      if (toolIndexTracker && event.index !== undefined) {
        toolIndexTracker.set(event.index, toolId);
      }
      const toolName = String(event.content_block.name ?? '');
      return {
        type: 'tool_use',
        toolId,
        toolName,
        toolKind: 'tool',
        toolDisplayName: toolName,
        toolInput: event.content_block.input,
        groupKey: toolName.trim().toLowerCase().replace(/\s+/g, '-'),
        startedAt: Date.now(),
      };
    }
  }

  if (event.type === 'message_stop') {
    return { type: 'done' };
  }

  if (event.type === 'error') {
    return { type: 'error', error: event.error?.message ?? `${errorLabel} stream error` };
  }

  return null;
}
