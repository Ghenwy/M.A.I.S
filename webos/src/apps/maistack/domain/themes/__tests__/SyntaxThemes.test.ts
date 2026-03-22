import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  SYNTAX_THEMES,
  SYNTAX_THEME_IDS,
  applySyntaxTheme,
  getSyntaxThemeId,
  type SyntaxThemeId,
} from '../SyntaxThemes';

vi.mock('../../../../../services/SettingsService', () => ({
  SettingsService: {
    getSync: vi.fn().mockReturnValue(null),
    set: vi.fn(),
    subscribe: vi.fn().mockReturnValue(() => {}),
  },
}));

import { SettingsService } from '../../../../../services/SettingsService';

const REQUIRED_TOKEN_KEYS = ['keyword', 'string', 'number', 'comment', 'bg', 'text', 'lineNumber'] as const;

describe('SYNTAX_THEMES', () => {
  it('exports exactly 5 themes', () => {
    expect(Object.keys(SYNTAX_THEMES)).toHaveLength(5);
  });

  it('each theme has all 7 required token keys', () => {
    for (const [id, theme] of Object.entries(SYNTAX_THEMES)) {
      for (const key of REQUIRED_TOKEN_KEYS) {
        expect(theme, `theme "${id}" is missing key "${key}"`).toHaveProperty(key);
        expect(typeof (theme as unknown as Record<string, unknown>)[key]).toBe('string');
      }
    }
  });

  it('each theme has a non-empty label string', () => {
    for (const [id, theme] of Object.entries(SYNTAX_THEMES)) {
      expect(typeof theme.label, `theme "${id}" label`).toBe('string');
      expect(theme.label.length).toBeGreaterThan(0);
    }
  });
});

describe('SYNTAX_THEME_IDS', () => {
  it('has exactly 5 entries', () => {
    expect(SYNTAX_THEME_IDS).toHaveLength(5);
  });

  it('all IDs are valid SYNTAX_THEMES keys', () => {
    for (const id of SYNTAX_THEME_IDS) {
      expect(SYNTAX_THEMES).toHaveProperty(id);
    }
  });

  it('contains the 5 expected theme IDs', () => {
    expect(SYNTAX_THEME_IDS).toContain('mais-warm');
    expect(SYNTAX_THEME_IDS).toContain('github-light');
    expect(SYNTAX_THEME_IDS).toContain('github-dark');
    expect(SYNTAX_THEME_IDS).toContain('monokai');
    expect(SYNTAX_THEME_IDS).toContain('dracula');
  });
});

describe('applySyntaxTheme', () => {
  let el: HTMLElement;

  beforeEach(() => {
    el = document.createElement('div');
    vi.clearAllMocks();
  });

  it('sets --ms-tok-keyword CSS var on the element', () => {
    applySyntaxTheme(el, 'mais-warm');
    expect(el.style.getPropertyValue('--ms-tok-keyword')).toBe(
      SYNTAX_THEMES['mais-warm'].keyword
    );
  });

  it('sets all 7 --ms-tok-* CSS vars for mais-warm', () => {
    applySyntaxTheme(el, 'mais-warm');
    const theme = SYNTAX_THEMES['mais-warm'];
    expect(el.style.getPropertyValue('--ms-tok-keyword')).toBe(theme.keyword);
    expect(el.style.getPropertyValue('--ms-tok-string')).toBe(theme.string);
    expect(el.style.getPropertyValue('--ms-tok-number')).toBe(theme.number);
    expect(el.style.getPropertyValue('--ms-tok-comment')).toBe(theme.comment);
    expect(el.style.getPropertyValue('--ms-tok-bg')).toBe(theme.bg);
    expect(el.style.getPropertyValue('--ms-tok-text')).toBe(theme.text);
    expect(el.style.getPropertyValue('--ms-tok-line-number')).toBe(theme.lineNumber);
  });

  it('sets correct values for github-light theme', () => {
    applySyntaxTheme(el, 'github-light');
    const theme = SYNTAX_THEMES['github-light'];
    expect(el.style.getPropertyValue('--ms-tok-keyword')).toBe(theme.keyword);
    expect(el.style.getPropertyValue('--ms-tok-bg')).toBe(theme.bg);
  });

  it('does not throw or set vars for an unknown theme id', () => {
    // @ts-expect-error — intentional invalid id to test guard
    expect(() => applySyntaxTheme(el, 'unknown-theme')).not.toThrow();
    // No vars should be set when theme is unknown
    expect(el.style.getPropertyValue('--ms-tok-keyword')).toBe('');
  });
});

describe('getSyntaxThemeId', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (SettingsService.getSync as ReturnType<typeof vi.fn>).mockReturnValue(null);
  });

  it('returns "mais-warm" as default when SettingsService has no stored value', () => {
    const result = getSyntaxThemeId();
    expect(result).toBe('mais-warm');
  });

  it('reads from SettingsService with key "maistack.syntaxTheme"', () => {
    getSyntaxThemeId();
    expect(SettingsService.getSync).toHaveBeenCalledWith('maistack.syntaxTheme');
  });

  it('returns stored theme id when SettingsService has a valid value', () => {
    (SettingsService.getSync as ReturnType<typeof vi.fn>).mockReturnValue('dracula');
    const result = getSyntaxThemeId();
    expect(result).toBe('dracula');
  });

  it('falls back to "mais-warm" when stored value is not a valid theme id', () => {
    (SettingsService.getSync as ReturnType<typeof vi.fn>).mockReturnValue('non-existent-theme');
    const result = getSyntaxThemeId();
    expect(result).toBe('mais-warm');
  });

  it('returns monokai when stored as monokai', () => {
    (SettingsService.getSync as ReturnType<typeof vi.fn>).mockReturnValue('monokai' as SyntaxThemeId);
    const result = getSyntaxThemeId();
    expect(result).toBe('monokai');
  });
});
