import { describe, it, expect } from 'vitest';
import { SyntaxHighlighter, type Language } from '../SyntaxHighlighter';

function tokenTypes(lang: Language, code: string): string[] {
  const hl = new SyntaxHighlighter(lang);
  return hl.tokenize(code).map((t) => t.type);
}

function hasType(lang: Language, code: string, type: string): boolean {
  return tokenTypes(lang, code).includes(type);
}

describe('SyntaxHighlighter — new languages', () => {
  describe('Go', () => {
    it('should tokenize Go keywords', () => {
      expect(hasType('go', 'func main() {', 'keyword')).toBe(true);
    });

    it('should tokenize Go package declaration', () => {
      expect(hasType('go', 'package main', 'keyword')).toBe(true);
    });

    it('should tokenize Go comments', () => {
      expect(hasType('go', '// comment', 'comment')).toBe(true);
    });

    it('should tokenize Go strings', () => {
      expect(hasType('go', '"hello world"', 'string')).toBe(true);
    });

    it('should tokenize Go numbers', () => {
      expect(hasType('go', 'x := 42', 'number')).toBe(true);
    });
  });

  describe('Rust', () => {
    it('should tokenize Rust keywords: fn, let, mut', () => {
      expect(hasType('rust', 'fn main() {', 'keyword')).toBe(true);
      expect(hasType('rust', 'let mut x = 5;', 'keyword')).toBe(true);
    });

    it('should tokenize Rust impl and struct', () => {
      expect(hasType('rust', 'impl Foo {', 'keyword')).toBe(true);
      expect(hasType('rust', 'struct Point {', 'keyword')).toBe(true);
    });

    it('should tokenize Rust comments', () => {
      expect(hasType('rust', '// ownership', 'comment')).toBe(true);
    });
  });

  describe('Java', () => {
    it('should tokenize Java keywords: class, public, void', () => {
      expect(hasType('java', 'public class Main {', 'keyword')).toBe(true);
    });

    it('should tokenize Java strings', () => {
      expect(hasType('java', '"Hello Java"', 'string')).toBe(true);
    });

    it('should tokenize Java comments', () => {
      expect(hasType('java', '// single line', 'comment')).toBe(true);
    });
  });

  describe('C', () => {
    it('should tokenize C keywords: int, void, struct', () => {
      expect(hasType('c', 'int main(void) {', 'keyword')).toBe(true);
    });

    it('should tokenize C preprocessor directives', () => {
      expect(hasType('c', '#include <stdio.h>', 'preprocessor')).toBe(true);
    });

    it('should tokenize C comments', () => {
      expect(hasType('c', '// comment', 'comment')).toBe(true);
    });
  });

  describe('PHP', () => {
    it('should tokenize PHP keywords: function, class', () => {
      expect(hasType('php', 'function hello() {', 'keyword')).toBe(true);
    });

    it('should tokenize PHP preprocessor/tags', () => {
      expect(hasType('php', '<?php', 'preprocessor')).toBe(true);
    });
  });

  describe('SQL', () => {
    it('should tokenize SQL keywords: SELECT, FROM, WHERE', () => {
      const types = tokenTypes('sql', 'SELECT * FROM users WHERE id = 1');
      expect(types.includes('keyword')).toBe(true);
    });

    it('should tokenize SQL keywords case-insensitively', () => {
      expect(hasType('sql', 'select * from users', 'keyword')).toBe(true);
    });

    it('should tokenize SQL strings', () => {
      expect(hasType('sql', "WHERE name = 'John'", 'string')).toBe(true);
    });

    it('should tokenize SQL comments', () => {
      expect(hasType('sql', '-- this is a comment', 'comment')).toBe(true);
    });

    it('should tokenize SQL numbers', () => {
      expect(hasType('sql', 'LIMIT 10', 'number')).toBe(true);
    });
  });

  describe('YAML', () => {
    it('should tokenize YAML key-value pairs', () => {
      expect(hasType('yaml', 'name: value', 'key')).toBe(true);
    });

    it('should tokenize YAML comments', () => {
      expect(hasType('yaml', '# comment', 'comment')).toBe(true);
    });

    it('should tokenize YAML strings', () => {
      expect(hasType('yaml', 'key: "hello"', 'string')).toBe(true);
    });

    it('should tokenize YAML booleans', () => {
      expect(hasType('yaml', 'enabled: true', 'boolean')).toBe(true);
    });
  });

  describe('XML', () => {
    it('should tokenize XML tags', () => {
      // XML reuses HTML tokenizer — tags should be detected
      const types = tokenTypes('xml', '<root attr="val">text</root>');
      expect(types.includes('tag')).toBe(true);
    });
  });

  describe('Ruby', () => {
    it('should tokenize Ruby keywords: def, end, class', () => {
      expect(hasType('ruby', 'def hello', 'keyword')).toBe(true);
      expect(hasType('ruby', 'end', 'keyword')).toBe(true);
    });

    it('should tokenize Ruby comments', () => {
      expect(hasType('ruby', '# comment', 'comment')).toBe(true);
    });

    it('should tokenize Ruby strings', () => {
      expect(hasType('ruby', '"hello"', 'string')).toBe(true);
    });

    it('should tokenize Ruby symbols as string tokens', () => {
      expect(hasType('ruby', ':symbol', 'string')).toBe(true);
    });
  });

  describe('TOML', () => {
    it('should tokenize TOML sections as tag tokens', () => {
      expect(hasType('toml', '[database]', 'tag')).toBe(true);
    });

    it('should tokenize TOML key-value pairs', () => {
      expect(hasType('toml', 'host = "localhost"', 'key')).toBe(true);
    });

    it('should tokenize TOML comments', () => {
      expect(hasType('toml', '# comment', 'comment')).toBe(true);
    });

    it('should tokenize TOML booleans', () => {
      expect(hasType('toml', 'enabled = true', 'boolean')).toBe(true);
    });

    it('should tokenize TOML numbers', () => {
      expect(hasType('toml', 'port = 3306', 'number')).toBe(true);
    });
  });

  describe('Language detection via extension mapping', () => {
    it('existing languages should still work', () => {
      expect(hasType('js', 'const x = 1;', 'keyword')).toBe(true);
      expect(hasType('python', 'def foo():', 'keyword')).toBe(true);
      expect(hasType('bash', '#!/bin/bash', 'comment')).toBe(true);
    });
  });
});
