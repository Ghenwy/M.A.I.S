#!/usr/bin/env node

/**
 * @owner mais_tech_one
 * MAIS+ Snippet Quality Scorer
 * Evaluates HTML snippets on multiple quality dimensions (0-100 scale)
 *
 * Grade Scale:
 * S: 90-100 (Production ready, exceptional)
 * A: 80-89  (High quality, minor improvements)
 * B: 70-79  (Good, needs refinement)
 * C: 60-69  (Acceptable, significant gaps)
 * D: 0-59   (Poor, requires complete rework)
 */

const fs = require('fs');
const path = require('path');

// Quality weights (sum = 100)
const WEIGHTS = {
  htmlStructure: 20,    // Semantic HTML, ARIA, proper nesting
  cssCompleteness: 25,  // Complete CSS, no placeholders, proper selectors
  responsive: 15,       // Media queries, mobile-first approach
  accessibility: 15,    // ARIA labels, focus states, skip links, alt text
  selfContained: 10,    // No external dependencies, standalone
  brandAlignment: 10,   // MAIS+ tokens, proper colors
  darkMode: 3,          // Dark mode support (when applicable)
  reducedMotion: 2      // prefers-reduced-motion support
};

/**
 * @owner mais_tech_one
 * Score a single HTML snippet file
 */
function scoreSnippet(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const filename = path.basename(filePath);

  let scores = {};
  let details = {};

  // 1. HTML Structure Score (0-20)
  scores.htmlStructure = scoreHtmlStructure(content, details);

  // 2. CSS Completeness Score (0-25)
  scores.cssCompleteness = scoreCssCompleteness(content, details);

  // 3. Responsive Design Score (0-15)
  scores.responsive = scoreResponsive(content, details);

  // 4. Accessibility Score (0-15)
  scores.accessibility = scoreAccessibility(content, details);

  // 5. Self-contained Score (0-10)
  scores.selfContained = scoreSelfContained(content, details);

  // 6. Brand Alignment Score (0-10)
  scores.brandAlignment = scoreBrandAlignment(content, details);

  // 7. Dark Mode Score (0-3)
  scores.darkMode = scoreDarkMode(content, details);

  // 8. Reduced Motion Score (0-2)
  scores.reducedMotion = scoreReducedMotion(content, details);

  // Calculate weighted total
  let total = 0;
  for (const [key, weight] of Object.entries(WEIGHTS)) {
    total += (scores[key] / 100) * weight;
  }

  // Determine grade
  const grade = getGrade(total);

  return {
    file: filename,
    path: filePath,
    scores,
    total: Math.round(total),
    grade,
    details
  };
}

/**
 * @owner mais_tech_one
 * HTML Structure: Semantic elements, ARIA, proper nesting
 */
function scoreHtmlStructure(content, details) {
  let score = 0;
  const checks = {
    hasDoctype: /<!DOCTYPE html>/i.test(content),
    hasHtmlLang: /<html[^>]*lang=/i.test(content),
    hasMetaCharset: /<meta[^>]*charset=/i.test(content),
    hasMetaViewport: /<meta[^>]*viewport/i.test(content),
    hasTitle: /<title>/i.test(content),
    hasSemanticTags: /<(article|section|nav|main|aside|header|footer|figure)/i.test(content),
    hasAriaLabels: /aria-labelledby|aria-label|aria-describedby/i.test(content),
    hasRoleAttrs: /role=("(article|navigation|main|banner|contentinfo|complementary)"|'(article|navigation|main|banner|contentinfo|complementary)')/i.test(content),
    properNesting: !/<\s*\/?\s*(div|span)[^>]*>\s*<(div|span)/i.test(content), // Basic check
    hasBody: /<body>/i.test(content)
  };

  const maxScore = 100;
  const pointsPerCheck = maxScore / Object.keys(checks).length;

  for (const [key, passed] of Object.entries(checks)) {
    if (passed) score += pointsPerCheck;
  }

  details.htmlChecks = checks;
  return Math.min(100, Math.round(score));
}

/**
 * @owner mais_tech_one
 * CSS Completeness: Complete styles, no placeholders
 */
function scoreCssCompleteness(content, details) {
  let score = 0;
  const checks = {
    hasStyleTag: /<style>/i.test(content),
    hasMaisTokens: /--mais-primary|--mais-secondary|--mais-dark/i.test(content),
    hasSpacingTokens: /--spacing-(xs|sm|md|lg|xl|2xl)/i.test(content),
    hasRadiusTokens: /--radius-(sm|md|lg)/i.test(content),
    hasShadowTokens: /--shadow-(sm|md|lg)/i.test(content),
    hasComponentStyles: /<\/style>/.test(content) && content.match(/\.([a-z-]+)\s*\{/gi)?.length > 3,
    noEmptyComments: !/\/\*\s*Component styles embedded\s*\*\//i.test(content) ||
                      content.includes('}'),
    hasColorValues: /#[0-9a-fA-F]{3,6}|rgb|hsl/.test(content),
    hasLayout: /(display|flex|grid|position)\s*:/i.test(content),
    hasTypography: /(font-family|font-size|line-height|font-weight)\s*:/i.test(content),
    hasTransitions: /transition\s*:/i.test(content),
    hasHoverStates: /:hover|:focus|:active/.test(content),
    hasResponsive: /@media/.test(content),
    boxSizing: /box-sizing\s*:\s*border-box/i.test(content)
  };

  const maxScore = 100;
  const pointsPerCheck = maxScore / Object.keys(checks).length;

  for (const [key, passed] of Object.entries(checks)) {
    if (passed) score += pointsPerCheck;
  }

  details.cssChecks = checks;
  return Math.min(100, Math.round(score));
}

/**
 * @owner mais_tech_one
 * Responsive Design: Media queries, mobile approach
 */
function scoreResponsive(content, details) {
  let score = 0;
  const styleMatch = content.match(/<style>([\s\S]*?)<\/style>/i);
  const css = styleMatch ? styleMatch[1] : '';

  const checks = {
    hasMediaQuery: /@media/.test(css),
    hasMaxWidth: /max-width\s*:/.test(css),
    hasMobileBreakpoint: /@media[^{]*\(\s*max-width\s*:\s*(768|640|480)/.test(css),
    hasTabletBreakpoint: /@media[^{]*\(\s*max-width\s*:\s*(1024|968)/.test(css),
    hasFluidTypography: /clamp\(|min\(|max\(/.test(css),
    hasRelativeUnits: /(rem|em|vw|vh|%)/.test(css),
    hasFlexWrap: /flex-wrap\s*:\s*wrap/.test(css),
    hasGridColumns: /grid-template-columns/.test(css)
  };

  const maxScore = 100;
  const pointsPerCheck = maxScore / Object.keys(checks).length;

  for (const [key, passed] of Object.entries(checks)) {
    if (passed) score += pointsPerCheck;
  }

  details.responsiveChecks = checks;
  return Math.min(100, Math.round(score));
}

/**
 * @owner mais_tech_one
 * Accessibility: ARIA, focus, keyboard support
 */
function scoreAccessibility(content, details) {
  let score = 0;
  const checks = {
    hasAriaLabelledby: /aria-labelledby/i.test(content),
    hasAriaLabel: /aria-label=/i.test(content),
    hasAriaHidden: /aria-hidden=/i.test(content),
    hasAltText: /alt=/.test(content),
    hasSkipLink: /skip-link/i.test(content),
    hasFocusVisible: /:focus-visible|focus\s*:\s*visible/i.test(content),
    hasButtonAria: /<button[^>]*aria-label/i.test(content),
    hasImgAlt: /<img[^>]*alt=/i.test(content),
    hasNavRole: /role\s*=\s*["']navigation["']/i.test(content),
    hasMainRole: /role\s*=\s*["']main["']/i.test(content),
    hasLinkText: /<a[^>]*>[^<]+<\/a>/.test(content),
    hasFormLabels: /<label|aria-labelledby|aria-label/.test(content)
  };

  const maxScore = 100;
  const pointsPerCheck = maxScore / Object.keys(checks).length;

  for (const [key, passed] of Object.entries(checks)) {
    if (passed) score += pointsPerCheck;
  }

  details.a11yChecks = checks;
  return Math.min(100, Math.round(score));
}

/**
 * @owner mais_tech_one
 * Self-contained: No external dependencies
 */
function scoreSelfContained(content, details) {
  let score = 100;
  const issues = [];

  if (/<link[^>]*href=["']https?:\/\/(fonts\.googleapis\.com|cdn\.)/.test(content)) {
    score -= 10;
    issues.push('External font CDN');
  }
  if (/<script[^>]*src=["']https?:\/\/(cdn\.|cdnjs\.)/.test(content)) {
    score -= 20;
    issues.push('External script CDN');
  }
  if (/<img[^>]*src=["']https?:\/\/(?!data:)/.test(content)) {
    score -= 5;
    issues.push('External image URLs (non-data URI)');
  }
  // Data URIs and local resources are OK
  if (/src=["']data:image/.test(content)) {
    // Good - using data URIs
  }

  details.selfContainedIssues = issues;
  return Math.max(0, Math.round(score));
}

/**
 * @owner mais_tech_one
 * Brand Alignment: MAIS+ tokens and colors
 */
function scoreBrandAlignment(content, details) {
  let score = 0;
  const checks = {
    hasPrimaryColor: /#6DBE45|--mais-primary|--primary-500/.test(content),
    hasSecondaryColor: /#0E76BC|--mais-secondary|--secondary-500/.test(content),
    hasAccentColor: /#EC4899|--mais-accent|--accent-500/.test(content),
    hasDarkColor: /#212121|--mais-dark|--neutral-900/.test(content),
    hasLightColor: /#FFFFFF|--mais-light|--neutral-0/.test(content),
    hasConsistentSpacing: /--spacing-(xs|sm|md|lg|xl|2xl)/.test(content),
    hasConsistentRadius: /--radius-(sm|md|lg)/.test(content),
    hasConsistentShadow: /--shadow-(sm|md|lg)/.test(content),
    usesMaisTokens: /var\(--mais-/.test(content),
    noHardcodedColors: !/(#[0-9a-fA-F]{6}|rgb|hsl)(?![^;]*\/\*|[^;]*MAIS)/.test(content.replace(/\/\*[\s\S]*?\*\//g, '')) ||
                       /var\(--mais-/.test(content)
  };

  const maxScore = 100;
  const pointsPerCheck = maxScore / Object.keys(checks).length;

  for (const [key, passed] of Object.entries(checks)) {
    if (passed) score += pointsPerCheck;
  }

  details.brandChecks = checks;
  return Math.min(100, Math.round(score));
}

/**
 * @owner mais_tech_one
 * Dark Mode Support
 */
function scoreDarkMode(content, details) {
  const styleMatch = content.match(/<style>([\s\S]*?)<\/style>/i);
  const css = styleMatch ? styleMatch[1] : '';

  let score = 0;
  if (/@media\s*\(prefers-color-scheme:\s*dark\)/.test(css)) {
    score = 100;
    details.darkModeSupport = 'Full dark mode media query';
  } else if (/\.dark|data-theme=["']dark["']/i.test(content)) {
    score = 70;
    details.darkModeSupport = 'Dark mode class support';
  } else {
    score = 30; // Not applicable for all snippets
    details.darkModeSupport = 'Not implemented (may not be applicable)';
  }

  return score;
}

/**
 * @owner mais_tech_one
 * Reduced Motion Support
 */
function scoreReducedMotion(content, details) {
  const styleMatch = content.match(/<style>([\s\S]*?)<\/style>/i);
  const css = styleMatch ? styleMatch[1] : '';

  let score = 0;
  if (/@media\s*\(prefers-reduced-motion:\s*reduce\)/.test(css)) {
    score = 100;
    details.reducedMotionSupport = 'Full reduced motion support';
  } else if (/animation-duration\s*:\s*0\.01ms|transition-duration\s*:\s*0\.01ms/.test(css)) {
    score = 80;
    details.reducedMotionSupport = 'Basic reduced motion';
  } else {
    score = 20;
    details.reducedMotionSupport = 'Missing reduced motion support';
  }

  return score;
}

/**
 * @owner mais_tech_one
 * Convert numeric score to letter grade
 */
function getGrade(score) {
  if (score >= 90) return 'S';
  if (score >= 80) return 'A';
  if (score >= 70) return 'B';
  if (score >= 60) return 'C';
  return 'D';
}

/**
 * @owner mais_tech_one
 * Main execution
 */
function main() {
  const snippetsDir = path.join(__dirname, '../../templates/html/snippets-utilizables');
  const results = [];

  // Find all HTML files
  function findHtmlFiles(dir) {
    const files = [];
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        files.push(...findHtmlFiles(fullPath));
      } else if (entry.name.endsWith('.html')) {
        files.push(fullPath);
      }
    }
    return files;
  }

  const htmlFiles = findHtmlFiles(snippetsDir);

  console.log(`Scoring ${htmlFiles.length} snippets...\n`);

  for (const file of htmlFiles) {
    try {
      const result = scoreSnippet(file);
      results.push(result);
    } catch (error) {
      console.error(`Error scoring ${file}:`, error.message);
    }
  }

  // Sort by total score (descending)
  results.sort((a, b) => b.total - a.total);

  // Generate report
  console.log('='.repeat(80));
  console.log('MAIS+ SNIPPET QUALITY REPORT');
  console.log('='.repeat(80));
  console.log(`Total Snippets: ${results.length}`);
  console.log(`Date: ${new Date().toISOString()}`);
  console.log('='.repeat(80));
  console.log();

  // Grade distribution
  const gradeCounts = { S: 0, A: 0, B: 0, C: 0, D: 0 };
  for (const r of results) gradeCounts[r.grade]++;

  console.log('GRADE DISTRIBUTION:');
  console.log('-'.repeat(40));
  console.log(`S (90-100): ${gradeCounts.S} snippets (${Math.round(gradeCounts.S/results.length*100)}%)`);
  console.log(`A (80-89):  ${gradeCounts.A} snippets (${Math.round(gradeCounts.A/results.length*100)}%)`);
  console.log(`B (70-79):  ${gradeCounts.B} snippets (${Math.round(gradeCounts.B/results.length*100)}%)`);
  console.log(`C (60-69):  ${gradeCounts.C} snippets (${Math.round(gradeCounts.C/results.length*100)}%)`);
  console.log(`D (0-59):   ${gradeCounts.D} snippets (${Math.round(gradeCounts.D/results.length*100)}%)`);
  console.log();

  // Top 10 snippets
  console.log('TOP 10 SNIPPETS:');
  console.log('-'.repeat(80));
  console.log(`${'Rank'.padEnd(6)}${'Score'.padEnd(8)}${'Grade'.padEnd(8)}${'File'}`);
  console.log('-'.repeat(80));
  results.slice(0, 10).forEach((r, i) => {
    console.log(`${(i+1).toString().padEnd(6)}${r.total.toString().padEnd(8)}${r.grade.padEnd(8)}${r.file}`);
  });
  console.log();

  // Bottom 10 snippets
  console.log('BOTTOM 10 SNIPPETS (need improvement):');
  console.log('-'.repeat(80));
  console.log(`${'Rank'.padEnd(6)}${'Score'.padEnd(8)}${'Grade'.padEnd(8)}${'File'}`);
  console.log('-'.repeat(80));
  results.slice(-10).reverse().forEach((r, i) => {
    console.log(`${(results.length - i).toString().padEnd(6)}${r.total.toString().padEnd(8)}${r.grade.padEnd(8)}${r.file}`);
  });
  console.log();

  // Category breakdown
  console.log('CATEGORY BREAKDOWN:');
  console.log('-'.repeat(80));

  const byCategory = {};
  for (const r of results) {
    const category = path.dirname(path.relative(snippetsDir, r.path)) || 'root';
    if (!byCategory[category]) byCategory[category] = [];
    byCategory[category].push(r);
  }

  for (const [category, items] of Object.entries(byCategory)) {
    const avgScore = Math.round(items.reduce((sum, r) => sum + r.total, 0) / items.length);
    const avgGrade = getGrade(avgScore);
    console.log(`${category.padEnd(30)} ${items.length.toString().padEnd(6)} avg: ${avgScore.toString().padEnd(4)} (${avgGrade})`);
  }
  console.log();

  // Detailed output (JSON)
  const outputFile = path.join(__dirname, '../../../Framework/metrics/snippet-quality-report.json');
  const outputDir = path.dirname(outputFile);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  fs.writeFileSync(outputFile, JSON.stringify({
    timestamp: new Date().toISOString(),
    totalSnippets: results.length,
    gradeDistribution: gradeCounts,
    results: results.map(r => ({
      file: r.file,
      category: path.dirname(path.relative(snippetsDir, r.path)),
      total: r.total,
      grade: r.grade,
      scores: r.scores
    }))
  }, null, 2));

  console.log(`Detailed report saved to: ${outputFile}`);
}

if (require.main === module) {
  main();
}

module.exports = { scoreSnippet, getGrade };
