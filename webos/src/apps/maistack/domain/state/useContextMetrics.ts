import type { Message } from '../chat/Message';

export type ContextWarningLevel = 'ok' | 'warning' | 'critical';

/**
 * Estimate tokens from text content.
 * Approximate calculation: ~1 token per 4 characters.
 * This is a rough estimate; actual token counts depend on the specific tokenizer.
 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

/**
 * Sum token estimates across all messages in a conversation.
 */
export function estimateConversationTokens(messages: readonly Message[]): number {
  return messages.reduce((sum, m) => sum + estimateTokens(m.content), 0);
}

/**
 * Get context window limit for a given provider.
 */
export function getContextLimit(providerId: string): number {
  const limits: Record<string, number> = {
    'claude-cli': 200_000,
    anthropic: 200_000,
    'openai-compat': 128_000,
    glm: 128_000,
    openrouter: 200_000,
    'zai-claude-cli': 128_000,
  };
  return limits[providerId] ?? 128_000;
}

/**
 * Calculate context usage ratio (0 to 1).
 * Caps at 1.0 to prevent exceeding display bounds.
 */
export function contextRatio(tokens: number, limit: number): number {
  if (limit <= 0) return 0;
  return Math.min(tokens / limit, 1.0);
}

/**
 * Determine warning level based on context ratio.
 */
export function contextWarningLevel(ratio: number): ContextWarningLevel {
  if (ratio > 0.9) return 'critical';
  if (ratio > 0.7) return 'warning';
  return 'ok';
}

/**
 * Format token count with K suffix for thousands.
 */
export function formatTokenCount(tokens: number): string {
  if (tokens >= 1000) return `${(tokens / 1000).toFixed(1)}K`;
  return String(tokens);
}

/**
 * Format context label (e.g., "50.0K / 200.0K").
 */
export function formatContextLabel(tokens: number, limit: number): string {
  return `${formatTokenCount(tokens)} / ${formatTokenCount(limit)}`;
}

/**
 * Prefer real token count from CLI stream over estimated value.
 * Returns real when it is a positive number; falls back to estimated otherwise.
 * real=null means no real data received yet (non-CLI provider or fresh session).
 * real=0 is treated as no data — the stream hasn't reported meaningful usage yet.
 */
export function preferRealTokens(real: number | null, estimated: number): number {
  return real !== null && real > 0 ? real : estimated;
}
