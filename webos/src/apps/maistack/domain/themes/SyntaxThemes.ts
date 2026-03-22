// SyntaxThemes.ts — syntax theme registry + CSS var applicator
// Themes are applied via CSS custom properties (--ms-tok-*) on a target element.
// This avoids innerHTML and any direct DOM mutation beyond style.setProperty.

import { SettingsService } from '../../../../services/SettingsService';

export type SyntaxThemeId =
  | 'mais-warm'
  | 'github-light'
  | 'github-dark'
  | 'monokai'
  | 'dracula';

export interface SyntaxTheme {
  label: string;
  keyword: string;
  string: string;
  number: string;
  comment: string;
  bg: string;
  text: string;
  lineNumber: string;
}

export const SYNTAX_THEME_IDS: SyntaxThemeId[] = [
  'mais-warm',
  'github-light',
  'github-dark',
  'monokai',
  'dracula',
];

export const SYNTAX_THEMES: Record<SyntaxThemeId, SyntaxTheme> = {
  'mais-warm': {
    label: 'MAIS Warm',
    keyword: '#c678dd',
    string: '#98c379',
    number: '#d19a66',
    comment: '#5c6370',
    bg: '#282c34',
    text: '#abb2bf',
    lineNumber: '#636d83',
  },
  'github-light': {
    label: 'GitHub Light',
    keyword: '#d73a49',
    string: '#032f62',
    number: '#005cc5',
    comment: '#6a737d',
    bg: '#f6f8fa',
    text: '#24292e',
    lineNumber: '#959da5',
  },
  'github-dark': {
    label: 'GitHub Dark',
    keyword: '#ff7b72',
    string: '#a5d6ff',
    number: '#79c0ff',
    comment: '#8b949e',
    bg: '#0d1117',
    text: '#c9d1d9',
    lineNumber: '#484f58',
  },
  monokai: {
    label: 'Monokai',
    keyword: '#f92672',
    string: '#e6db74',
    number: '#ae81ff',
    comment: '#75715e',
    bg: '#272822',
    text: '#f8f8f2',
    lineNumber: '#90908a',
  },
  dracula: {
    label: 'Dracula',
    keyword: '#ff79c6',
    string: '#f1fa8c',
    number: '#bd93f9',
    comment: '#6272a4',
    bg: '#282a36',
    text: '#f8f8f2',
    lineNumber: '#6272a4',
  },
};

/**
 * Apply a syntax theme by setting --ms-tok-* CSS custom properties
 * on the provided element. CSS vars cascade down to all code blocks
 * rendered inside that element's subtree.
 * @param el   Target element (typically the maistack container or document root)
 * @param themeId  One of the SyntaxThemeId values
 */
export function applySyntaxTheme(el: HTMLElement, themeId: SyntaxThemeId): void {
  const theme = SYNTAX_THEMES[themeId];
  if (!theme) return;
  el.style.setProperty('--ms-tok-keyword', theme.keyword);
  el.style.setProperty('--ms-tok-string', theme.string);
  el.style.setProperty('--ms-tok-number', theme.number);
  el.style.setProperty('--ms-tok-comment', theme.comment);
  el.style.setProperty('--ms-tok-bg', theme.bg);
  el.style.setProperty('--ms-tok-text', theme.text);
  el.style.setProperty('--ms-tok-line-number', theme.lineNumber);
}

/**
 * Read the persisted syntax theme id from SettingsService.
 * Falls back to 'mais-warm' when no valid value is stored.
 */
export function getSyntaxThemeId(): SyntaxThemeId {
  const stored = SettingsService.getSync('maistack.syntaxTheme') as SyntaxThemeId | null;
  return stored && SYNTAX_THEMES[stored] ? stored : 'mais-warm';
}
