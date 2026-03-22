// ContextUsageExtractor: Pure domain service — NO I/O, NO Svelte, NO fetch.
// Hexagonal architecture: domain layer — isolated, testable, framework-agnostic.
//
// Extracts real token usage from Claude CLI session JSONL records.
// The session JSONL contains exact usage data on every assistant turn:
//   { type: "assistant", message: { usage: { input_tokens, cache_creation_input_tokens, cache_read_input_tokens, output_tokens } } }
//
// Formula: totalContext = input_tokens + cache_creation_input_tokens + cache_read_input_tokens
// This matches what Claude Code CLI shows (e.g., "68.8K / 200K").

import type { SessionLogRecord } from '../providers/CliBackgroundWatcher';

export interface ContextUsage {
  inputTokens: number;
  cacheCreationTokens: number;
  cacheReadTokens: number;
  outputTokens: number;
  totalContext: number;
}

/**
 * Find the last assistant entry in session log records that has usage data
 * and extract the real context usage.
 *
 * Returns null if no assistant entry with usage data is found.
 */
export function extractContextUsage(records: readonly SessionLogRecord[]): ContextUsage | null {
  // Walk records in reverse to find the last assistant entry with usage
  for (let i = records.length - 1; i >= 0; i--) {
    const record = records[i];
    if (record.type !== 'assistant') continue;

    const usage = record.message?.usage;
    if (!usage) continue;

    const inputTokens = typeof usage.input_tokens === 'number' ? usage.input_tokens : 0;
    const cacheCreationTokens =
      typeof usage.cache_creation_input_tokens === 'number'
        ? usage.cache_creation_input_tokens
        : 0;
    const cacheReadTokens =
      typeof usage.cache_read_input_tokens === 'number'
        ? usage.cache_read_input_tokens
        : 0;
    const outputTokens = typeof usage.output_tokens === 'number' ? usage.output_tokens : 0;

    return {
      inputTokens,
      cacheCreationTokens,
      cacheReadTokens,
      outputTokens,
      totalContext: inputTokens + cacheCreationTokens + cacheReadTokens,
    };
  }

  return null;
}
