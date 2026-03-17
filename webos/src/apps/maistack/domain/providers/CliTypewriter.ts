// CliTypewriter: Domain service for simulating typewriter streaming effect.
// Pure TypeScript — NO Svelte imports, NO $state, NO I/O.
// Hexagonal architecture: domain layer — isolated, testable, framework-agnostic.

import type { StreamChunk } from '../providers/ProviderAdapter';

interface DelayConfig {
  baseDelay: number;
  perItemDelay: number;
}

export class CliTypewriter {
  private readonly config: DelayConfig;

  constructor(config?: Partial<DelayConfig>) {
    this.config = {
      baseDelay: config?.baseDelay ?? 400,
      perItemDelay: config?.perItemDelay ?? 600,
    };
  }

  /**
   * Calculate delay for tool_result chunks to ensure AgentDispatch spinner
   * renders before completion (green tick).
   *
   * @param index - Index of the tool_result in the batch
   * @returns Delay in milliseconds
   */
  calculateToolResultDelay(index: number): number {
    return this.config.baseDelay + (index * this.config.perItemDelay);
  }

  /**
   * Apply typewriter delays to a batch of tool_result chunks.
   * Returns an async generator that yields chunks with calculated delays.
   *
   * @param chunks - Array of tool_result chunks
   * @param signal - AbortSignal for cancellation
   */
  async *applyToolResultDelays(
    chunks: StreamChunk[],
    signal: AbortSignal,
  ): AsyncIterable<StreamChunk> {
    const toolResults = chunks.filter((c) => c.type === 'tool_result');
    const otherChunks = chunks.filter((c) => c.type !== 'tool_result');

    // Yield non-tool_result chunks immediately
    for (const chunk of otherChunks) {
      if (signal.aborted) return;
      yield chunk;
    }

    // Yield tool_result chunks with staggered delays
    for (const [index, chunk] of toolResults.entries()) {
      if (signal.aborted) return;

      const delay = this.calculateToolResultDelay(index);
      await this.sleep(delay, signal);

      if (signal.aborted) return;
      yield chunk;
    }
  }

  /**
   * Calculate estimated total time for a batch of tool_result chunks.
   *
   * @param count - Number of tool_result chunks
   * @returns Total time in milliseconds
   */
  estimateTotalTime(count: number): number {
    if (count === 0) return 0;
    const lastDelay = this.calculateToolResultDelay(count - 1);
    return lastDelay + 100; // Add small buffer for the last chunk
  }

  private async sleep(ms: number, signal: AbortSignal): Promise<void> {
    if (signal.aborted) return;

    await new Promise<void>((resolve) => {
      const timeoutId = window.setTimeout(() => {
        signal.removeEventListener('abort', onAbort);
        resolve();
      }, ms);

      const onAbort = (): void => {
        clearTimeout(timeoutId);
        signal.removeEventListener('abort', onAbort);
        resolve();
      };

      signal.addEventListener('abort', onAbort, { once: true });
    });
  }
}
