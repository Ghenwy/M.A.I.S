// SessionExporter: pure functions for exporting sessions to Markdown and JSON formats.
// No Svelte or framework imports — pure domain logic.

import type { Message } from '../chat/Message';

export interface ExportableSession {
  title: string;
  createdAt: number;
  updatedAt: number;
  providerId: string;
  messages: Message[];
}

/**
 * Convert session to Markdown format.
 * Format: H1 title, metadata footer, message blocks with role headers and timestamps.
 * @param session The session to export
 * @returns Markdown string
 */
export function toMarkdown(session: ExportableSession): string {
  const header = `# ${session.title}\n\n`;

  const createdDate = new Date(session.createdAt).toISOString();
  const updatedDate = new Date(session.updatedAt).toISOString();
  const meta = `**Provider**: ${session.providerId} | **Created**: ${createdDate} | **Updated**: ${updatedDate}\n\n---\n\n`;

  if (session.messages.length === 0) {
    return header + meta + '_No messages_\n';
  }

  const body = session.messages
    .map((msg) => {
      const roleHeader = msg.role === 'user' ? '## User' : '## Assistant';
      const timestamp = new Date(msg.timestamp).toISOString();
      return `${roleHeader}\n_${timestamp}_\n\n${msg.content}\n`;
    })
    .join('\n---\n\n');

  return header + meta + body;
}

/**
 * Convert session to JSON format with pretty-printing.
 * Format: { meta: {...}, messages: [...] }
 * @param session The session to export
 * @returns JSON string (indented)
 */
export function toJSON(session: ExportableSession): string {
  return JSON.stringify(
    {
      meta: {
        title: session.title,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
        providerId: session.providerId,
        exportedAt: Date.now(),
      },
      messages: session.messages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        timestamp: m.timestamp,
      })),
    },
    null,
    2
  );
}

/**
 * Trigger browser download of content as a file.
 * Creates a blob, generates download link, clicks it, and revokes the object URL.
 * @param content The file content to download
 * @param filename The name of the downloaded file
 * @param mimeType The MIME type (e.g., 'text/markdown', 'application/json')
 */
export function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
