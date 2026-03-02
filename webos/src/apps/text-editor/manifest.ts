import type { AppManifest } from '../types';

export const TextEditorManifest: AppManifest = {
  id: 'text-editor',
  name: 'Text Editor',
  version: '1.0.0',
  description: 'Multi-tab text editor with syntax highlighting for 8 languages',
  icon: '📝',
  category: 'productivity',
  entrypoint: 'src/apps/text-editor/TextEditor.svelte',
  windowDefaults: {
    width: 800,
    height: 600,
    minWidth: 400,
    minHeight: 300,
    centered: true,
    resizable: true,
  },
  permissions: {
    vfs: 'read-write',
    clipboard: true,
    notifications: false,
  },
  keywords: ['editor', 'text', 'coding', 'productivity'],
  fileAssociations: [
    '.js',
    '.ts',
    '.html',
    '.css',
    '.py',
    '.sh',
    '.json',
    '.md',
    '.txt',
  ],
};
