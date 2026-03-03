/**
 * SyntaxHighlighter.ts — Regex-based tokenizer for 18 languages
 * Original 8: JS, TS, HTML, CSS, Python, Bash, JSON, Markdown
 * Added 10: Go, Rust, Java, C, SQL, YAML, XML, Ruby, PHP, TOML
 * Color mapping via --os-* CSS tokens
 */

export type Language =
  | 'js' | 'ts' | 'html' | 'css' | 'python' | 'bash' | 'json' | 'markdown'
  | 'go' | 'rust' | 'java' | 'c' | 'sql' | 'yaml' | 'xml' | 'ruby' | 'php' | 'toml';

export interface Token {
  type: string;
  value: string;
  lineNo: number;
  colStart: number;
}

export class SyntaxHighlighter {
  private language: Language;

  constructor(language: Language = 'js') {
    this.language = language;
  }

  setLanguage(language: Language): void {
    this.language = language;
  }

  tokenize(code: string): Token[] {
    const tokens: Token[] = [];
    const lines = code.split('\n');

    lines.forEach((line, lineIdx) => {
      const lineTokens = this.tokenizeLine(line, lineIdx);
      tokens.push(...lineTokens);
    });

    return tokens;
  }

  private tokenizeLine(line: string, lineNo: number): Token[] {
    switch (this.language) {
      case 'js':
      case 'ts':
        return this.tokenizeJSTS(line, lineNo);
      case 'html':
        return this.tokenizeHTML(line, lineNo);
      case 'css':
        return this.tokenizeCSS(line, lineNo);
      case 'python':
        return this.tokenizePython(line, lineNo);
      case 'bash':
        return this.tokenizeBash(line, lineNo);
      case 'json':
        return this.tokenizeJSON(line, lineNo);
      case 'markdown':
        return this.tokenizeMarkdown(line, lineNo);
      case 'go':
      case 'rust':
      case 'java':
      case 'c':
      case 'php':
        return this.tokenizeCFamily(line, lineNo, this.language);
      case 'sql':
        return this.tokenizeSQL(line, lineNo);
      case 'yaml':
        return this.tokenizeYAML(line, lineNo);
      case 'xml':
        return this.tokenizeHTML(line, lineNo);
      case 'ruby':
        return this.tokenizeRuby(line, lineNo);
      case 'toml':
        return this.tokenizeTOML(line, lineNo);
      default:
        return [{ type: 'text', value: line, lineNo, colStart: 0 }];
    }
  }

  private tokenizeJSTS(line: string, lineNo: number): Token[] {
    const tokens: Token[] = [];
    let i = 0;

    while (i < line.length) {
      const char = line[i];

      // Comments
      if (char === '/' && line[i + 1] === '/') {
        tokens.push({
          type: 'comment',
          value: line.slice(i),
          lineNo,
          colStart: i,
        });
        break;
      }

      // Strings (single/double/template)
      if (char === '"' || char === "'" || char === '`') {
        const closeIdx = line.indexOf(char, i + 1);
        const endIdx = closeIdx !== -1 ? closeIdx : line.length;
        tokens.push({
          type: 'string',
          value: line.slice(i, endIdx + 1),
          lineNo,
          colStart: i,
        });
        i = endIdx + 1;
        continue;
      }

      // Keywords
      const keywordMatch = line.slice(i).match(/^(const|let|var|function|return|if|else|for|while|class|import|export|async|await)\b/);
      if (keywordMatch) {
        tokens.push({
          type: 'keyword',
          value: keywordMatch[0],
          lineNo,
          colStart: i,
        });
        i += keywordMatch[0].length;
        continue;
      }

      // Numbers
      if (/\d/.test(char)) {
        const numMatch = line.slice(i).match(/^\d+\.?\d*/);
        if (numMatch) {
          tokens.push({
            type: 'number',
            value: numMatch[0],
            lineNo,
            colStart: i,
          });
          i += numMatch[0].length;
          continue;
        }
      }

      i++;
    }

    return tokens.length > 0
      ? tokens
      : [{ type: 'text', value: line, lineNo, colStart: 0 }];
  }

  private tokenizeHTML(line: string, lineNo: number): Token[] {
    const tokens: Token[] = [];

    if (line.includes('<!--')) {
      const commentEnd = line.indexOf('-->');
      tokens.push({
        type: 'comment',
        value: line.slice(line.indexOf('<!--'), commentEnd + 3),
        lineNo,
        colStart: line.indexOf('<!--'),
      });
    }

    const tagMatch = line.match(/<\/?[a-z][a-z0-9-]*\b[^>]*>/gi);
    if (tagMatch) {
      tagMatch.forEach((tag) => {
        const idx = line.indexOf(tag);
        tokens.push({
          type: 'tag',
          value: tag,
          lineNo,
          colStart: idx,
        });
      });
    }

    const stringMatch = line.match(/(['"]).*?\1/g);
    if (stringMatch) {
      stringMatch.forEach((str) => {
        const idx = line.indexOf(str);
        tokens.push({
          type: 'string',
          value: str,
          lineNo,
          colStart: idx,
        });
      });
    }

    return tokens.length > 0
      ? tokens
      : [{ type: 'text', value: line, lineNo, colStart: 0 }];
  }

  private tokenizeCSS(line: string, lineNo: number): Token[] {
    const tokens: Token[] = [];

    if (line.includes('/*')) {
      const commentEnd = line.indexOf('*/');
      tokens.push({
        type: 'comment',
        value: line.slice(line.indexOf('/*'), commentEnd + 2),
        lineNo,
        colStart: line.indexOf('/*'),
      });
    }

    const selectorMatch = line.match(/^[^{]*/);
    if (selectorMatch && selectorMatch[0].trim()) {
      tokens.push({
        type: 'selector',
        value: selectorMatch[0].trim(),
        lineNo,
        colStart: 0,
      });
    }

    const propertyMatch = line.match(/([a-z-]+)\s*:\s*([^;]+)/gi);
    if (propertyMatch) {
      propertyMatch.forEach((prop) => {
        const idx = line.indexOf(prop);
        tokens.push({
          type: 'property',
          value: prop,
          lineNo,
          colStart: idx,
        });
      });
    }

    return tokens.length > 0
      ? tokens
      : [{ type: 'text', value: line, lineNo, colStart: 0 }];
  }

  private tokenizePython(line: string, lineNo: number): Token[] {
    const tokens: Token[] = [];

    // Comments
    if (line.includes('#')) {
      tokens.push({
        type: 'comment',
        value: line.slice(line.indexOf('#')),
        lineNo,
        colStart: line.indexOf('#'),
      });
    }

    // Keywords
    const keywordMatch = line.match(/\b(def|class|if|else|for|while|import|return|async|await|lambda)\b/g);
    if (keywordMatch) {
      keywordMatch.forEach((kw) => {
        const idx = line.indexOf(kw);
        tokens.push({
          type: 'keyword',
          value: kw,
          lineNo,
          colStart: idx,
        });
      });
    }

    // Strings
    const stringMatch = line.match(/(['"]).*?\1/g);
    if (stringMatch) {
      stringMatch.forEach((str) => {
        const idx = line.indexOf(str);
        tokens.push({
          type: 'string',
          value: str,
          lineNo,
          colStart: idx,
        });
      });
    }

    return tokens.length > 0
      ? tokens
      : [{ type: 'text', value: line, lineNo, colStart: 0 }];
  }

  private tokenizeBash(line: string, lineNo: number): Token[] {
    const tokens: Token[] = [];

    // Comments
    if (line.trim().startsWith('#')) {
      tokens.push({
        type: 'comment',
        value: line,
        lineNo,
        colStart: 0,
      });
      return tokens;
    }

    // Variables
    const varMatch = line.match(/\$[A-Za-z_]\w*/g);
    if (varMatch) {
      varMatch.forEach((vr) => {
        const idx = line.indexOf(vr);
        tokens.push({
          type: 'variable',
          value: vr,
          lineNo,
          colStart: idx,
        });
      });
    }

    // Strings
    const stringMatch = line.match(/(['"`]).*?\1/g);
    if (stringMatch) {
      stringMatch.forEach((str) => {
        const idx = line.indexOf(str);
        tokens.push({
          type: 'string',
          value: str,
          lineNo,
          colStart: idx,
        });
      });
    }

    return tokens.length > 0
      ? tokens
      : [{ type: 'text', value: line, lineNo, colStart: 0 }];
  }

  private tokenizeJSON(line: string, lineNo: number): Token[] {
    const tokens: Token[] = [];

    // Keys (quoted strings followed by colon)
    const keyMatch = line.match(/"[^"]+"\s*:/);
    if (keyMatch) {
      tokens.push({
        type: 'key',
        value: keyMatch[0],
        lineNo,
        colStart: line.indexOf(keyMatch[0]),
      });
    }

    // String values
    const stringMatch = line.match(/:\s*"[^"]*"/);
    if (stringMatch) {
      tokens.push({
        type: 'string',
        value: stringMatch[0],
        lineNo,
        colStart: line.indexOf(stringMatch[0]),
      });
    }

    // Numbers
    const numberMatch = line.match(/:\s*(\d+\.?\d*)/);
    if (numberMatch) {
      tokens.push({
        type: 'number',
        value: numberMatch[1],
        lineNo,
        colStart: line.indexOf(numberMatch[1]),
      });
    }

    return tokens.length > 0
      ? tokens
      : [{ type: 'text', value: line, lineNo, colStart: 0 }];
  }

  private tokenizeMarkdown(line: string, lineNo: number): Token[] {
    const tokens: Token[] = [];

    // Headers
    if (line.match(/^#+\s/)) {
      tokens.push({
        type: 'heading',
        value: line,
        lineNo,
        colStart: 0,
      });
      return tokens;
    }

    // Bold/italic
    const boldMatch = line.match(/\*\*.*?\*\*|\*\*[^*]+\*\*/g);
    if (boldMatch) {
      boldMatch.forEach((bold) => {
        const idx = line.indexOf(bold);
        tokens.push({
          type: 'bold',
          value: bold,
          lineNo,
          colStart: idx,
        });
      });
    }

    // Code blocks
    const codeMatch = line.match(/`[^`]+`/g);
    if (codeMatch) {
      codeMatch.forEach((code) => {
        const idx = line.indexOf(code);
        tokens.push({
          type: 'code',
          value: code,
          lineNo,
          colStart: idx,
        });
      });
    }

    return tokens.length > 0
      ? tokens
      : [{ type: 'text', value: line, lineNo, colStart: 0 }];
  }

  // --- C-family keyword sets ---
  private static CFAMILY_KW: Partial<Record<Language, Set<string>>> = {
    go: new Set(['func','package','import','return','if','else','for','range','defer','go','chan','select','switch','case','var','const','type','struct','interface','map','make','nil','true','false']),
    rust: new Set(['fn','let','mut','pub','impl','struct','enum','match','if','else','for','loop','while','return','use','mod','crate','self','Self','trait','where','async','await','move','ref','true','false','None','Some']),
    java: new Set(['class','public','private','protected','static','void','int','boolean','String','return','if','else','for','while','new','import','package','extends','implements','interface','abstract','final','try','catch','throw','throws']),
    c: new Set(['int','void','char','float','double','long','short','unsigned','struct','typedef','enum','union','return','if','else','for','while','do','switch','case','break','continue','sizeof','static','const','extern','volatile','NULL']),
    php: new Set(['function','class','public','private','protected','static','return','if','else','for','while','foreach','echo','namespace','use','new','try','catch','throw','abstract','interface','extends','implements','var','const','true','false','null']),
  };

  private tokenizeCFamily(line: string, lineNo: number, lang: Language): Token[] {
    const tokens: Token[] = [];
    const kw = SyntaxHighlighter.CFAMILY_KW[lang];
    let i = 0;

    while (i < line.length) {
      const ch = line[i];
      // Line comments
      if (ch === '/' && line[i + 1] === '/') {
        tokens.push({ type: 'comment', value: line.slice(i), lineNo, colStart: i });
        break;
      }
      // C preprocessor directives
      if (lang === 'c' && ch === '#') {
        tokens.push({ type: 'preprocessor', value: line.slice(i), lineNo, colStart: i });
        break;
      }
      // PHP opening tag
      if (lang === 'php' && ch === '<' && line.slice(i, i + 5) === '<?php') {
        tokens.push({ type: 'preprocessor', value: '<?php', lineNo, colStart: i });
        i += 5;
        continue;
      }
      // PHP hash comments
      if (lang === 'php' && ch === '#') {
        tokens.push({ type: 'comment', value: line.slice(i), lineNo, colStart: i });
        break;
      }
      // Strings
      if (ch === '"' || ch === "'" || ch === '`') {
        const closeIdx = line.indexOf(ch, i + 1);
        const endIdx = closeIdx !== -1 ? closeIdx : line.length;
        tokens.push({ type: 'string', value: line.slice(i, endIdx + 1), lineNo, colStart: i });
        i = endIdx + 1;
        continue;
      }
      // Keywords / identifiers
      if (/[a-zA-Z_]/.test(ch)) {
        const m = line.slice(i).match(/^[a-zA-Z_]\w*/);
        if (m) {
          const word = m[0];
          const type = kw?.has(word) ? 'keyword' : 'text';
          if (type === 'keyword') {
            tokens.push({ type, value: word, lineNo, colStart: i });
          }
          i += word.length;
          continue;
        }
      }
      // Numbers
      if (/\d/.test(ch)) {
        const nm = line.slice(i).match(/^\d+\.?\d*/);
        if (nm) {
          tokens.push({ type: 'number', value: nm[0], lineNo, colStart: i });
          i += nm[0].length;
          continue;
        }
      }
      i++;
    }
    return tokens.length > 0 ? tokens : [{ type: 'text', value: line, lineNo, colStart: 0 }];
  }

  private tokenizeSQL(line: string, lineNo: number): Token[] {
    const tokens: Token[] = [];
    // Line comments
    if (line.trimStart().startsWith('--')) {
      return [{ type: 'comment', value: line, lineNo, colStart: 0 }];
    }
    // Keywords (case insensitive)
    const sqlKw = /\b(SELECT|FROM|WHERE|INSERT|INTO|UPDATE|SET|DELETE|CREATE|ALTER|DROP|TABLE|INDEX|JOIN|LEFT|RIGHT|INNER|OUTER|ON|AND|OR|NOT|IN|IS|NULL|AS|ORDER|BY|GROUP|HAVING|LIMIT|OFFSET|UNION|VALUES|PRIMARY|KEY|FOREIGN|REFERENCES|DISTINCT|COUNT|SUM|AVG|MIN|MAX|BETWEEN|LIKE|EXISTS|CASE|WHEN|THEN|ELSE|END|BEGIN|COMMIT|ROLLBACK)\b/gi;
    let m: RegExpExecArray | null;
    while ((m = sqlKw.exec(line)) !== null) {
      tokens.push({ type: 'keyword', value: m[0], lineNo, colStart: m.index });
    }
    // Strings
    const strMatch = line.match(/('[^']*')/g);
    if (strMatch) {
      strMatch.forEach(s => {
        tokens.push({ type: 'string', value: s, lineNo, colStart: line.indexOf(s) });
      });
    }
    // Numbers
    const numMatch = line.match(/\b\d+\.?\d*\b/g);
    if (numMatch) {
      numMatch.forEach(n => {
        tokens.push({ type: 'number', value: n, lineNo, colStart: line.indexOf(n) });
      });
    }
    return tokens.length > 0 ? tokens : [{ type: 'text', value: line, lineNo, colStart: 0 }];
  }

  private tokenizeYAML(line: string, lineNo: number): Token[] {
    const tokens: Token[] = [];
    // Comments
    const commentIdx = line.indexOf('#');
    if (commentIdx !== -1 && (commentIdx === 0 || line[commentIdx - 1] === ' ')) {
      tokens.push({ type: 'comment', value: line.slice(commentIdx), lineNo, colStart: commentIdx });
    }
    // Key: value pairs
    const kvMatch = line.match(/^(\s*[\w.-]+)\s*:/);
    if (kvMatch) {
      tokens.push({ type: 'key', value: kvMatch[1], lineNo, colStart: 0 });
    }
    // Strings
    const strMatch = line.match(/(['"]).*?\1/g);
    if (strMatch) {
      strMatch.forEach(s => {
        tokens.push({ type: 'string', value: s, lineNo, colStart: line.indexOf(s) });
      });
    }
    // Booleans and null
    const boolMatch = line.match(/\b(true|false|null|yes|no)\b/gi);
    if (boolMatch) {
      boolMatch.forEach(b => {
        tokens.push({ type: 'boolean', value: b, lineNo, colStart: line.indexOf(b) });
      });
    }
    return tokens.length > 0 ? tokens : [{ type: 'text', value: line, lineNo, colStart: 0 }];
  }

  private tokenizeRuby(line: string, lineNo: number): Token[] {
    const tokens: Token[] = [];
    // Comments
    if (line.trimStart().startsWith('#')) {
      return [{ type: 'comment', value: line, lineNo, colStart: 0 }];
    }
    // Keywords
    const kwMatch = line.match(/\b(def|end|class|module|if|elsif|else|unless|while|until|for|do|begin|rescue|ensure|return|yield|require|require_relative|include|extend|attr_accessor|attr_reader|attr_writer|self|super|nil|true|false|puts|print)\b/g);
    if (kwMatch) {
      kwMatch.forEach(kw => {
        tokens.push({ type: 'keyword', value: kw, lineNo, colStart: line.indexOf(kw) });
      });
    }
    // Strings
    const strMatch = line.match(/(['"]).*?\1/g);
    if (strMatch) {
      strMatch.forEach(s => {
        tokens.push({ type: 'string', value: s, lineNo, colStart: line.indexOf(s) });
      });
    }
    // Symbols
    const symMatch = line.match(/:[a-zA-Z_]\w*/g);
    if (symMatch) {
      symMatch.forEach(sym => {
        tokens.push({ type: 'string', value: sym, lineNo, colStart: line.indexOf(sym) });
      });
    }
    return tokens.length > 0 ? tokens : [{ type: 'text', value: line, lineNo, colStart: 0 }];
  }

  private tokenizeTOML(line: string, lineNo: number): Token[] {
    const tokens: Token[] = [];
    // Comments
    if (line.trimStart().startsWith('#')) {
      return [{ type: 'comment', value: line, lineNo, colStart: 0 }];
    }
    // Section headers [section] or [[array]]
    const secMatch = line.match(/^\s*(\[{1,2}[^\]]+\]{1,2})/);
    if (secMatch) {
      tokens.push({ type: 'tag', value: secMatch[1], lineNo, colStart: line.indexOf(secMatch[1]) });
    }
    // Key = value
    const kvMatch = line.match(/^(\s*[\w.-]+)\s*=/);
    if (kvMatch) {
      tokens.push({ type: 'key', value: kvMatch[1], lineNo, colStart: 0 });
    }
    // Strings
    const strMatch = line.match(/(["']).*?\1/g);
    if (strMatch) {
      strMatch.forEach(s => {
        tokens.push({ type: 'string', value: s, lineNo, colStart: line.indexOf(s) });
      });
    }
    // Booleans
    const boolMatch = line.match(/\b(true|false)\b/g);
    if (boolMatch) {
      boolMatch.forEach(b => {
        tokens.push({ type: 'boolean', value: b, lineNo, colStart: line.indexOf(b) });
      });
    }
    // Numbers
    const numMatch = line.match(/\b\d+\.?\d*\b/g);
    if (numMatch) {
      numMatch.forEach(n => {
        tokens.push({ type: 'number', value: n, lineNo, colStart: line.indexOf(n) });
      });
    }
    return tokens.length > 0 ? tokens : [{ type: 'text', value: line, lineNo, colStart: 0 }];
  }

  getTokenColor(tokenType: string): string {
    switch (tokenType) {
      case 'keyword':
        return 'var(--os-text-accent)'; // --os-accent (blue)
      case 'string':
        return 'var(--os-success)'; // success (green)
      case 'comment':
        return 'var(--os-text-muted)'; // muted
      case 'number':
        return 'var(--os-warning)'; // warning (orange)
      case 'boolean':
        return 'var(--os-warning)';
      case 'preprocessor':
        return 'var(--os-info)';
      case 'tag':
      case 'heading':
        return 'var(--os-text-accent)';
      case 'key':
        return 'var(--os-info)';
      default:
        return 'var(--os-text-primary)';
    }
  }
}
