/**
 * SyntaxHighlighter.ts — Regex-based tokenizer for 8 languages
 * Languages: JS, TS, HTML, CSS, Python, Bash, JSON, Markdown
 * Color mapping via --os-* CSS tokens
 */

export type Language = 'js' | 'ts' | 'html' | 'css' | 'python' | 'bash' | 'json' | 'markdown';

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
      case 'tag':
      case 'heading':
        return 'var(--os-text-accent)';
      case 'key':
        return 'var(--os-info)'; // info (blue-light)
      default:
        return 'var(--os-text-primary)';
    }
  }
}
