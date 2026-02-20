#!/usr/bin/env node

/**
 * MAIS+ Snippet Extractor v2.0
 *
 * Robust extraction with proper HTML nesting handling
 * Uses position tracking instead of regex for accuracy
 */

const fs = require('fs');
const path = require('path');

// Configuration
const CONFIG = {
  sourceDir: __dirname,
  targetDir: path.join(__dirname, 'snippets-utilizables'),
  minScore: 80,
  tokens: {
    product_ui: {
      primary: '#1E90FF',
      secondary: '#0B0B45',
      accent: '#00D9FF',
      dark: '#0B0B45',
      light: '#F8FAFC'
    },
    marketing: {
      primary: '#6DBE45',
      secondary: '#0E76BC',
      accent: '#EC4899',
      dark: '#212121',
      light: '#FFFFFF'
    }
  }
};

// Load snippet definitions directly from extract-snippets.js
const SNIPPETS_DEFS = [
  // Testimonials
  { category: 'testimonials', name: 'testimonials-grid-corporate', source: 'corporate/95-testimonials.html', selector: '.testimonials-grid-section', score: 95 },
  { category: 'testimonials', name: 'testimonial-featured', source: 'corporate/95-testimonials.html', selector: '.featured-testimonial', score: 95 },
  { category: 'testimonials', name: 'testimonials-video', source: 'corporate/95-testimonials.html', selector: '.video-testimonials', score: 95 },
  { category: 'testimonials', name: 'testimonials-portfolio', source: 'portfolio/95-testimonials.html', selector: '.testimonials-section', score: 95 },
  { category: 'testimonials', name: 'testimonial-hero', source: 'corporate/95-testimonials.html', selector: '.hero-testimonials', score: 95 },

  // Team
  { category: 'team', name: 'team-grid-section', source: 'corporate/94-team.html', selector: '.team-grid-section', score: 94 },
  { category: 'team', name: 'team-hero-section', source: 'corporate/94-team.html', selector: '.hero-team', score: 94 },
  { category: 'team', name: 'team-member-card', source: 'corporate/94-team.html', selector: '.team-member', score: 94 },

  // FAQ
  { category: 'faq', name: 'faq-categorized', source: 'corporate/95-faq.html', selector: '.faq-section', score: 95 },
  { category: 'faq', name: 'faq-categories', source: 'corporate/95-faq.html', selector: '.faq-categories', score: 95 },

  // Stats
  { category: 'stats', name: 'stats-side-cards', source: 'dashboards/100-product-analytics.html', selector: '.side-stats', score: 100 },
  { category: 'stats', name: 'stat-card', source: 'dashboards/100-product-analytics.html', selector: '.stat-card', score: 100 },

  // Features
  { category: 'features', name: 'features-hero', source: 'landing/85-features-grid.html', selector: '.hero', score: 85 },
  { category: 'features', name: 'features-showcase', source: 'landing/95-features-grid-2.html', selector: '.features-showcase', score: 95 },

  // CTA
  { category: 'cta', name: 'cta-banner-offer', source: 'landing/83-cta-banner.html', selector: '.offer-info', score: 83 },

  // Modals
  { category: 'modals', name: 'modal-dialog', source: 'webapp/95-modal-dialogs.html', selector: '.modal-overlay', score: 95 },
  { category: 'modals', name: 'modal-detail-panel', source: 'dashboards/96-product-analytics-2.html', selector: '.detail-panel', score: 96 },

  // Cards
  { category: 'cards', name: 'card-ecommerce-product', source: 'ecommerce/95-product-page.html', selector: '.product-info', score: 95 },
  { category: 'cards', name: 'card-article', source: 'blog/90-article-grid.html', selector: '.article-card', score: 90 },
  { category: 'cards', name: 'card-case-study', source: 'corporate/92-case-studies.html', selector: '.case-card', score: 92 },

  // Countdown
  { category: 'countdown', name: 'countdown-mini', source: 'landing/83-cta-banner.html', selector: '.countdown-mini', score: 83 },

  // Wizard
  { category: 'wizard', name: 'wizard-container', source: 'webapp/96-form-wizard.html', selector: '.wizard-container', score: 96 },
  { category: 'wizard', name: 'wizard-progress', source: 'webapp/96-form-wizard.html', selector: '.wizard-progress', score: 96 },

  // Profile
  { category: 'profile', name: 'profile-header', source: 'community/87-user-profile.html', selector: '.profile-header', score: 87 },
  { category: 'profile', name: 'profile-stats', source: 'community/87-user-profile.html', selector: '.profile-stats', score: 87 },

  // Contact
  { category: 'contact', name: 'contact-map', source: 'corporate/92-contact.html', selector: '.map-section', score: 92 },

  // Pricing
  { category: 'pricing', name: 'pricing-section', source: 'saas/100-pricing-tiers.html', selector: '.pricing-section', score: 100 },

  // Signup
  { category: 'signup', name: 'signup-quick', source: 'media/83-newsletter-signup.html', selector: '.quick-signup', score: 83 },

  // Navigation
  { category: 'navigation', name: 'nav-vertical', source: 'dashboards/87-finance-pl.html', selector: '.sidebar-nav', score: 87 },

  // Reviews
  { category: 'reviews', name: 'review-card', source: 'ecommerce/89-product-reviews.html', selector: '.review-card', score: 89 },

  // Calendar
  { category: 'calendar', name: 'calendar-grid', source: 'booking/100-calendar-selector-2.html', selector: '.calendar', score: 100 },

  // Breadcrumbs
  { category: 'breadcrumbs', name: 'breadcrumb-nav', source: 'ecommerce/95-product-page.html', selector: '.breadcrumb', score: 95 },

  // Badges
  { category: 'badges', name: 'badge-event', source: 'entertainment/85-event-listing.html', selector: '.event-badge', score: 85 },

  // Timeline
  { category: 'timeline', name: 'timeline-corporate', source: 'corporate/85-about-3.html', selector: '.timeline', score: 85 },

  // Comparison
  { category: 'comparison', name: 'comparison-feature', source: 'saas/95-feature-comparison.html', selector: '.comparison-table', score: 95 },

  // Social
  { category: 'social', name: 'social-footer', source: 'corporate/95-homepage.html', selector: '.footer-social', score: 95 },

  // Events
  { category: 'events', name: 'event-card', source: 'entertainment/85-event-listing.html', selector: '.event-card', score: 85 },

  // Cart
  { category: 'cart', name: 'cart-items', source: 'ecommerce/85-shopping-cart-3.html', selector: '.cart', score: 85 },

  // Checkout
  { category: 'checkout', name: 'checkout-form', source: 'ecommerce/93-checkout-3.html', selector: '.checkout', score: 93 },

  // Newsletter
  { category: 'newsletter', name: 'newsletter-inline', source: 'media/83-newsletter-signup.html', selector: '.quick-signup', score: 83 },

  // Video
  { category: 'video', name: 'video-hero', source: 'snippets-utilizables/heroes/hero-video.html', selector: '.hero-video', score: 95 },

  // Tabs
  { category: 'tabs', name: 'tabs-profile', source: 'community/87-user-profile.html', selector: '.tabs__tab', score: 87 },

  // Tables
  { category: 'tables', name: 'table-data', source: 'dashboards/87-marketing-performance.html', selector: '.data-table', score: 87 },

  // Notifications
  { category: 'notifications', name: 'notification-activity-feed', source: 'community/85-activity-feed.html', selector: '.feed', score: 85 },

  // Dashboards
  { category: 'dashboards', name: 'dashboard-main', source: 'dashboards/84-project-delivery.html', selector: '.project-dashboard', score: 84 },

  // Filters
  { category: 'filters', name: 'filter-chips', source: 'portfolio/95-project-gallery.html', selector: '.filters-section', score: 95 },

  // Wishlist
  { category: 'wishlist', name: 'wishlist-items', source: 'ecommerce/83-wishlist.html', selector: '.wishlist-grid', score: 83 },

  // Gallery
  { category: 'gallery', name: 'gallery-grid', source: 'entertainment/80-media-gallery.html', selector: '.gallery-section', score: 80 }
];

/**
 * Find element position with proper nesting tracking
 */
function findElementBounds(html, selector) {
  const className = selector.replace('.', '');
  const openTagPattern = new RegExp(`<([a-z0-9]+)[^>]*class="[^"]*\\b${className}\\b[^"]*"[^>]*>`, 'i');
  const openMatch = html.match(openTagPattern);

  if (!openMatch) return null;

  const startPos = openMatch.index;
  const tagName = openMatch[1];
  const closeTag = `</${tagName}>`;

  let pos = startPos + openMatch[0].length;
  let depth = 1;
  let endPos = -1;

  // Track nesting to find matching close tag
  while (pos < html.length && depth > 0) {
    const nextOpen = html.indexOf(`<${tagName}`, pos);
    const nextClose = html.indexOf(closeTag, pos);

    if (nextClose === -1) break;

    // Check if this is a self-closing tag or an opening tag
    if (nextOpen !== -1 && nextOpen < nextClose) {
      const potentialOpen = html.substring(nextOpen, nextOpen + 100);
      // Verify it's actually an opening tag (not self-closing)
      if (!potentialOpen.match(/^<[a-z0-9]+[^>]*\/>/)) {
        const attrEnd = potentialOpen.indexOf('>');
        if (attrEnd !== -1 && potentialOpen.substring(0, attrEnd).includes('class')) {
          depth++;
          pos = nextOpen + 1;
          continue;
        }
      }
    }

    depth--;
    endPos = nextClose + closeTag.length;
    pos = nextClose + 1;
  }

  if (depth === 0) {
    return { start: startPos, end: endPos, tagName };
  }

  return null;
}

/**
 * Extract element with proper bounds
 */
function extractElement(html, selector) {
  const bounds = findElementBounds(html, selector);
  if (!bounds) return null;
  return html.substring(bounds.start, bounds.end);
}

/**
 * Extract CSS styles for the element
 */
function extractStyles(html, element) {
  // Find all class names in the extracted element
  const classMatches = element.match(/class="([^"]+)"/g) || [];
  const classes = new Set();

  classMatches.forEach(match => {
    const classesStr = match.match(/class="([^"]+)"/)[1];
    classesStr.split(/\s+/).forEach(c => {
      if (c.trim()) classes.add(c.trim());
    });
  });

  // Find the <style> tag in the source HTML
  const styleMatch = html.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
  if (!styleMatch) return '';

  const cssContent = styleMatch[1];

  // Extract relevant CSS rules
  const relevantRules = [];

  // Match CSS rules that reference our classes
  classes.forEach(className => {
    // Match .classname { ... }
    const ruleRegex = new RegExp(`\\.\\s*${className.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}\\s*\\{[^}]*\\}`, 'g');
    const matches = cssContent.match(ruleRegex);
    if (matches) {
      relevantRules.push(...matches);
    }

    // Match .classname.pseudo { ... }
    classes.forEach(otherClass => {
      if (otherClass !== className) {
        const combinedRegex = new RegExp(`\\.\\s*${className.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}\\s*\\.\\s*${otherClass.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}\\s*\\{[^}]*\\}`, 'g');
        const combinedMatches = cssContent.match(combinedRegex);
        if (combinedMatches) {
          relevantRules.push(...combinedMatches);
        }
      }
    });
  });

  // Also extract element styles (div, section, article, etc)
  const elementTags = ['section', 'div', 'article', 'header', 'footer', 'nav', 'main', 'aside'];
  elementTags.forEach(tag => {
    const tagRegex = new RegExp(`${tag}\\s*(?:\\[[^\\]]+\\]|\\.[\\w-]+|\\#[\\w-]+)*\\s*\\{[^}]*\\}`, 'g');
    const tagMatches = cssContent.match(tagRegex);
    if (tagMatches) {
      relevantRules.push(...tagMatches);
    }
  });

  return relevantRules.join('\n\n');
}

/**
 * Create metadata header
 */
function createMetadata(snippet) {
  return `<!--
MAIS+ Snippet: ${snippet.name.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
Source: ${snippet.source}
Score: ${snippet.score}
Category: ${snippet.category}
Domain: ${snippet.category === 'dashboards' || snippet.category === 'tables' ? 'product_ui' : 'marketing'}
Generated: ${new Date().toISOString().split('T')[0]}
-->
`;
}

/**
 * Get tokens based on category
 */
function getTokens(category) {
  return category === 'dashboards' || category === 'tables' || category === 'modals'
    ? CONFIG.tokens.product_ui
    : CONFIG.tokens.marketing;
}

/**
 * Ensure category directory exists
 */
function ensureCategoryDir(category) {
  const dir = path.join(CONFIG.targetDir, category);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

/**
 * Read template file
 */
function readTemplate(filePath) {
  const fullPath = path.join(CONFIG.sourceDir, filePath);
  if (!fs.existsSync(fullPath)) {
    return null;
  }
  return fs.readFileSync(fullPath, 'utf-8');
}

/**
 * Create complete snippet HTML
 */
function createSnippetHTML(snippet, content, styles) {
  const tokens = getTokens(snippet.category);
  const metadata = createMetadata(snippet);

  return `${metadata}
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${snippet.name} - MAIS+ Snippet</title>
<style>
  /* MAIS+ Design Tokens */
  :root {
    --mais-primary: ${tokens.primary};
    --mais-secondary: ${tokens.secondary};
    --mais-accent: ${tokens.accent};
    --mais-dark: ${tokens.dark};
    --mais-light: ${tokens.light};
    --spacing-xs: 0.25rem;
    --spacing-sm: 0.5rem;
    --spacing-md: 1rem;
    --spacing-lg: 1.5rem;
    --spacing-xl: 2rem;
    --spacing-2xl: 3rem;
    --radius-sm: 0.25rem;
    --radius-md: 0.5rem;
    --radius-lg: 1rem;
    --shadow-sm: 0 1px 2px rgba(0,0,0,0.05);
    --shadow-md: 0 4px 6px rgba(0,0,0,0.1);
    --shadow-lg: 0 10px 25px rgba(0,0,0,0.15);
  }

  * { margin: 0; padding: 0; box-sizing: border-box; }

  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    line-height: 1.6;
    padding: var(--spacing-lg);
    background: var(--mais-light);
    color: var(--mais-dark);
  }

  /* Component-specific styles */
  ${styles}
</style>
</head>
<body>
${content}
</body>
</html>`;
}

/**
 * Write snippet file
 */
function writeSnippet(snippet, content, styles) {
  const filename = `${snippet.name}.html`;
  const filepath = path.join(CONFIG.targetDir, snippet.category, filename);

  const html = createSnippetHTML(snippet, content, styles);
  fs.writeFileSync(filepath, html, 'utf-8');
  console.log(`  Created: ${snippet.category}/${filename}`);
}

/**
 * Update README
 */
function updateREADME() {
  const readmePath = path.join(CONFIG.targetDir, 'README.md');
  let readme = fs.readFileSync(readmePath, 'utf-8');

  const categories = {};
  let totalSnippets = 0;

  const walkDir = (dir) => {
    const files = fs.readdirSync(dir);
    files.forEach(file => {
      const filepath = path.join(dir, file);
      const stat = fs.statSync(filepath);
      if (stat.isDirectory()) {
        categories[file] = 0;
        walkDir(filepath);
      } else if (file.endsWith('.html')) {
        const category = path.basename(path.dirname(filepath));
        if (categories[category] !== undefined) {
          categories[category]++;
          totalSnippets++;
        }
      }
    });
  };

  walkDir(CONFIG.targetDir);

  let inventoryTable = '| Category | Count | Snippets |\n';
  inventoryTable += '|----------|-------|----------|\n';

  Object.entries(categories)
    .sort((a, b) => b[1] - a[1])
    .forEach(([cat, count]) => {
      const snippets = fs.readdirSync(path.join(CONFIG.targetDir, cat))
        .filter(f => f.endsWith('.html'))
        .map(f => f.replace('.html', ''))
        .join(', ');
      inventoryTable += `| **${cat}** | ${count} | ${snippets} |\n`;
    });

  const inventoryRegex = /## Inventory[\s\S]*?(?=##|$)/;
  readme = readme.replace(inventoryRegex, `## Inventory\n\n${inventoryTable}\n\n**Total: ${totalSnippets} snippets in ${Object.keys(categories).length} categories**`);

  fs.writeFileSync(readmePath, readme, 'utf-8');
  console.log(`\nUpdated README: ${totalSnippets} snippets in ${Object.keys(categories).length} categories`);
}

/**
 * Main extraction process
 */
function extractSnippets() {
  console.log('MAIS+ Snippet Extractor v2.0');
  console.log('=============================\n');
  console.log(`Processing ${SNIPPETS_DEFS.length} snippets...\n`);

  let extracted = 0;
  let skipped = 0;

  SNIPPETS_DEFS.forEach(snippet => {
    if (snippet.score < CONFIG.minScore) {
      console.log(`SKIP: ${snippet.name} (score ${snippet.score} < ${CONFIG.minScore})`);
      skipped++;
      return;
    }

    ensureCategoryDir(snippet.category);

    const html = readTemplate(snippet.source);
    if (!html) {
      console.warn(`  SKIP: Source not found - ${snippet.source}`);
      skipped++;
      return;
    }

    const content = extractElement(html, snippet.selector);
    if (!content) {
      console.warn(`  WARN: Selector '${snippet.selector}' not found in ${snippet.source}`);
      skipped++;
      return;
    }

    const styles = extractStyles(html, content);
    writeSnippet(snippet, content, styles);
    extracted++;
  });

  console.log(`\n=== Summary ===`);
  console.log(`Extracted: ${extracted}`);
  console.log(`Skipped: ${skipped}`);
  console.log(`Success rate: ${Math.round(extracted / (extracted + skipped) * 100)}%`);

  if (extracted > 0) {
    updateREADME();
  }
}

// Run extraction
extractSnippets();
