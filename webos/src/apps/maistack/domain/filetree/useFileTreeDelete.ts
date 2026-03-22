/**
 * FileTree delete confirmation handler
 */

import type { EventBus } from '../../../../ipc/types';
import { handleDelete } from '../../components/FileTreeActions';

export interface DeleteDialogState {
  visible: boolean;
  path: string;
  name: string;
}

export async function confirmDelete(
  dialog: DeleteDialogState,
  rootPath: string,
  bus: EventBus | undefined,
  refreshNode: (parentPath: string) => Promise<void>
): Promise<DeleteDialogState> {
  if (!dialog.path) return dialog;
  const parentPath = dialog.path.split('/').slice(0, -1).join('/') || rootPath;
  await handleDelete(dialog.path, bus, () => refreshNode(parentPath));
  return { visible: false, path: '', name: '' };
}

export function cancelDelete(): DeleteDialogState {
  return { visible: false, path: '', name: '' };
}
