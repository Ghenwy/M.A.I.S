#!/usr/bin/env node
/**
 * HTML Template Quality Analyzer v1.0
 * Analyzes 314 templates for quality, uniqueness, and duplicates
 *
 * Output:
 * - QUALITY-REPORT.md
 * - CURATED-LIST.md
 * - DUPLICATES-REMOVED.json
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const TEMPLATES_DIR = path.join(__dirname, '..');
const OUTPUT_DIR = __dirname;

// Quality criteria weights
const WEIGHTS = {
  semantic: 0.20,      // Semantic HTML structure
  accessibility: 0.20, // ARIA, alt tags, focus states
  brandbook: 0.15,     // MAIS+ tokens, typography
  codeQuality: 0.15,   // Clean code, organization
  features: 0.15,      // Unique features, components
  darkMode: 0.15       // Dark mode implementation
};

// Category structure for analysis
const CATEGORIES = {
  'mid/booking': { priority: 1, name: 'Booking' },
  'mid/saas': { priority: 1, name: 'SaaS' },
  'mid/portfolio': { priority: 1, name: 'Portfolio' },
  'mid/ecommerce': { priority: 1, name: 'E-commerce' },
  'mid/blog': { priority: 1, name: 'Blog' },
  'mid/corporate': { priority: 2, name: 'Corporate' },
  'mid/community': { priority: 2, name: 'Community' },
  'mid/landingPage': { priority: 2, name: 'Landing Page' },
  'mid/media': { priority: 2, name: 'Media' },
  'mid/onepager': { priority: 2, name: 'One Pager' },
  'mid/webapp': { priority: 2, name: 'Web App' },
  'mid/directoy': { priority: 3, name: 'Directory' },
  'advanced/blog': { priority: 2, name: 'Blog (Advanced)' },
  'advanced/booking': { priority: 2, name: 'Booking (Advanced)' },
  'advanced/community': { priority: 2, name: 'Community (Advanced)' },
  'advanced/corpo': { priority: 2, name: 'Corporate (Advanced)' },
  'advanced/dashboards': { priority: 2, name: 'Dashboards (Advanced)' },
  'advanced/directory': { priority: 2, name: 'Directory (Advanced)' },
  'advanced/ecommerce': { priority: 2, name: 'E-commerce (Advanced)' },
  'advanced/entertainment': { priority: 3, name: 'Entertainment' },
  'advanced/media': { priority: 3, name: 'Media (Advanced)' },
  'advanced/onepager': { priority: 3, name: 'One Pager (Advanced)' },
  'advanced/portfolio': { priority: 3, name: 'Portfolio (Advanced)' },
  'advanced/restaurants-delivery': { priority: 3, name: 'Restaurants' },
  'advanced/saas': { priority: 2, name: 'SaaS (Advanced)' },
  'advanced/webapp': { priority: 3, name: 'Web App (Advanced)' },
  'advanced': { priority: 3, name: 'Advanced Generic' },
  'ultra/corpo': { priority: 3, name: 'Corporate (Ultra)' },
  'ultra/dashboards': { priority: 3, name: 'Dashboards (Ultra)' },
  'ultra/ecommerce': { priority: 3, name: 'E-commerce (Ultra)' },
  'ultra/saas': { priority: 3, name: 'SaaS (Ultra)' },
  'ultra/webapp': { priority: 3, name: 'Web App (Ultra)' },
  'ultra2/dashboards': { priority: 3, name: 'Dashboards (Ultra2)' },
  'basic': { priority: 1, name: 'Basic Templates' }
};

/**
 * Calculate structural hash for duplicate detection
 */
function calculateStructuralHash(content) {
  // Extract structural elements only
  const structuralPatterns = [
    /<header[^>]*>/g,
    /<main[^>]*>/g,
    /<footer[^>]*>/g,
    /<nav[^>]*>/g,
    /<section[^>]*class="([^"]+)"/g,
    /class="([^"]*-section[^"]*)"/g,
    /class="([^"]*-card[^"]*)"/g,
    /class="([^"]*-grid[^"]*)"/g,
    /class="([^"]*-form[^"]*)"/g
  ];

  const elements = [];
  for (const pattern of structuralPatterns) {
    const matches = content.match(pattern);
    if (matches) {
      elements.push(...matches.map(m => m.replace(/\s+/g, ' ').trim()));
    }
  }

  // Sort for consistent hashing
  elements.sort();
  return crypto.createHash('md5').update(elements.join('|')).digest('hex');
}

/**
 * Analyze semantic HTML structure
 */
function analyzeSemantic(content) {
  let score = 50;
  const findings = [];

  // Positive patterns
  if (/<header[^>]*role="banner"/.test(content)) { score += 10; findings.push('header-role'); }
  if (/<main[^>]*id="main-content"/.test(content)) { score += 10; findings.push('main-id'); }
  if (/<footer[^>]*role="contentinfo"/.test(content)) { score += 10; findings.push('footer-role'); }
  if (/<nav[^>]*aria-label/.test(content)) { score += 10; findings.push('nav-aria'); }
  if (/<section[^>]*aria-labelledby/.test(content)) { score += 10; findings.push('section-aria'); }

  // Negative patterns
  if (/<div class="header"/.test(content) && !/<header/.test(content)) { score -= 15; findings.push('div-header'); }
  if (/<div class="nav"/.test(content) && !/<nav/.test(content)) { score -= 10; findings.push('div-nav'); }

  return { score: Math.max(0, Math.min(100, score)), findings };
}

/**
 * Analyze accessibility features
 */
function analyzeAccessibility(content) {
  let score = 40;
  const findings = [];

  // ARIA attributes
  const ariaCount = (content.match(/aria-/g) || []).length;
  score += Math.min(30, ariaCount * 2);
  if (ariaCount > 5) findings.push(`aria-attrs:${ariaCount}`);

  // Skip links
  if (/href="#main-content"|skip.*content/i.test(content)) { score += 10; findings.push('skip-link'); }

  // Alt tags on images
  const imgCount = (content.match(/<img/g) || []).length;
  const altCount = (content.match(/alt="/g) || []).length;
  if (imgCount > 0 && altCount >= imgCount) { score += 10; findings.push('all-alt'); }
  else if (imgCount > 0 && altCount > 0) { score += 5; findings.push('some-alt'); }

  // Focus visible
  if (/:focus-visible|focus-visible/.test(content)) { score += 10; findings.push('focus-visible'); }

  // Form labels
  if (/<label|aria-label/.test(content)) { score += 5; findings.push('form-labels'); }

  return { score: Math.max(0, Math.min(100, score)), findings };
}

/**
 * Analyze MAIS+ Brandbook compliance
 */
function analyzeBrandbook(content) {
  let score = 30;
  const findings = [];

  // MAIS+ tokens
  if (/--mais-|mais-navy|mais-blue|mais-green|mais-lime/.test(content)) {
    score += 25;
    findings.push('mais-tokens');
  }

  // Typography (avoid Inter/Roboto/Arial)
  if (/Clash|Satoshi|Cormorant|DM\s*Sans/.test(content)) {
    score += 20;
    findings.push('brandbook-fonts');
  }
  if (/Inter|Roboto|Arial(?!\s+Narrow)/.test(content)) {
    score -= 15;
    findings.push('generic-fonts');
  }

  // CSS variables usage
  const varCount = (content.match(/var\(--/g) || []).length;
  score += Math.min(15, varCount);
  if (varCount > 5) findings.push(`css-vars:${varCount}`);

  return { score: Math.max(0, Math.min(100, score)), findings };
}

/**
 * Analyze code quality
 */
function analyzeCodeQuality(content) {
  let score = 50;
  const findings = [];

  // Line count
  const lines = content.split('\n').length;
  if (lines < 200) { findings.push('short'); }
  else if (lines > 600) { score -= 10; findings.push('long'); }

  // Inline styles (negative)
  const inlineStyles = (content.match(/style="[^"]+"/g) || []).length;
  if (inlineStyles > 10) { score -= 15; findings.push('inline-styles:many'); }
  else if (inlineStyles > 0) { findings.push('inline-styles:few'); }

  // External stylesheet
  if (/<link[^>]*stylesheet|<style/.test(content)) { score += 15; findings.push('stylesheet'); }

  // JavaScript quality
  if (/<script>[\s\S]*function/.test(content)) { score += 10; findings.push('js-functions'); }
  if (/addEventListener|onclick/.test(content)) { score += 5; findings.push('js-events'); }

  return { score: Math.max(0, Math.min(100, score)), findings };
}

/**
 * Analyze unique features
 */
function analyzeFeatures(content) {
  let score = 30;
  const findings = [];

  // Signature components
  const signatureComponents = [
    { pattern: /stepper|wizard|multi-step/i, name: 'stepper', points: 15 },
    { pattern: /calendar|date-picker|availability-grid/i, name: 'calendar', points: 15 },
    { pattern: /time-slot|booking-grid|schedule/i, name: 'booking-schedule', points: 15 },
    { pattern: /pricing.*tier|plan.*comparison/i, name: 'pricing-table', points: 10 },
    { pattern: /masonry|waterfall/i, name: 'masonry-grid', points: 10 },
    { pattern: /map|location|leaflet/i, name: 'map', points: 15 },
    { pattern: /chart|graph|analytics/i, name: 'charts', points: 15 },
    { pattern: /qr-code|barcode/i, name: 'qr-code', points: 10 },
    { pattern: /wallet|apple-wallet|google-wallet/i, name: 'wallet', points: 10 },
    { pattern: /timeline|activity-feed/i, name: 'timeline', points: 10 },
    { pattern: /rating|stars|review/i, name: 'rating-system', points: 10 },
    { pattern: /filter.*tag|category.*filter/i, name: 'filtering', points: 10 },
    { pattern: /modal|dialog|lightbox/i, name: 'modal', points: 5 },
    { pattern: /carousel|slider|swiper/i, name: 'carousel', points: 5 }
  ];

  for (const comp of signatureComponents) {
    if (comp.pattern.test(content)) {
      score += comp.points;
      findings.push(comp.name);
    }
  }

  return { score: Math.min(100, score), findings };
}

/**
 * Analyze dark mode implementation
 */
function analyzeDarkMode(content) {
  let score = 20;
  const findings = [];

  if (/@media.*prefers-color-scheme.*dark|\.dark\s*\{|data-theme.*dark/i.test(content)) {
    score += 50;
    findings.push('dark-mode-css');
  }

  if (/class=".*dark.*"|classList.*toggle.*dark/i.test(content)) {
    score += 30;
    findings.push('dark-mode-toggle');
  }

  return { score: Math.min(100, score), findings };
}

/**
 * Calculate overall quality score
 */
function calculateOverallScore(scores) {
  return Math.round(
    scores.semantic * WEIGHTS.semantic +
    scores.accessibility * WEIGHTS.accessibility +
    scores.brandbook * WEIGHTS.brandbook +
    scores.codeQuality * WEIGHTS.codeQuality +
    scores.features * WEIGHTS.features +
    scores.darkMode * WEIGHTS.darkMode
  );
}

/**
 * Find all HTML files recursively
 */
function findHtmlFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);

  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory()) {
      if (file !== 'analysis') { // Skip analysis directory
        findHtmlFiles(filePath, fileList);
      }
    } else if (file.endsWith('.html')) {
      fileList.push(filePath);
    }
  }

  return fileList;
}

/**
 * Get category from file path
 */
function getCategory(filePath) {
  const relative = path.relative(TEMPLATES_DIR, filePath);
  const parts = relative.split(path.sep);

  // Check for known category patterns
  for (const [catPath, catInfo] of Object.entries(CATEGORIES)) {
    if (relative.includes(catPath.replace('/', path.sep))) {
      return { path: catPath, ...catInfo };
    }
  }

  // Default category based on first folder
  if (parts.length >= 2) {
    return { path: parts[0], name: parts[0], priority: 3 };
  }

  return { path: 'other', name: 'Other', priority: 3 };
}

/**
 * Main analysis function
 */
function analyzeTemplates() {
  console.log('Starting template quality analysis...\n');

  const files = findHtmlFiles(TEMPLATES_DIR);
  console.log(`Found ${files.length} HTML templates\n`);

  const results = [];
  const structuralHashes = new Map(); // For duplicate detection

  for (const filePath of files) {
    const content = fs.readFileSync(filePath, 'utf8');
    const relativePath = path.relative(TEMPLATES_DIR, filePath);
    const category = getCategory(filePath);
    const structuralHash = calculateStructuralHash(content);

    // Analyze each dimension
    const semantic = analyzeSemantic(content);
    const accessibility = analyzeAccessibility(content);
    const brandbook = analyzeBrandbook(content);
    const codeQuality = analyzeCodeQuality(content);
    const features = analyzeFeatures(content);
    const darkMode = analyzeDarkMode(content);

    const scores = {
      semantic: semantic.score,
      accessibility: accessibility.score,
      brandbook: brandbook.score,
      codeQuality: codeQuality.score,
      features: features.score,
      darkMode: darkMode.score
    };

    const overallScore = calculateOverallScore(scores);

    // Track structural hash for duplicates
    if (!structuralHashes.has(structuralHash)) {
      structuralHashes.set(structuralHash, []);
    }
    structuralHashes.get(structuralHash).push({
      path: relativePath,
      score: overallScore
    });

    results.push({
      path: relativePath,
      category: category.name,
      categoryPath: category.path,
      priority: category.priority,
      structuralHash,
      scores,
      overallScore,
      findings: {
        semantic: semantic.findings,
        accessibility: accessibility.findings,
        brandbook: brandbook.findings,
        codeQuality: codeQuality.findings,
        features: features.findings,
        darkMode: darkMode.findings
      },
      lines: content.split('\n').length
    });
  }

  // Identify duplicates
  const duplicates = [];
  for (const [hash, files] of structuralHashes) {
    if (files.length > 1) {
      // Sort by score, keep highest
      files.sort((a, b) => b.score - a.score);
      duplicates.push({
        hash,
        files,
        keep: files[0].path,
        reject: files.slice(1).map(f => f.path)
      });
    }
  }

  return { results, duplicates, structuralHashes };
}

/**
 * Generate reports
 */
function generateReports(analysis) {
  const { results, duplicates } = analysis;

  // Sort results by score
  results.sort((a, b) => b.overallScore - a.overallScore);

  // Categorize results
  const keep = results.filter(r => r.overallScore >= 60 && !isDuplicate(r.path, duplicates));
  const review = results.filter(r => r.overallScore >= 50 && r.overallScore < 60);
  const reject = results.filter(r => r.overallScore < 50 || isDuplicate(r.path, duplicates));

  // Generate QUALITY-REPORT.md
  let report = `# HTML Template Quality Report

Generated: ${new Date().toISOString()}
Total Templates: ${results.length}

## Summary

| Category | Count |
|----------|-------|
| KEEP (60+) | ${keep.length} |
| REVIEW (50-59) | ${review.length} |
| REJECT (<50 or duplicate) | ${reject.length} |
| Duplicate Groups | ${duplicates.length} |

## Quality Distribution

\`\`\`
Score Range | Count | Percentage
------------|-------|------------
90-100      | ${results.filter(r => r.overallScore >= 90).length}     | ${(results.filter(r => r.overallScore >= 90).length / results.length * 100).toFixed(1)}%
80-89       | ${results.filter(r => r.overallScore >= 80 && r.overallScore < 90).length}     | ${(results.filter(r => r.overallScore >= 80 && r.overallScore < 90).length / results.length * 100).toFixed(1)}%
70-79       | ${results.filter(r => r.overallScore >= 70 && r.overallScore < 80).length}     | ${(results.filter(r => r.overallScore >= 70 && r.overallScore < 80).length / results.length * 100).toFixed(1)}%
60-69       | ${results.filter(r => r.overallScore >= 60 && r.overallScore < 70).length}     | ${(results.filter(r => r.overallScore >= 60 && r.overallScore < 70).length / results.length * 100).toFixed(1)}%
<60         | ${results.filter(r => r.overallScore < 60).length}     | ${(results.filter(r => r.overallScore < 60).length / results.length * 100).toFixed(1)}%
\`\`\`

## Duplicate Detection

Found ${duplicates.length} duplicate groups affecting ${duplicates.reduce((s, d) => s + d.reject.length, 0)} templates.

### Top Duplicate Groups

`;

  for (const dup of duplicates.slice(0, 20)) {
    report += `#### Hash: ${dup.hash.slice(0, 8)}...
- **KEEP**: ${dup.keep} (Score: ${dup.files.find(f => f.path === dup.keep)?.score})
- **REJECT**: ${dup.reject.length} duplicates
`;
  }

  report += `
## All Templates by Score

| # | Template | Category | Score | Recommendation |
|---|----------|----------|-------|----------------|
`;

  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    const rec = isDuplicate(r.path, duplicates) ? 'REJECT (duplicate)' :
                r.overallScore >= 60 ? 'KEEP' :
                r.overallScore >= 50 ? 'REVIEW' : 'REJECT';
    report += `| ${i + 1} | ${r.path} | ${r.category} | ${r.overallScore} | ${rec} |\n`;
  }

  fs.writeFileSync(path.join(OUTPUT_DIR, 'QUALITY-REPORT.md'), report);
  console.log('Generated: QUALITY-REPORT.md');

  // Generate CURATED-LIST.md
  let curated = `# Curated Template Collection

Generated: ${new Date().toISOString()}
Original: ${results.length} templates
Curated: ${keep.length} templates (High quality, unique)

---

`;

  // Group by category
  const byCategory = {};
  for (const r of keep) {
    if (!byCategory[r.category]) {
      byCategory[r.category] = [];
    }
    byCategory[r.category].push(r);
  }

  for (const [cat, templates] of Object.entries(byCategory).sort((a, b) => a[0].localeCompare(b[0]))) {
    curated += `## ${cat}\n\n`;
    for (const t of templates.sort((a, b) => b.overallScore - a.overallScore)) {
      curated += `### ${t.path}\n`;
      curated += `- **Score**: ${t.overallScore}/100\n`;
      curated += `- **Features**: ${t.findings.features.join(', ') || 'None unique'}\n`;
      curated += `- **Accessibility**: ${t.findings.accessibility.join(', ') || 'Basic'}\n`;
      curated += `\n`;
    }
  }

  fs.writeFileSync(path.join(OUTPUT_DIR, 'CURATED-LIST.md'), curated);
  console.log('Generated: CURATED-LIST.md');

  // Generate DUPLICATES-REMOVED.json
  const toRemove = {
    generated: new Date().toISOString(),
    summary: {
      totalTemplates: results.length,
      toRemove: reject.length,
      duplicateGroups: duplicates.length,
      reasonBreakdown: {
        lowQuality: results.filter(r => r.overallScore < 50).length,
        duplicates: duplicates.reduce((s, d) => s + d.reject.length, 0)
      }
    },
    duplicates: duplicates.map(d => ({
      structuralHash: d.hash,
      keep: d.keep,
      reason: 'duplicate',
      alternatives: d.reject
    })),
    lowQuality: results.filter(r => r.overallScore < 50).map(r => ({
      path: r.path,
      score: r.overallScore,
      reason: 'low-quality'
    })),
    allRemoved: [...reject.map(r => r.path)]
  };

  fs.writeFileSync(path.join(OUTPUT_DIR, 'DUPLICATES-REMOVED.json'), JSON.stringify(toRemove, null, 2));
  console.log('Generated: DUPLICATES-REMOVED.json');

  // Print summary
  console.log('\n=== ANALYSIS COMPLETE ===');
  console.log(`Total: ${results.length}`);
  console.log(`Keep: ${keep.length}`);
  console.log(`Review: ${review.length}`);
  console.log(`Reject: ${reject.length}`);
  console.log(`Duplicates: ${duplicates.length} groups`);
}

/**
 * Check if path is marked as duplicate
 */
function isDuplicate(path, duplicates) {
  for (const d of duplicates) {
    if (d.reject.includes(path)) return true;
  }
  return false;
}

// Run analysis
const analysis = analyzeTemplates();
generateReports(analysis);
