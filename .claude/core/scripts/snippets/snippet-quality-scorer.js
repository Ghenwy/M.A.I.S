/**
 * MAIS+ Snippet Quality Scorer v1.0
 * Catalogs and scores HTML snippets by quality dimensions
 *
 * Scoring System (0-100):
 * - S: 90-100 (Excellent, production-ready)
 * - A: 80-89  (Very good, minor tweaks)
 * - B: 70-79  (Good, acceptable)
 * - C: 60-69  (Acceptable, needs improvement)
 * - D: <60    (Deficient, requires rewrite)
 *
 * Quality Dimensions:
 * 1. HTML Structure (15 pts) - Semantic HTML5, proper nesting, DOCTYPE, meta tags
 * 2. Accessibility (20 pts)  - ARIA, keyboard nav, WCAG contrast, alt texts
 * 3. CSS & Tokens (15 pts)   - MAIS+ tokens, CSS variables, no duplication
 * 4. JavaScript (15 pts)     - Clean code, no external deps, performance
 * 5. Responsiveness (15 pts) - Mobile-first, breakpoints, flexible layouts
 * 6. MAIS+ Compliance (10 pts)- Brand tokens, patterns, language (ES)
 * 7. Documentation (10 pts)  - Comments, usage hints, self-contained
 *
 * Bonus: +5 for exceptional implementations
 */

const fs = require('fs');
const path = require('path');

const SNIPPETS_DIR = path.join(__dirname, '../../templates/html/snippets-utilizables');
const OUTPUT_FILE = path.join(__dirname, '../../../reports/snippets-quality-report.json');

// MAIS+ Design Tokens reference
const MAIS_TOKENS = [
  '--mais-primary', '--mais-secondary', '--mais-accent',
  '--mais-dark', '--mais-light', '--spacing-', '--radius-',
  '--shadow-', '--font-', '--color-'
];

const MAIS_COLORS = {
  primary: '#6DBE45',
  secondary: '#0E76BC',
  accent: '#EC4899',
  dark: '#212121',
  light: '#FFFFFF'
};

class SnippetQualityScorer {
  constructor(filePath) {
    this.filePath = filePath;
    this.content = '';
    this.scores = {};
    this.details = {};
    this.totalScore = 0;
    this.grade = '';
  }

  load() {
    try {
      this.content = fs.readFileSync(this.filePath, 'utf8');
      return true;
    } catch (e) {
      console.error(`Error reading ${this.filePath}: ${e.message}`);
      return false;
    }
  }

  score() {
    if (!this.content) return { score: 0, grade: 'F', details: {} };

    this.scores = {
      htmlStructure: this.scoreHTMLStructure(),
      accessibility: this.scoreAccessibility(),
      cssTokens: this.scoreCSSTokens(),
      javascript: this.scoreJavaScript(),
      responsiveness: this.scoreResponsiveness(),
      maisCompliance: this.scoreMaisCompliance(),
      documentation: this.scoreDocumentation()
    };

    // Calculate total - each score method returns {score, details}
    this.totalScore = Object.values(this.scores).reduce((sum, item) => sum + (item.score || 0), 0);

    // Bonus points
    if (this.totalScore >= 85 && this.hasExceptionalQuality()) {
      this.totalScore = Math.min(100, this.totalScore + 5);
    }

    this.grade = this.getGrade();
    return this.getResult();
  }

  scoreHTMLStructure() {
    let score = 0;
    const details = [];

    // DOCTYPE (2 pts)
    if (this.content.includes('<!DOCTYPE html>')) {
      score += 2;
      details.push('+DOCTYPE presente');
    } else {
      details.push('-DOCTYPE faltante');
    }

    // HTML lang (2 pts)
    if (this.content.match(/<html\s+lang=/)) {
      score += 2;
      details.push('+lang attribute');
    } else {
      details.push('-lang faltante');
    }

    // Meta tags (3 pts)
    const metaChecks = [
      /<meta\s+charset=/,
      /<meta\s+name=["']viewport["']/
    ];
    metaChecks.forEach(regex => {
      if (regex.test(this.content)) score += 1.5;
    });

    // Semantic HTML (4 pts)
    const semanticTags = ['<section', '<article', '<nav', '<header', '<main', '<footer', '<aside', '<figure'];
    const foundSemantic = semanticTags.filter(tag => this.content.includes(tag)).length;
    score += Math.min(4, foundSemantic);

    // Head structure (2 pts)
    if (this.content.includes('<head>') && this.content.includes('<body>')) {
      score += 2;
      details.push('+estructura head/body correcta');
    }

    // No nesting errors (2 pts)
    if (!this.hasNestingErrors()) {
      score += 2;
    }

    return { score, details };
  }

  scoreAccessibility() {
    let score = 0;
    const details = [];

    // ARIA labels (5 pts)
    const ariaPatterns = [
      /aria-label=/,
      /aria-labelledby=/,
      /aria-describedby=/,
      /role=/,
      /aria-live=/,
      /aria-atomic=/,
      /aria-modal=/,
      /aria-expanded=/,
      /aria-haspopup=/
    ];
    const foundAria = ariaPatterns.filter(p => p.test(this.content)).length;
    score += Math.min(5, foundAria);
    details.push(`+ARIA attributes: ${foundAria}`);

    // Alt texts (3 pts)
    const imgTags = (this.content.match(/<img/g) || []).length;
    const withAlt = (this.content.match(/alt=/g) || []).length;
    if (imgTags > 0) {
      score += Math.min(3, (withAlt / imgTags) * 3);
      details.push(`+alt texts: ${withAlt}/${imgTags}`);
    }

    // Button labels (2 pts)
    const buttons = (this.content.match(/<button/g) || []).length;
    const withAriaLabel = (this.content.match(/<button[^>]*aria-label=/g) || []).length;
    if (buttons > 0) {
      score += Math.min(2, (withAriaLabel / buttons) * 2);
    }

    // Form labels (3 pts)
    const inputs = (this.content.match(/<input/g) || []).length;
    const labels = (this.content.match(/<label/g) || []).length;
    const ariaLabelsForInput = (this.content.match(/aria-label=["'][^"']+["']/g) || []).length;
    if (inputs > 0) {
      const labelCoverage = (labels + ariaLabelsForInput) / inputs;
      score += Math.min(3, labelCoverage * 3);
      details.push(`+form labels: ${labels + ariaLabelsForInput}/${inputs}`);
    }

    // Focus management (3 pts)
    if (this.content.includes('tabindex') || this.content.includes('focus')) {
      score += 2;
    }
    if (this.content.includes(':focus')) {
      score += 1;
      details.push('+focus styles');
    }

    // Semantic structure (2 pts)
    if (this.content.includes('<h1') || this.content.includes('<h2') || this.content.includes('<h3')) {
      score += 1;
    }
    if (this.content.includes('role=') || this.content.includes('aria-')) {
      score += 1;
    }

    // Keyboard navigability (2 pts)
    if (this.content.includes('addEventListener') && this.content.includes('keydown')) {
      score += 2;
      details.push('+keyboard navigation');
    }

    return { score, details };
  }

  scoreCSSTokens() {
    let score = 0;
    const details = [];

    // MAIS+ tokens usage (6 pts)
    let tokenCount = 0;
    MAIS_TOKENS.forEach(token => {
      const regex = new RegExp(token, 'g');
      const matches = this.content.match(regex);
      if (matches) tokenCount += matches.length;
    });

    score += Math.min(6, (tokenCount / 5)); // At least 5 token usages for full score
    details.push(`+MAIS+ tokens: ${tokenCount}`);

    // CSS variables (3 pts)
    const varMatches = this.content.match(/var\(--[^)]+\)/g) || [];
    score += Math.min(3, varMatches.length / 3);
    details.push(`+CSS variables: ${varMatches.length}`);

    // No hardcoded colors where tokens should be used (3 pts)
    const colorRegex = /#[0-9A-Fa-f]{3,8}|rgb\(|rgba\(/g;
    const hardcodedColors = this.content.match(colorRegex) || [];
    const inStyleSection = this.content.substring(
      this.content.indexOf('<style>'),
      this.content.indexOf('</style>')
    );
    const problematicColors = hardcodedColors.filter(c =>
      !MAIS_COLORS[c] && !inStyleSection.includes('/*')
    );
    if (problematicColors.length < 5) {
      score += 3;
    } else {
      score += Math.max(0, 3 - problematicColors.length / 2);
    }

    // Responsive design with media queries (3 pts)
    const mediaQueries = (this.content.match(/@media/g) || []).length;
    score += Math.min(3, mediaQueries * 1.5);
    details.push(`+media queries: ${mediaQueries}`);

    return { score, details };
  }

  scoreJavaScript() {
    let score = 0;
    const details = [];

    const scriptMatch = this.content.match(/<script>([\s\S]*?)<\/script>/);
    if (!scriptMatch) {
      return { score: 15, details: ['+No JS needed (static component)'] };
    }

    const jsContent = scriptMatch[1];

    // No external dependencies (3 pts)
    if (!jsContent.includes('cdn.') && !jsContent.includes('http')) {
      score += 3;
      details.push('+No external deps');
    }

    // Error handling (3 pts)
    if (jsContent.includes('try') || jsContent.includes('catch') || jsContent.includes('addEventListener')) {
      score += 2;
    }
    if (jsContent.includes('console.error') || jsContent.includes('throw')) {
      score += 1;
    }

    // Clean code - functions, no eval (3 pts)
    if (jsContent.includes('function') || jsContent.includes('=>')) {
      score += 1;
    }
    if (!jsContent.includes('eval(')) {
      score += 1;
    }
    if (jsContent.includes('const') || jsContent.includes('let')) {
      score += 1;
      details.push('+Modern JS syntax');
    }

    // Performance - no heavy ops in loops (3 pts)
    if (!jsContent.includes('setInterval') || jsContent.includes('clearInterval')) {
      score += 1;
    }
    if (jsContent.includes('requestAnimationFrame')) {
      score += 1;
    }
    if (!jsContent.includes('innerHTML =') || jsContent.includes('textContent')) {
      score += 1;
    }

    // Event delegation/proper listeners (3 pts)
    if (jsContent.includes('addEventListener')) {
      score += 2;
    }
    if (jsContent.includes('querySelector')) {
      score += 1;
      details.push('+Proper DOM selection');
    }

    return { score, details };
  }

  scoreResponsiveness() {
    let score = 0;
    const details = [];

    const styleMatch = this.content.match(/<style>([\s\S]*?)<\/style>/);
    if (!styleMatch) return { score: 0, details: ['-No styles found'] };

    const cssContent = styleMatch[1];

    // Media queries (5 pts)
    const mediaQueries = (cssContent.match(/@media/g) || []).length;
    score += Math.min(5, mediaQueries * 2.5);
    details.push(`+media queries: ${mediaQueries}`);

    // Flexible units (3 pts)
    const flexibleUnits = (cssContent.match(/rem|em|%|vw|vh/g) || []).length;
    score += Math.min(3, flexibleUnits / 10);
    details.push(`+flexible units: ${flexibleUnits}`);

    // Flexbox/Grid (3 pts)
    const hasFlex = cssContent.includes('display: flex') || cssContent.includes('flex:');
    const hasGrid = cssContent.includes('display: grid') || cssContent.includes('grid-');
    if (hasFlex) score += 1.5;
    if (hasGrid) score += 1.5;
    details.push(`+Flexbox/Grid: ${hasFlex}/${hasGrid}`);

    // Mobile-first approach (2 pts)
    if (cssContent.includes('min-width')) {
      score += 1;
    }
    if (cssContent.includes('max-width') && cssContent.includes('(max-width:')) {
      score += 1;
    }

    // Viewport meta tag (2 pts)
    if (this.content.includes('viewport')) {
      score += 2;
      details.push('+viewport meta tag');
    }

    return { score, details };
  }

  scoreMaisCompliance() {
    let score = 0;
    const details = [];

    // MAIS+ color tokens (3 pts)
    const maisColors = Object.values(MAIS_COLORS);
    let foundMaisColors = 0;
    maisColors.forEach(color => {
      if (this.content.includes(color)) foundMaisColors++;
    });
    score += Math.min(3, (foundMaisColors / 2));
    details.push(`+MAIS+ colors: ${foundMaisColors}`);

    // Spanish language/text (3 pts)
    const spanishIndicators = [
      /lang=["']es["']/,
      /\b(es|ES|Español|castellano)\b/i
    ];
    if (spanishIndicators.some(p => p.test(this.content))) {
      score += 3;
      details.push('+Spanish language');
    }

    // MAIS+ naming conventions (2 pts)
    const maisNaming = this.content.match(/mais-/g) || [];
    score += Math.min(2, maisNaming.length / 3);
    details.push(`+MAIS+ naming: ${maisNaming.length}`);

    // Clean structure (2 pts)
    if (this.content.includes('/* MAIS+')) {
      score += 1;
    }
    if (this.content.includes('MAIS+')) {
      score += 1;
    }

    return { score, details };
  }

  scoreDocumentation() {
    let score = 0;
    const details = [];

    // Header comments (3 pts)
    const hasHeader = this.content.includes('<!--') &&
                     (this.content.includes('MAIS+') || this.content.includes('Snippet'));
    if (hasHeader) score += 2;

    // Usage hints/comments (3 pts)
    const comments = (this.content.match(/\/\//g) || []).length +
                    (this.content.match(/\/\*/g) || []).length;
    score += Math.min(3, comments);
    details.push(`+comments: ${comments}`);

    // Self-contained (2 pts)
    const hasStyle = this.content.includes('<style>');
    const hasScript = this.content.includes('<script>') || !this.content.includes('function(');
    if (hasStyle && hasScript) {
      score += 2;
      details.push('+Self-contained');
    }

    // Clear class naming (2 pts)
    const classes = this.content.match(/class=["'][^"']+["']/g) || [];
    const bemPattern = classes.filter(c =>
      c.match(/__|--/) || c.includes('-')
    ).length;
    if (bemPattern > classes.length / 2) {
      score += 2;
      details.push('+Consistent naming');
    }

    return { score, details };
  }

  hasNestingErrors() {
    // Basic check for common nesting issues
    const openTags = this.content.match(/<([a-z][a-z0-9]*)\b[^>]*>/gi) || [];
    const closeTags = this.content.match(/<\/([a-z][a-z0-9]*)>/gi) || [];
    return openTags.length < closeTags.length;
  }

  hasExceptionalQuality() {
    // Bonus for exceptional implementations
    return this.content.includes('aria-live') &&
           this.content.includes('@media') &&
           this.content.includes('--mais-') &&
           (this.content.match(/addEventListener/g) || []).length >= 2;
  }

  getGrade() {
    if (this.totalScore >= 90) return 'S';
    if (this.totalScore >= 80) return 'A';
    if (this.totalScore >= 70) return 'B';
    if (this.totalScore >= 60) return 'C';
    return 'D';
  }

  getResult() {
    return {
      score: Math.round(this.totalScore),
      grade: this.grade,
      breakdown: this.scores,
      path: this.filePath
    };
  }
}

function getAllSnippetFiles(dir) {
  const files = [];

  function traverse(currentPath) {
    const entries = fs.readdirSync(currentPath, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(currentPath, entry.name);

      if (entry.isDirectory()) {
        traverse(fullPath);
      } else if (entry.isFile() && entry.name.endsWith('.html')) {
        files.push(fullPath);
      }
    }
  }

  traverse(dir);
  return files;
}

function main() {
  console.log('MAIS+ Snippet Quality Scorer v1.0\n');
  console.log('Scanning snippets...\n');

  const snippetFiles = getAllSnippetFiles(SNIPPETS_DIR);
  console.log(`Found ${snippetFiles.length} snippets\n`);

  const results = [];
  const byGrade = { S: [], A: [], B: [], C: [], D: [] };
  const byCategory = {};

  snippetFiles.forEach(file => {
    const scorer = new SnippetQualityScorer(file);
    if (!scorer.load()) return;

    const result = scorer.score();
    results.push(result);

    const category = path.basename(path.dirname(file));
    if (!byCategory[category]) byCategory[category] = [];
    byCategory[category].push({ ...result, file: path.basename(file) });

    byGrade[result.grade].push({ ...result, file: path.basename(file) });
  });

  // Sort by score
  results.sort((a, b) => b.score - a.score);

  // Generate report
  const report = {
    timestamp: new Date().toISOString(),
    summary: {
      total: results.length,
      byGrade: {
        S: byGrade.S.length,
        A: byGrade.A.length,
        B: byGrade.B.length,
        C: byGrade.C.length,
        D: byGrade.D.length
      },
      averageScore: Math.round(
        results.reduce((a, b) => a + b.score, 0) / results.length
      )
    },
    byGrade,
    byCategory,
    allResults: results
  };

  // Save report
  const reportDir = path.dirname(OUTPUT_FILE);
  if (!fs.existsSync(reportDir)) {
    fs.mkdirSync(reportDir, { recursive: true });
  }

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(report, null, 2));

  // Print summary
  console.log('\n=== QUALITY REPORT ===\n');
  console.log(`Total Snippets: ${report.summary.total}`);
  console.log(`Average Score: ${report.summary.averageScore}`);
  console.log('\nGrade Distribution:');
  console.log(`  S (90-100): ${report.summary.byGrade.S} snippets`);
  console.log(`  A (80-89):  ${report.summary.byGrade.A} snippets`);
  console.log(`  B (70-79):  ${report.summary.byGrade.B} snippets`);
  console.log(`  C (60-69):  ${report.summary.byGrade.C} snippets`);
  console.log(`  D (<60):    ${report.summary.byGrade.D} snippets`);

  console.log('\n=== TOP 10 SNIPPETS ===\n');
  results.slice(0, 10).forEach((r, i) => {
    const relPath = path.relative(SNIPPETS_DIR, r.path);
    console.log(`${i + 1}. [${r.grade}] ${r.score} - ${relPath}`);
  });

  console.log('\n=== NEEDS IMPROVEMENT (D grade) ===\n');
  if (byGrade.D.length > 0) {
    byGrade.D.forEach(r => {
      const relPath = path.relative(SNIPPETS_DIR, r.path);
      console.log(`[${r.grade}] ${r.score} - ${relPath}`);
    });
  } else {
    console.log('None! All snippets meet minimum quality standards.');
  }

  console.log(`\nReport saved to: ${OUTPUT_FILE}`);

  return report;
}

if (require.main === module) {
  main();
}

module.exports = { SnippetQualityScorer, main };
