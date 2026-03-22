// StreamParser: parses NDJSON stream from `claude --output-format stream-json`.
// Pure function - no side effects, no framework deps.

export type StreamChunkType =
  | 'text'
  | 'tool_start'
  | 'tool_input'
  | 'tool_done'
  | 'done'
  | 'error';

export interface TextChunk {
  type: 'text';
  text: string;
}

export interface ToolStartChunk {
  type: 'tool_start';
  toolId: string;
  toolName: string;
}

export interface ToolInputChunk {
  type: 'tool_input';
  partialJson: string;
}

export interface ToolDoneChunk {
  type: 'tool_done';
}

export interface DoneChunk {
  type: 'done';
}

export interface ErrorChunk {
  type: 'error';
  message: string;
}

export type StreamChunk =
  | TextChunk
  | ToolStartChunk
  | ToolInputChunk
  | ToolDoneChunk
  | DoneChunk
  | ErrorChunk;

// Parse a single NDJSON line from claude --output-format stream-json.
// Returns null for lines that do not map to a known chunk type.
export function parseStreamChunk(line: string): StreamChunk | null {
  const trimmed = line.trim();
  if (!trimmed) return null;

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    // Non-JSON line: skip malformed SSE chunks (graceful degradation)
    return null;
  }

  const type = parsed['type'];

  // Text delta chunk
  if (type === 'content_block_delta') {
    const delta = parsed['delta'] as Record<string, unknown> | undefined;
    if (delta?.['type'] === 'text_delta') {
      return { type: 'text', text: String(delta['text'] ?? '') };
    }
    if (delta?.['type'] === 'input_json_delta') {
      return { type: 'tool_input', partialJson: String(delta['partial_json'] ?? '') };
    }
    return null;
  }

  // Tool use block start
  if (type === 'content_block_start') {
    const block = parsed['content_block'] as Record<string, unknown> | undefined;
    if (block?.['type'] === 'tool_use') {
      return {
        type: 'tool_start',
        toolId: String(block['id'] ?? ''),
        toolName: String(block['name'] ?? ''),
      };
    }
    return null;
  }

  // Block stop (tool complete)
  if (type === 'content_block_stop') {
    return { type: 'tool_done' };
  }

  // Stream complete
  if (type === 'message_stop' || type === 'done') {
    return { type: 'done' };
  }

  // Error
  if (type === 'error') {
    const errObj = parsed['error'] as Record<string, unknown> | undefined;
    const message = errObj?.['message'];
    return { type: 'error', message: typeof message === 'string' ? message : 'Unknown stream error' };
  }

  return null;
}
