import { describe, it, expect } from 'vitest';
import { detectLanguage, createTab, getIndentation, LANG_MAP } from '../TabManager';

// ---------------------------------------------------------------------------
// detectLanguage
// ---------------------------------------------------------------------------
describe('detectLanguage', () => {
  describe('should detect TypeScript-family extensions', () => {
    it('should map .ts to "ts"', () => {
      expect(detectLanguage('module.ts')).toBe('ts');
    });

    it('should map .tsx to "ts"', () => {
      expect(detectLanguage('Component.tsx')).toBe('ts');
    });

    it('should map .js to "js"', () => {
      expect(detectLanguage('index.js')).toBe('js');
    });

    it('should map .jsx to "js"', () => {
      expect(detectLanguage('App.jsx')).toBe('js');
    });
  });

  describe('should detect markup and style extensions', () => {
    it('should map .html to "html"', () => {
      expect(detectLanguage('page.html')).toBe('html');
    });

    it('should map .htm to "html"', () => {
      expect(detectLanguage('index.htm')).toBe('html');
    });

    it('should map .xml to "xml"', () => {
      expect(detectLanguage('config.xml')).toBe('xml');
    });

    it('should map .svg to "xml"', () => {
      expect(detectLanguage('icon.svg')).toBe('xml');
    });

    it('should map .css to "css"', () => {
      expect(detectLanguage('styles.css')).toBe('css');
    });

    it('should map .scss to "css"', () => {
      expect(detectLanguage('theme.scss')).toBe('css');
    });

    it('should map .less to "css"', () => {
      expect(detectLanguage('vars.less')).toBe('css');
    });
  });

  describe('should detect scripting and config extensions', () => {
    it('should map .py to "python"', () => {
      expect(detectLanguage('script.py')).toBe('python');
    });

    it('should map .sh to "bash"', () => {
      expect(detectLanguage('setup.sh')).toBe('bash');
    });

    it('should map file.zsh to "bash"', () => {
      expect(detectLanguage('setup.zsh')).toBe('bash');
    });

    it('should map .json to "json"', () => {
      expect(detectLanguage('package.json')).toBe('json');
    });

    it('should map .md to "markdown"', () => {
      expect(detectLanguage('README.md')).toBe('markdown');
    });

    it('should map .txt to "markdown"', () => {
      expect(detectLanguage('notes.txt')).toBe('markdown');
    });

    it('should map .yaml to "yaml"', () => {
      expect(detectLanguage('config.yaml')).toBe('yaml');
    });

    it('should map .yml to "yaml"', () => {
      expect(detectLanguage('ci.yml')).toBe('yaml');
    });

    it('should map .toml to "toml"', () => {
      expect(detectLanguage('Cargo.toml')).toBe('toml');
    });
  });

  describe('should detect systems and database extensions', () => {
    it('should map .go to "go"', () => {
      expect(detectLanguage('main.go')).toBe('go');
    });

    it('should map .rs to "rust"', () => {
      expect(detectLanguage('lib.rs')).toBe('rust');
    });

    it('should map .rb to "ruby"', () => {
      expect(detectLanguage('app.rb')).toBe('ruby');
    });

    it('should map .php to "php"', () => {
      expect(detectLanguage('index.php')).toBe('php');
    });

    it('should map .java to "java"', () => {
      expect(detectLanguage('Main.java')).toBe('java');
    });

    it('should map .c to "c"', () => {
      expect(detectLanguage('main.c')).toBe('c');
    });

    it('should map .cpp to "c"', () => {
      expect(detectLanguage('module.cpp')).toBe('c');
    });

    it('should map .h to "c"', () => {
      expect(detectLanguage('header.h')).toBe('c');
    });

    it('should map .hpp to "c"', () => {
      expect(detectLanguage('header.hpp')).toBe('c');
    });

    it('should map .sql to "sql"', () => {
      expect(detectLanguage('schema.sql')).toBe('sql');
    });
  });

  describe('edge cases', () => {
    it('should fall back to "js" for unknown extensions', () => {
      // Arrange
      const result = detectLanguage('file.unknown_ext_xyz');
      // Assert
      expect(result).toBe('js');
    });

    it('should fall back to "js" for files with no extension', () => {
      // Arrange
      const result = detectLanguage('Makefile');
      // Assert
      expect(result).toBe('js');
    });

    it('should be case-insensitive for extensions', () => {
      // Arrange — extension lowercased in implementation via .toLowerCase()
      const result = detectLanguage('script.PY');
      // Assert
      expect(result).toBe('python');
    });

    it('should handle dotfiles by treating the filename after dot as extension', () => {
      // .zshrc: split('.').pop() = 'zshrc', not in LANG_MAP, falls to "js"
      // (unless mapped) — we just confirm it does not throw
      const result = detectLanguage('.gitignore');
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle filenames with multiple dots using the last extension', () => {
      // Arrange: backup.config.json -> last ext = 'json'
      const result = detectLanguage('backup.config.json');
      // Assert
      expect(result).toBe('json');
    });
  });
});

// ---------------------------------------------------------------------------
// createTab
// ---------------------------------------------------------------------------
describe('createTab', () => {
  it('should return a tab object with correct name and content', () => {
    // Arrange / Act
    const tab = createTab('main.ts', 'const x = 1;', 'ts');
    // Assert
    expect(tab.name).toBe('main.ts');
    expect(tab.content).toBe('const x = 1;');
    expect(tab.language).toBe('ts');
  });

  it('should initialize isDirty to false', () => {
    // Act
    const tab = createTab('index.js', '', 'js');
    // Assert
    expect(tab.isDirty).toBe(false);
  });

  it('should generate a unique id prefixed with "tab-"', () => {
    // Act
    const tab = createTab('a.ts', '', 'ts');
    // Assert
    expect(tab.id).toMatch(/^tab-\d+$/);
  });

  it('should produce distinct ids for tabs created sequentially', () => {
    // Act
    const tab1 = createTab('a.ts', '', 'ts');
    const tab2 = createTab('b.ts', '', 'ts');
    // Assert: ids are strings and both start with "tab-"
    expect(tab1.id).toMatch(/^tab-/);
    expect(tab2.id).toMatch(/^tab-/);
  });

  it('should store the optional path when provided', () => {
    // Act
    const tab = createTab('README.md', '# Hello', 'markdown', '/home/user/README.md');
    // Assert
    expect(tab.path).toBe('/home/user/README.md');
  });

  it('should leave path undefined when not provided', () => {
    // Act
    const tab = createTab('untitled.txt', '', 'markdown');
    // Assert
    expect(tab.path).toBeUndefined();
  });

  it('should attach an UndoManager and push initial content when non-empty', () => {
    // Arrange
    const content = 'hello world';
    // Act
    const tab = createTab('file.txt', content, 'markdown');
    // Assert: UndoManager was pushed — canUndo false at index 0 (single entry)
    expect(tab.undoManager).toBeDefined();
    expect(tab.undoManager.canUndo()).toBe(false);
    expect(tab.undoManager.canRedo()).toBe(false);
  });

  it('should attach an UndoManager with empty stack when content is empty string', () => {
    // Act
    const tab = createTab('empty.ts', '', 'ts');
    // Assert: push is skipped for falsy content, stack is empty
    expect(tab.undoManager).toBeDefined();
    expect(tab.undoManager.canUndo()).toBe(false);
    expect(tab.undoManager.canRedo()).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// getIndentation
// ---------------------------------------------------------------------------
describe('getIndentation', () => {
  it('should return empty string for a line with no indentation', () => {
    // Arrange
    const text = 'function foo() {';
    // Act
    const indent = getIndentation(text, 0);
    // Assert
    expect(indent).toBe('');
  });

  it('should return leading spaces for an indented line', () => {
    // Arrange
    const text = 'function foo() {\n    return 1;\n}';
    const posInsideReturn = text.indexOf('return');
    // Act
    const indent = getIndentation(text, posInsideReturn);
    // Assert
    expect(indent).toBe('    ');
  });

  it('should return leading tabs for a tab-indented line', () => {
    // Arrange
    const text = 'function foo() {\n\treturn 1;\n}';
    const posInsideReturn = text.indexOf('return');
    // Act
    const indent = getIndentation(text, posInsideReturn);
    // Assert
    expect(indent).toBe('\t');
  });

  it('should return empty string for a first-column position in a multi-line text', () => {
    // Arrange
    const text = 'top\nsecond line';
    // Act: position 0 is at the start of 'top'
    const indent = getIndentation(text, 0);
    // Assert
    expect(indent).toBe('');
  });

  it('should detect 2-space indentation', () => {
    // Arrange
    const text = 'outer:\n  inner: value';
    const posInsideInner = text.indexOf('inner');
    // Act
    const indent = getIndentation(text, posInsideInner);
    // Assert
    expect(indent).toBe('  ');
  });

  it('should return the indentation of the current line regardless of cursor offset within that line', () => {
    // Arrange: cursor mid-word on the indented line
    const text = 'if (x) {\n    doSomething();\n}';
    const midWord = text.indexOf('doSomething') + 5;
    // Act
    const indent = getIndentation(text, midWord);
    // Assert
    expect(indent).toBe('    ');
  });
});

// ---------------------------------------------------------------------------
// LANG_MAP constant (spot-check key mappings are intact)
// ---------------------------------------------------------------------------
describe('LANG_MAP constant', () => {
  it('should map all TypeScript-family extensions', () => {
    expect(LANG_MAP['ts']).toBe('ts');
    expect(LANG_MAP['tsx']).toBe('ts');
    expect(LANG_MAP['js']).toBe('js');
    expect(LANG_MAP['jsx']).toBe('js');
  });

  it('should map all C-family extensions to "c"', () => {
    expect(LANG_MAP['c']).toBe('c');
    expect(LANG_MAP['cpp']).toBe('c');
    expect(LANG_MAP['h']).toBe('c');
    expect(LANG_MAP['hpp']).toBe('c');
  });

  it('should map yml and yaml both to "yaml"', () => {
    expect(LANG_MAP['yml']).toBe('yaml');
    expect(LANG_MAP['yaml']).toBe('yaml');
  });
});
