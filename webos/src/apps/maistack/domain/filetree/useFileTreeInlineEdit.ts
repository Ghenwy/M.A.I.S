/**
 * FileTree inline edit handlers
 */

import type { EventBus } from '../../../../ipc/types';
import type { InlineEditState } from './types';
import { commitInlineEdit as commitInlineEditAction } from './useFileTreeHandlers';

export async function commitInlineEdit(
  inlineEdit: InlineEditState | null,
  value: string,
  options: {
    bus?: EventBus;
    refreshNode: (parentPath: string) => Promise<void>;
  }
): Promise<InlineEditState | null> {
  if (!inlineEdit || !value.trim()) {
    return null;
  }
  const edit = { ...inlineEdit, initialValue: value.trim() };
  await commitInlineEditAction(edit, options);
  return null;
}

export function cancelInlineEdit(): InlineEditState | null {
  return null;
}
