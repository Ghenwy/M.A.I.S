/**
 * TabManager.ts — Tab data structures and language detection for TextEditor
 */
import { UndoManager } from './UndoManager';
import type { Language } from './SyntaxHighlighter';

export interface Tab {
  id: string;
  name: string;
  content: string;
  language: Language;
  isDirty: boolean;
  path?: string;
  undoManager: UndoManager;
}

export const LANG_MAP: Record<string, Language> = {
  js: 'js', ts: 'ts', jsx: 'js', tsx: 'ts',
  html: 'html', htm: 'html', xml: 'xml', svg: 'xml',
  css: 'css', scss: 'css', less: 'css',
  py: 'python', sh: 'bash', zsh: 'bash',
  json: 'json', md: 'markdown',
  go: 'go', rs: 'rust', rb: 'ruby', php: 'php',
  java: 'java', c: 'c', cpp: 'c', h: 'c', hpp: 'c',
  sql: 'sql', yaml: 'yaml', yml: 'yaml', toml: 'toml',
  txt: 'markdown',
};

export function detectLanguage(filename: string): Language {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  return LANG_MAP[ext] || 'js';
}

export function createTab(
  name: string, content: string, language: Language, path?: string,
): Tab {
  const um = new UndoManager();
  if (content) um.push(content, 0);
  return {
    id: `tab-${Date.now()}`,
    name,
    content,
    language,
    isDirty: false,
    path,
    undoManager: um,
  };
}

export function getIndentation(text: string, pos: number): string {
  const lineStart = text.lastIndexOf('\n', pos - 1) + 1;
  const line = text.slice(lineStart, text.indexOf('\n', lineStart));
  const match = line.match(/^(\s*)/);
  return match ? match[1] : '';
}
