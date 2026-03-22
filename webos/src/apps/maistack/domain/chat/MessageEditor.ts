import type { Message } from './Message';

/**
 * Forks a conversation at editIndex: keeps messages [0..editIndex-1],
 * replaces content at editIndex with newContent, and drops all messages after.
 * Returns a new array (immutable).
 *
 * @param messages - Original message array
 * @param editIndex - Index of message to edit (0-based)
 * @param newContent - New content for the edited message
 * @returns New array with forked history, or empty array if editIndex is invalid
 */
export function forkConversation(
  messages: readonly Message[],
  editIndex: number,
  newContent: string,
): Message[] {
  // Invalid index: return empty array
  if (editIndex < 0 || editIndex >= messages.length) {
    return [];
  }

  // Keep messages before editIndex
  const before = messages.slice(0, editIndex);

  // Create edited message: preserve id, update timestamp and content
  const edited: Message = {
    ...messages[editIndex],
    content: newContent,
    timestamp: Date.now(),
  };

  // Return fork: before + edited, dropping all messages after
  return [...before, edited];
}
