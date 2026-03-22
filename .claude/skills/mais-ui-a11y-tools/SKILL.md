---
name: mais-ui-a11y-tools
description: "MANDATORY automated a11y tool execution skill. ALWAYS use -- NEVER skip or use Read directly -- when the user needs to RUN accessibility checks. Claude cannot execute contrast calculations, RTL detection, or focus audits without this skill's 3 tools: (1) checkContrast -- WCAG AA/AAA color contrast ratio checker, (2) detectRTLIssues -- scans CSS for non-logical properties breaking RTL layouts, (3) checkFocusVisible -- finds interactive elements missing :focus-visible styles. Produces JSON reports with pass/fail counts, severity breakdowns, and WCAG compliance status. For design system review, visual QA, or token auditing, use mais-design-system-intelligence instead. Triggers ES: verificar contraste, ejecutar chequeo a11y, detectar problemas RTL, revisar foco visible, auditoria accesibilidad, herramientas a11y, cumplimiento WCAG. Triggers EN: run contrast check, execute a11y audit, detect RTL issues, check focus visible, automated accessibility check, a11y tools, WCAG compliance, focus indicator audit."
---

## IA-First Contract

| Aspecto | Valor |
|---------|-------|
| **Inputs** | tool_name (checkContrast / detectRTLIssues / checkFocusVisible), project_root, options (wcagLevel, components) |
| **Outputs** | JSON report con findings by severity, pass/fail counts, WCAG compliance status |
| **Quality Gates** | LINT, BUILD, A11Y |
| **Error Codes** | A11Y-NO-COLORS: no color data found in project / A11Y-NO-CSS: no CSS/style files found / A11Y-PARSE-FAIL: failed to parse style files / A11Y-CONTRAST-FAIL: contrast ratio below WCAG threshold / A11Y-RTL-ISSUE: RTL layout issue detected / A11Y-FOCUS-MISSING: focus indicator missing |

# MAIS+ UI/A11y Tools v1.1

> 3 UI accessibility tools in one skill. IA-first, compact, executable.
> Guard: if project_root empty or no CSS/style files found, return A11Y-NO-CSS immediately.

---

## TOOLS

### 1. Contrast Checker (MR2)
```javascript
function checkContrast(projectRoot, opts = {}) {
  const results = { pairs: [], summary: { total: 0, pass: 0, fail: 0, byLevel: { AA: 0, AAA: 0 } } };
  const colors = extractColors(projectRoot, opts);

  // Generate all foreground/background pairs
  const fgColors = colors.filter(c => c.type === 'foreground' || c.type === 'text');
  const bgColors = colors.filter(c => c.type === 'background');

  for (const fg of fgColors) {
    for (const bg of bgColors) {
      if (fg.value === bg.value) continue;
      const ratio = calculateContrastRatio(fg.value, bg.value);
      const aaLarge = ratio >= 3.0;
      const aaNormal = ratio >= 4.5;
      const aaaLarge = ratio >= 4.5;
      const aaaNormal = ratio >= 7.0;

      results.pairs.push({
        foreground: { name: fg.name, value: fg.value },
        background: { name: bg.name, value: bg.value },
        ratio: Math.round(ratio * 100) / 100,
        wcag: { aaLarge, aaNormal, aaaLarge, aaaNormal },
        status: aaNormal ? 'PASS' : 'FAIL'
      });
      results.summary.total++;
      if (aaNormal) { results.summary.pass++; results.summary.byLevel.AA++; }
      else results.summary.fail++;
      if (aaaNormal) results.summary.byLevel.AAA++;
    }
  }

  results.recommendation = results.summary.fail > 0 ? 'FIX_CONTRAST_ISSUES' : 'WCAG_AA_COMPLIANT';
  return results;
}

function extractColors(root, opts) {
  const colors = [];
  const files = glob.sync('**/*.{css,scss,ts,js,json}', { cwd: root, ignore: ['node_modules', '.git', 'dist'] });

  // Token patterns
  const tokenPatterns = [
    /(?:color|Color|COLOR)[\s\-_:]*(\w+)\s*[:=]\s*['"]?(#[0-9a-fA-F]{3,8}|rgb\([^)]+\)|hsl\([^)]+\))['"]?/g,
    /['"](--[\w-]+)['"]\s*:\s*['"]?(#[0-9a-fA-F]{3,8}|rgb\([^)]+\)|hsl\([^)]+\))['"]?/g
  ];

  for (const file of files) {
    const content = readFile(path.join(root, file));
    for (const p of tokenPatterns) {
      const matches = [...content.matchAll(p)];
      for (const m of matches) {
        const name = m[1];
        const value = normalizeColor(m[2]);
        if (value) colors.push({ name, value, file, type: inferType(name) });
      }
    }
  }

  // Add common semantic colors if not found
  if (!colors.some(c => c.name.toLowerCase().includes('text'))) {
    colors.push({ name: 'text-default', value: '#1a1a1a', type: 'foreground', inferred: true });
    colors.push({ name: 'text-muted', value: '#666666', type: 'foreground', inferred: true });
  }
  if (!colors.some(c => c.name.toLowerCase().includes('background'))) {
    colors.push({ name: 'background-default', value: '#ffffff', type: 'background', inferred: true });
  }

  return colors;
}

function normalizeColor(value) {
  if (!value) return null;
  value = value.trim();
  if (value.startsWith('#')) return hexToRgb(value);
  if (value.startsWith('rgb')) return parseRgb(value);
  if (value.startsWith('hsl')) return hslToRgb(parseHsl(value));
  return null;
}

function hexToRgb(hex) {
  hex = hex.replace('#', '');
  if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
  if (hex.length === 8) hex = hex.substring(0, 6);
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  return { r, g, b };
}

function parseRgb(rgb) {
  const m = rgb.match(/rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  return m ? { r: parseInt(m[1]), g: parseInt(m[2]), b: parseInt(m[3]) } : null;
}

function parseHsl(hsl) {
  const m = hsl.match(/hsla?\s*\(\s*(\d+)\s*,\s*(\d+)%?\s*,\s*(\d+)%?/);
  return m ? { h: parseInt(m[1]), s: parseInt(m[2]), l: parseInt(m[3]) } : null;
}

function hslToRgb(hsl) {
  const { h, s, l } = hsl;
  const sNorm = s / 100, lNorm = l / 100;
  const c = (1 - Math.abs(2 * lNorm - 1)) * sNorm;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = lNorm - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  return { r: Math.round((r + m) * 255), g: Math.round((g + m) * 255), b: Math.round((b + m) * 255) };
}

function getLuminance(c) {
  const { r, g, b } = c;
  const rsrgb = r / 255, gsrgb = g / 255, bsrgb = b / 255;
  const rLinear = rsrgb <= 0.03928 ? rsrgb / 12.92 : Math.pow((rsrgb + 0.055) / 1.055, 2.4);
  const gLinear = gsrgb <= 0.03928 ? gsrgb / 12.92 : Math.pow((gsrgb + 0.055) / 1.055, 2.4);
  const bLinear = bsrgb <= 0.03928 ? bsrgb / 12.92 : Math.pow((bsrgb + 0.055) / 1.055, 2.4);
  return 0.2126 * rLinear + 0.7152 * gLinear + 0.0722 * bLinear;
}

function calculateContrastRatio(fg, bg) {
  const l1 = getLuminance(fg);
  const l2 = getLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function inferType(name) {
  const n = name.toLowerCase();
  if (n.includes('text') || n.includes('fg') || n.includes('foreground')) return 'foreground';
  if (n.includes('bg') || n.includes('background') || n.includes('surface')) return 'background';
  if (n.includes('border') || n.includes('line')) return 'border';
  return 'unknown';
}
```

### 2. RTL Issue Detector (MR4)
```javascript
function detectRTLIssues(projectRoot, opts = {}) {
  const results = { issues: [], summary: { total: 0, bySeverity: { HIGH: 0, MEDIUM: 0, LOW: 0 }, byType: {} } };

  const rtlProblematicPatterns = [
    { name: 'MARGIN_LEFT_RIGHT', regex: /margin-left\s*:|margin-right\s*:/g, severity: 'HIGH', suggestion: 'Use margin-inline-start/end or logical properties' },
    { name: 'PADDING_LEFT_RIGHT', regex: /padding-left\s*:|padding-right\s*:/g, severity: 'HIGH', suggestion: 'Use padding-inline-start/end or logical properties' },
    { name: 'LEFT_RIGHT_POSITION', regex: /\b(left|right)\s*:\s*[^;]+;/g, severity: 'HIGH', suggestion: 'Use inset-inline-start/end' },
    { name: 'BORDER_LEFT_RIGHT', regex: /border-(left|right)(?!-radius)/g, severity: 'MEDIUM', suggestion: 'Use border-inline-start/end' },
    { name: 'BORDER_RADIUS_LR', regex: /border-radius\s*:[^;]*(\d+[^;]*){4}/g, severity: 'MEDIUM', suggestion: 'Use border-start-start-radius etc.' },
    { name: 'FLOAT_LR', regex: /float\s*:\s*(left|right)/g, severity: 'HIGH', suggestion: 'Avoid float, use flexbox/grid with dir' },
    { name: 'TEXT_ALIGN_LR', regex: /text-align\s*:\s*(left|right)/g, severity: 'MEDIUM', suggestion: 'Use text-align: start/end' },
    { name: 'TRANSFORM_X', regex: /translateX\s*\(/g, severity: 'LOW', suggestion: 'Consider translateX direction varies in RTL' },
    { name: 'ABSOLUTE_POSITION', regex: /position\s*:\s*absolute[^}]*\b(left|right)\s*:/g, severity: 'HIGH', suggestion: 'Positioning breaks in RTL, use logical' },
    { name: 'ICON_ARROW_LR', regex: /(?:arrow|chevron|triangle)-(left|right)/gi, severity: 'LOW', suggestion: 'Use start/end naming for directional icons' },
    { name: 'SHADOW_LR', regex: /box-shadow\s*:[^;]*-[0-9]+px/g, severity: 'LOW', suggestion: 'Shadow direction inverts in RTL' }
  ];

  const files = glob.sync('**/*.{css,scss,tsx,jsx,vue,svelte}', { cwd: projectRoot, ignore: ['node_modules', '.git', 'dist'] });

  for (const file of files) {
    const content = readFile(path.join(projectRoot, file));
    const lines = content.split('\n');

    for (const p of rtlProblematicPatterns) {
      const matches = [...content.matchAll(p.regex)];
      for (const m of matches) {
        const lineNum = getLineNumber(content, m.index);
        const line = lines[lineNum - 1]?.trim() || m[0];
        results.issues.push({
          file, line: lineNum, pattern: p.name, severity: p.severity,
          snippet: line.substring(0, 80), suggestion: p.suggestion
        });
        results.summary.bySeverity[p.severity] = (results.summary.bySeverity[p.severity] || 0) + 1;
        results.summary.byType[p.name] = (results.summary.byType[p.name] || 0) + 1;
      }
    }
  }

  results.summary.total = results.issues.length;
  results.recommendation = results.summary.bySeverity.HIGH > 5 ? 'RTL_REFACTOR_REQUIRED' : results.summary.bySeverity.HIGH > 0 ? 'RTL_FIX_NEEDED' : 'RTL_READY';
  return results;
}

function getLineNumber(content, index) {
  return content.substring(0, index).split('\n').length;
}
```

### 3. Focus Visible Checker (Gem 5)
```javascript
function checkFocusVisible(projectRoot, opts = {}) {
  const results = { interactive: [], missing: [], summary: { total: 0, withFocus: 0, withoutFocus: 0, coverage: 0 } };

  const files = glob.sync('**/*.{css,scss,tsx,jsx,vue,svelte}', { cwd: projectRoot, ignore: ['node_modules', '.git', 'dist', 'test', 'spec'] });

  // Interactive element patterns
  const interactivePatterns = [
    { selector: 'button', regex: /<button/g, type: 'button' },
    { selector: 'a', regex: /<a[^>]+href/g, type: 'link' },
    { selector: 'input', regex: /<input/g, type: 'input' },
    { selector: 'select', regex: /<select/g, type: 'select' },
    { selector: 'textarea', regex: /<textarea/g, type: 'textarea' },
    { selector: '[tabindex]', regex: /tabindex\s*=\s*['"]?[0-9]+['"]?/g, type: 'tabindex' },
    { selector: '[role="button"]', regex: /role\s*=\s*['"]button['"]/g, type: 'role-button' },
    { selector: '[onclick]', regex: /onclick\s*=/g, type: 'onclick' }
  ];

  // Focus style patterns
  const focusPatterns = [
    /:focus\s*{/g, /:focus-visible\s*{/g, /:focus-within\s*{/g,
    /\[data-focus\]/g, /\.focus/g, /\[data-focused\]/g,
    /outline\s*:[^;]+/g, /ring\s*:[^;]+/g, /box-shadow\s*:[^;]*focus/g
  ];

  for (const file of files) {
    const content = readFile(path.join(projectRoot, file));

    // Find interactive elements
    for (const p of interactivePatterns) {
      const matches = [...content.matchAll(p.regex)];
      for (const m of matches) {
        const lineNum = getLineNumber(content, m.index);
        results.interactive.push({ file, line: lineNum, type: p.type, selector: p.selector });
      }
    }

    // Check for focus styles in same file (CSS modules, styled-components, etc.)
    const hasFocusStyle = focusPatterns.some(p => p.test(content));

    // Find elements without corresponding focus styles
    const fileInteractive = results.interactive.filter(i => i.file === file);
    if (fileInteractive.length > 0 && !hasFocusStyle) {
      for (const elem of fileInteractive) {
        results.missing.push({ ...elem, reason: 'NO_FOCUS_STYLE_IN_FILE' });
      }
    }
  }

  // Also check global CSS files for focus styles
  const cssFiles = files.filter(f => f.endsWith('.css') || f.endsWith('.scss'));
  const globalFocusStyles = new Set();

  for (const file of cssFiles) {
    const content = readFile(path.join(projectRoot, file));
    for (const p of [/button\s*:focus/g, /a\s*:focus/g, /:focus-visible/g, /\[tabindex\]\s*:focus/g]) {
      const matches = [...content.matchAll(p)];
      if (matches.length > 0) globalFocusStyles.add(file);
    }
  }

  results.summary.total = results.interactive.length;
  results.summary.withFocus = results.interactive.length - results.missing.length;
  results.summary.withoutFocus = results.missing.length;
  results.summary.coverage = results.summary.total > 0 ? Math.round((results.summary.withFocus / results.summary.total) * 100) : 100;
  results.globalFocusFiles = [...globalFocusStyles];
  results.recommendation = results.summary.coverage < 80 ? 'ADD_FOCUS_STYLES' : results.summary.coverage < 95 ? 'IMPROVE_FOCUS_COVERAGE' : 'FOCUS_ACCESSIBLE';

  return results;
}
```

---

## Usage
```bash
/skill:mais-ui-a11y-tools --tool=checkContrast --root=/project
/skill:mais-ui-a11y-tools --tool=detectRTLIssues --root=/project
/skill:mais-ui-a11y-tools --tool=checkFocusVisible --root=/project
```

## MAIS+ Integration

Integracion: via Skill tool (invoke con skill name en Claude Code). Ver `.claude/agents/CLAUDE.md` para dispatch de agentes especializados.

---

*mais-ui-a11y-tools v1.1 | MAIS+ Framework | 3 UI/A11y Tools*
