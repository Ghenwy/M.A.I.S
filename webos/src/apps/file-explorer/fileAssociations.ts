const FILE_ASSOCIATIONS: Record<string, string> = {
  '.png': 'image-viewer',
  '.jpg': 'image-viewer',
  '.jpeg': 'image-viewer',
  '.gif': 'image-viewer',
  '.webp': 'image-viewer',
  '.svg': 'image-viewer',
  '.bmp': 'image-viewer',
  '.txt': 'text-editor',
  '.md': 'text-editor',
  '.json': 'text-editor',
  '.js': 'text-editor',
  '.ts': 'text-editor',
  '.css': 'text-editor',
  '.html': 'text-editor',
  '.xml': 'text-editor',
  '.yaml': 'text-editor',
  '.yml': 'text-editor',
  '.log': 'text-editor',
  '.conf': 'text-editor',
  '.cfg': 'text-editor',
  '.sh': 'text-editor',
};

export function getAppForFile(filename: string): string | null {
  const dot = filename.lastIndexOf('.');
  if (dot === -1) return null;
  const ext = filename.slice(dot).toLowerCase();
  return FILE_ASSOCIATIONS[ext] ?? null;
}
