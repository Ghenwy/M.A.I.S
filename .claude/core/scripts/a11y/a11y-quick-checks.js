#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ A11y Quick Checks v1.0
 * Accessibility validation tools for mais_front_one
 *
 * Usage:
 *   node a11y-quick-checks.js --score --component "./src/Button.tsx"
 *   node a11y-quick-checks.js --autofix --violation "missing-alt"
 *   node a11y-quick-checks.js --check focus-ring --path "./src/"
 *   node a11y-quick-checks.js --check alt-text --path "./src/"
 *   node a11y-quick-checks.js --check contrast --path "./src/"
 *   node a11y-quick-checks.js --check dead-css --css "./styles.css" --html "./src/"
 *   node a11y-quick-checks.js --check aria-role --path "./src/"
 */

const fs = require('fs');
const path = require('path');

// WAI-ARIA valid roles (subset of most common)
const VALID_ARIA_ROLES = new Set([
  'alert', 'alertdialog', 'application', 'article', 'banner', 'button',
  'cell', 'checkbox', 'columnheader', 'combobox', 'complementary',
  'contentinfo', 'definition', 'dialog', 'directory', 'document',
  'feed', 'figure', 'form', 'grid', 'gridcell', 'group', 'heading',
  'img', 'link', 'list', 'listbox', 'listitem', 'log', 'main',
  'marquee', 'math', 'menu', 'menubar', 'menuitem', 'menuitemcheckbox',
  'menuitemradio', 'navigation', 'none', 'note', 'option', 'presentation',
  'progressbar', 'radio', 'radiogroup', 'region', 'row', 'rowgroup',
  'rowheader', 'scrollbar', 'search', 'searchbox', 'separator', 'slider',
  'spinbutton', 'status', 'switch', 'tab', 'table', 'tablist', 'tabpanel',
  'term', 'textbox', 'timer', 'toolbar', 'tooltip', 'tree', 'treegrid', 'treeitem'
]);

// Auto-fix templates
const AUTO_FIX_TEMPLATES = {
  'missing-alt': {
    template: '<img src="..." alt="{{DESCRIBE_IMAGE}}" />',
    suggestion: 'Add meaningful alt text describing the image purpose',
    confidence: 0.95
  },
  'missing-focus-ring': {
    template: '.element:focus { outline: 2px solid #1E90FF; outline-offset: 2px; }',
    suggestion: 'Add visible focus indicator with sufficient contrast',
    confidence: 0.90
  },
  'low-contrast': {
    template: '/* Current: {{RATIO}}:1 | Required: 4.5:1 */\ncolor: {{DARKER_COLOR}};',
    suggestion: 'Increase text color contrast to meet WCAG AA (4.5:1)',
    confidence: 0.85
  },
  'invalid-aria-role': {
    template: 'role="{{VALID_ROLE}}"',
    suggestion: 'Replace with valid WAI-ARIA role',
    confidence: 0.95
  },
  'missing-label': {
    template: '<label for="{{INPUT_ID}}">{{LABEL_TEXT}}</label>\n<input id="{{INPUT_ID}}" ... />',
    suggestion: 'Associate label with form control using for/id',
    confidence: 0.90
  },
  'empty-button': {
    template: '<button aria-label="{{ACTION_DESC}}">...</button>',
    suggestion: 'Add accessible name to button',
    confidence: 0.85
  }
};

/**
 * @owner mais_tech_one
 * Calculate WCAG contrast ratio
 */
function getLuminance(r, g, b) {
  const [rs, gs, bs] = [r, g, b].map(c => {
    c = c / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function getContrastRatio(rgb1, rgb2) {
  const l1 = getLuminance(...rgb1);
  const l2 = getLuminance(...rgb2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return ((lighter + 0.05) / (darker + 0.05)).toFixed(2);
}

function parseColor(colorStr) {
  // Simple hex parser
  const hex = colorStr.match(/#([0-9a-f]{6})/i);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  // rgb() parser
  const rgb = colorStr.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
  if (rgb) {
    return [parseInt(rgb[1]), parseInt(rgb[2]), parseInt(rgb[3])];
  }
  return null;
}

function addFocusResult(file, interactiveCount, focusCount, results) {
  if (focusCount > 0) {
    results.passed.push({ file, interactiveElements: interactiveCount, focusStyles: focusCount });
  } else {
    results.failed.push({ file, issue: 'No focus styles for interactive elements', interactiveElements: interactiveCount });
  }
}

/**
 * @owner mais_tech_one
 * Check focus ring visibility
 */
function checkFocusRing(searchPath) {
  const results = {
    passed: [],
    failed: [],
    score: 0
  };

  try {
    // Find all CSS/TSX/JSX files
    const files = findFiles(searchPath, /\.(css|scss|tsx|jsx)$/);

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');

      // Check for interactive elements without focus styles
      const interactivePatterns = [
        /<button[^>]*>/gi,
        /<a[^>]*href/gi,
        /<input[^>]*>/gi,
        /<select[^>]*>/gi,
        /<textarea[^>]*>/gi,
        /\[role="button"\]/gi
      ];

      const focusPattern = /:focus\s*\{|:focus-visible\s*\{|outline:\s*[^n]/gi;

      let interactiveCount = 0;
      let focusCount = 0;

      for (const pattern of interactivePatterns) {
        const matches = content.match(pattern) || [];
        interactiveCount += matches.length;
      }

      focusCount = (content.match(focusPattern) || []).length;

      if (interactiveCount > 0) {
        addFocusResult(file, interactiveCount, focusCount, results);
      }
    }

    const total = results.passed.length + results.failed.length;
    results.score = total > 0 ? Math.round((results.passed.length / total) * 100) : 100;

  } catch (e) {
    results.error = e.message;
  }

  console.log(JSON.stringify(results, null, 2));
}

function addAltResult(file, img, results) {
  const hasAlt = /alt\s*=\s*["'][^"']+["']/.test(img);
  const altEmpty = /alt\s*=\s*["']\s*["']/.test(img);
  const isDecorative = /role\s*=\s*["']presentation["']/.test(img) || /role\s*=\s*["']none["']/.test(img);
  if (hasAlt && !altEmpty) {
    results.passed.push({ file, element: img.substring(0, 80) + '...' });
  } else if (isDecorative && altEmpty) {
    results.passed.push({ file, element: img.substring(0, 80) + '...', note: 'Decorative image' });
  } else {
    results.failed.push({ file, element: img.substring(0, 80) + '...', issue: altEmpty ? 'Empty alt attribute' : 'Missing alt attribute' });
  }
}

/**
 * @owner mais_tech_one
 * Check alt text presence
 */
function checkAltText(searchPath) {
  const results = {
    passed: [],
    failed: [],
    score: 0
  };

  try {
    const files = findFiles(searchPath, /\.(tsx|jsx|html)$/);

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');

      // Find all img tags
      const imgPattern = /<img[^>]*>/gi;
      const imgs = content.match(imgPattern) || [];

      for (const img of imgs) {
        addAltResult(file, img, results);
      }
    }

    const total = results.passed.length + results.failed.length;
    results.score = total > 0 ? Math.round((results.passed.length / total) * 100) : 100;

  } catch (e) {
    results.error = e.message;
  }

  console.log(JSON.stringify(results, null, 2));
}

function addContrastPair(file, colors, bgs, i, colorPairs) {
  const fgColor = parseColor(colors[i]);
  const bgColor = parseColor(bgs[i]);
  if (fgColor && bgColor) {
    const ratio = parseFloat(getContrastRatio(fgColor, bgColor));
    colorPairs.push({ file, foreground: colors[i], background: bgs[i], ratio, passes: ratio >= 4.5 });
  }
}

/**
 * @owner mais_tech_one
 * Check color contrast (top 10 combinations)
 */
function checkContrast(searchPath) {
  const results = {
    passed: [],
    failed: [],
    score: 0
  };

  try {
    const files = findFiles(searchPath, /\.(css|scss|tsx|jsx)$/);
    const colorPairs = [];

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');

      // Extract color and background-color pairs (simplified)
      const colorMatch = content.match(/color:\s*([^;]+);/gi) || [];
      const bgMatch = content.match(/background(?:-color)?:\s*([^;]+);/gi) || [];

      // Pair them up (simplified - real impl would need AST)
      const colors = colorMatch.map(c => c.replace(/color:\s*/, '').replace(';', '').trim());
      const bgs = bgMatch.map(b => b.replace(/background(?:-color)?:\s*/, '').replace(';', '').trim());

      for (let i = 0; i < Math.min(colors.length, bgs.length); i++) {
        addContrastPair(file, colors, bgs, i, colorPairs);
      }
    }

    // Top 10 most common combinations
    const topPairs = colorPairs.slice(0, 10);

    for (const pair of topPairs) {
      if (pair.passes) {
        results.passed.push(pair);
      } else {
        results.failed.push(pair);
      }
    }

    const total = results.passed.length + results.failed.length;
    results.score = total > 0 ? Math.round((results.passed.length / total) * 100) : 100;

  } catch (e) {
    results.error = e.message;
  }

  console.log(JSON.stringify(results, null, 2));
}

/**
 * @owner mais_tech_one
 * Check for dead CSS
 */
function checkDeadCSS(cssPath, htmlPath) {
  const results = {
    used: [],
    unused: [],
    score: 0
  };

  try {
    const cssContent = fs.readFileSync(cssPath, 'utf8');

    // Extract CSS selectors (simplified)
    const selectorPattern = /([.#]?[\w-]+)\s*\{/g;
    const selectors = new Set();
    let match;

    while ((match = selectorPattern.exec(cssContent)) !== null) {
      if (match[1].length > 1 && !match[1].startsWith('@')) {
        selectors.add(match[1]);
      }
    }

    // Find HTML/JSX files
    const htmlFiles = findFiles(htmlPath, /\.(html|tsx|jsx)$/);
    let allHtml = '';

    for (const file of htmlFiles) {
      allHtml += fs.readFileSync(file, 'utf8') + ' ';
    }

    // Check each selector
    for (const selector of selectors) {
      const pattern = new RegExp(`class=["'][^"']*\\b${selector.replace(/[.#]/, '')}\\b[^"']*["']|id=["']${selector.replace('#', '')}["']`, 'i');

      if (pattern.test(allHtml) || allHtml.includes(selector.replace(/[.#]/, ''))) {
        results.used.push(selector);
      } else {
        results.unused.push(selector);
      }
    }

    const total = results.used.length + results.unused.length;
    results.score = total > 0 ? Math.round((results.used.length / total) * 100) : 100;

  } catch (e) {
    results.error = e.message;
  }

  console.log(JSON.stringify(results, null, 2));
}

function addRoleResult(file, role, results) {
  if (VALID_ARIA_ROLES.has(role)) {
    results.passed.push({ file, role });
  } else {
    const suggestions = [...VALID_ARIA_ROLES].filter(r =>
      r.includes(role.substring(0, 3)) || role.includes(r.substring(0, 3))
    ).slice(0, 3);
    results.failed.push({ file, role, issue: 'Invalid ARIA role', suggestions });
  }
}

/**
 * @owner mais_tech_one
 * Check ARIA role validity
 */
function checkAriaRole(searchPath) {
  const results = {
    passed: [],
    failed: [],
    score: 0
  };

  try {
    const files = findFiles(searchPath, /\.(tsx|jsx|html)$/);

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');

      // Find all role attributes
      const rolePattern = /role\s*=\s*["']([^"']+)["']/gi;
      let match;

      while ((match = rolePattern.exec(content)) !== null) {
        addRoleResult(file, match[1].toLowerCase(), results);
      }
    }

    const total = results.passed.length + results.failed.length;
    results.score = total > 0 ? Math.round((results.passed.length / total) * 100) : 100;

  } catch (e) {
    results.error = e.message;
  }

  console.log(JSON.stringify(results, null, 2));
}

/**
 * @owner mais_tech_one
 * Calculate component accessibility score
 */
function calculateScore(componentPath) {
  const results = {
    component: componentPath,
    score: 0,
    categories: {
      focus: { score: 0, issues: [] },
      contrast: { score: 0, issues: [] },
      aria: { score: 0, issues: [] },
      semantics: { score: 0, issues: [] }
    },
    totalIssues: 0
  };

  try {
    const content = fs.readFileSync(componentPath, 'utf8');

    // Focus check
    const hasInteractive = /<button|<a|<input|<select|<textarea/.test(content);
    const hasFocusStyle = /:focus|:focus-visible|outline/.test(content);
    if (hasInteractive) {
      results.categories.focus.score = hasFocusStyle ? 100 : 0;
      if (!hasFocusStyle) {
        results.categories.focus.issues.push('Missing focus styles for interactive elements');
      }
    } else {
      results.categories.focus.score = 100; // N/A
    }

    // ARIA check
    const rolePattern = /role\s*=\s*["']([^"']+)["']/gi;
    let roleMatch;
    let ariaScore = 100;
    while ((roleMatch = rolePattern.exec(content)) !== null) {
      if (!VALID_ARIA_ROLES.has(roleMatch[1].toLowerCase())) {
        ariaScore -= 25;
        results.categories.aria.issues.push(`Invalid role: ${roleMatch[1]}`);
      }
    }
    results.categories.aria.score = Math.max(0, ariaScore);

    // Semantics check
    let semScore = 100;
    const hasAltLessImg = /<img(?![^>]*alt=)/.test(content);
    if (hasAltLessImg) {
      semScore -= 20;
      results.categories.semantics.issues.push('Image missing alt attribute');
    }
    const hasEmptyButton = /<button[^>]*>\s*<\/button>/.test(content);
    if (hasEmptyButton) {
      semScore -= 15;
      results.categories.semantics.issues.push('Empty button element');
    }
    results.categories.semantics.score = Math.max(0, semScore);

    // Calculate total score
    const weights = { focus: 0.3, contrast: 0.25, aria: 0.25, semantics: 0.2 };
    results.score = Math.round(
      results.categories.focus.score * weights.focus +
      results.categories.contrast.score * weights.contrast +
      results.categories.aria.score * weights.aria +
      results.categories.semantics.score * weights.semantics
    );

    results.totalIssues = Object.values(results.categories).reduce(
      (sum, cat) => sum + cat.issues.length, 0
    );

  } catch (e) {
    results.error = e.message;
  }

  console.log(JSON.stringify(results, null, 2));
}

/**
 * @owner mais_tech_one
 * Generate auto-fix suggestion
 */
function generateAutoFix(violationType, context = {}) {
  const result = {
    violation: violationType,
    fix: null,
    confidence: 0,
    suggestion: null
  };

  const template = AUTO_FIX_TEMPLATES[violationType];

  if (template) {
    result.fix = template.template;
    result.confidence = template.confidence;
    result.suggestion = template.suggestion;

    // Context-based customization
    if (context.element) {
      result.fix = result.fix.replace('{{ELEMENT}}', context.element);
    }
  } else {
    result.suggestion = 'No auto-fix available for this violation type';
    result.confidence = 0;
  }

  console.log(JSON.stringify(result, null, 2));
}

/**
 * @owner mais_tech_one
 * Helper: Find files recursively
 */
function findFiles(dir, pattern) {
  const results = [];

  if (!fs.existsSync(dir)) {
    return results;
  }

  const items = fs.readdirSync(dir);

  for (const item of items) {
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
      results.push(...findFiles(fullPath, pattern));
    } else if (pattern.test(item)) {
      results.push(fullPath);
    }
  }

  return results;
}

// CLI
const args = process.argv.slice(2);

if (args.length === 0 || args.includes('--help')) {
  console.log(`
MAIS+ A11y Quick Checks

Usage:
  --score --component "PATH"              Calculate WCAG score for component
  --autofix --violation "TYPE"            Generate fix suggestion
  --check focus-ring --path "PATH"        Check focus ring visibility
  --check alt-text --path "PATH"          Check alt text presence
  --check contrast --path "PATH"          Quick contrast check
  --check dead-css --css "FILE" --html "PATH"  Find unused CSS
  --check aria-role --path "PATH"         Validate ARIA roles

Violation types for --autofix:
  missing-alt, missing-focus-ring, low-contrast, invalid-aria-role,
  missing-label, empty-button
`);
  process.exit(0);
}

if (args.includes('--score')) {
  const idx = args.indexOf('--component');
  if (idx !== -1 && args[idx + 1]) {
    calculateScore(args[idx + 1]);
  } else {
    console.error(JSON.stringify({ error: '--component path required' }));
    process.exit(1);
  }
} else if (args.includes('--autofix')) {
  const idx = args.indexOf('--violation');
  if (idx !== -1 && args[idx + 1]) {
    generateAutoFix(args[idx + 1]);
  } else {
    console.error(JSON.stringify({ error: '--violation type required' }));
    process.exit(1);
  }
} else if (args.includes('--check')) {
  const checkIdx = args.indexOf('--check');
  const checkType = args[checkIdx + 1];
  const pathIdx = args.indexOf('--path');
  const searchPath = pathIdx !== -1 ? args[pathIdx + 1] : '.';

  switch (checkType) {
    case 'focus-ring':
      checkFocusRing(searchPath);
      break;
    case 'alt-text':
      checkAltText(searchPath);
      break;
    case 'contrast':
      checkContrast(searchPath);
      break;
    case 'dead-css':
      const cssIdx = args.indexOf('--css');
      const htmlIdx = args.indexOf('--html');
      if (cssIdx !== -1 && htmlIdx !== -1) {
        checkDeadCSS(args[cssIdx + 1], args[htmlIdx + 1]);
      } else {
        console.error(JSON.stringify({ error: '--css and --html paths required for dead-css check' }));
        process.exit(1);
      }
      break;
    case 'aria-role':
      checkAriaRole(searchPath);
      break;
    default:
      console.error(JSON.stringify({ error: `Unknown check type: ${checkType}` }));
      process.exit(1);
  }
}
