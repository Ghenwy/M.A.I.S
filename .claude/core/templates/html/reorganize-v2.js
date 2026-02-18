#!/usr/bin/env node
/**
 * HTML Template Reorganization - Final Version
 * Reads directly from filesystem and organizes properly
 */

const fs = require('fs');
const path = require('path');

const HTML_ROOT = __dirname;
const PRESERVE = ['analysis', 'reorganize-templates.js', 'fix-reorganization.js', 'reorganize-v2.js'];

// Category mapping from original folders
const CATEGORY_MAP = {
  'blog': 'blog',
  'booking': 'booking',
  'community': 'community',
  'corporate': 'corporate',
  'corpo': 'corporate',
  'dashboards': 'dashboards',
  'directory': 'directory',
  'directoy': 'directory',
  'ecommerce': 'ecommerce',
  'entertainment': 'entertainment',
  'media': 'media',
  'onepager': 'landing',
  'landingpage': 'landing',
  'portfolio': 'portfolio',
  'restaurants-delivery': 'food-delivery',
  'saas': 'saas',
  'webapp': 'webapp'
};

// Category display names
const CATEGORY_NAMES = {
  'blog': 'Blog & Content',
  'booking': 'Booking & Reservations',
  'community': 'Community & Forums',
  'corporate': 'Corporate & Business',
  'dashboards': 'Dashboards',
  'directory': 'Directory & Listings',
  'ecommerce': 'E-commerce',
  'entertainment': 'Events & Entertainment',
  'food-delivery': 'Food & Delivery',
  'landing': 'Landing Pages',
  'media': 'Media & News',
  'portfolio': 'Portfolio & Personal',
  'saas': 'SaaS & Subscriptions',
  'webapp': 'Web Applications',
  'starters': 'Starter Templates'
};

// Semantic naming by category+variant
const SEMANTIC_NAMES = {
  blog: {
    'm1': 'article-list',
    'm2': 'article-grid',
    'm3': 'article-featured',
    'm4': 'article-sidebar',
    'm5': 'article-minimal',
    'm6': 'article-magazine',
    'm7': 'article-cards',
    'm8': 'article-masonry',
    'm9': 'article-classic',
    'm10': 'article-modern'
  },
  booking: {
    'm1': 'calendar-selector',
    'm2': 'availability-grid',
    'm3': 'room-picker',
    'm4': 'guest-information',
    'm5': 'payment-step',
    'm6': 'confirmation',
    'm7': 'cancellation-policy',
    'm8': 'booking-management',
    'm9': 'reviews-post-stay',
    'm10': 'loyalty-program'
  },
  community: {
    'm1': 'discussion-forum',
    'm2': 'qa-platform',
    'm3': 'member-directory',
    'm4': 'activity-feed',
    'm5': 'topic-categories',
    'm6': 'user-profile',
    'm7': 'moderation-panel',
    'm8': 'notification-center',
    'm9': 'reputation-system',
    'm10': 'private-messaging'
  },
  corporate: {
    'm1': 'homepage',
    'm2': 'about',
    'm3': 'services',
    'm4': 'team',
    'm5': 'contact',
    'm6': 'careers',
    'm7': 'case-studies',
    'm8': 'testimonials',
    'm9': 'faq',
    'm10': 'privacy'
  },
  dashboards: {
    'm1': 'executive-overview',
    'm2': 'product-analytics',
    'm3': 'sales-crm',
    'm4': 'marketing-performance',
    'm5': 'finance-pl',
    'm6': 'operations-logistics',
    'm7': 'customer-support',
    'm8': 'security-monitoring',
    'm9': 'hr-people',
    'm10': 'project-delivery'
  },
  directory: {
    'm1': 'business-listing',
    'm2': 'comparison-table',
    'm3': 'filter-search',
    'm4': 'map-view',
    'm5': 'review-aggregator',
    'm6': 'price-comparison',
    'm7': 'feature-matrix',
    'm8': 'location-finder',
    'm9': 'category-browser',
    'm10': 'sponsored-listings'
  },
  ecommerce: {
    'm1': 'product-page',
    'm2': 'category-listing',
    'm3': 'shopping-cart',
    'm4': 'checkout',
    'm5': 'account-dashboard',
    'm6': 'wishlist',
    'm7': 'product-comparison',
    'm8': 'search-results',
    'm9': 'order-confirmation',
    'm10': 'product-reviews'
  },
  entertainment: {
    'm1': 'event-listing',
    'm2': 'event-detail',
    'm3': 'venue-page',
    'm4': 'ticket-purchase',
    'm5': 'artist-page',
    'm6': 'schedule-calendar',
    'm7': 'membership-pass',
    'm8': 'media-gallery',
    'm9': 'news-announcements',
    'm10': 'faq-support'
  },
  'food-delivery': {
    'm1': 'restaurant-home',
    'm2': 'menu-listing',
    'm3': 'item-detail',
    'm4': 'cart',
    'm5': 'checkout',
    'm6': 'order-tracking',
    'm7': 'pickup-delivery',
    'm8': 'offers-coupons',
    'm9': 'reviews',
    'm10': 'account-orders'
  },
  landing: {
    'm1': 'hero-focus',
    'm2': 'features-grid',
    'm3': 'testimonial-slider',
    'm4': 'pricing-table',
    'm5': 'cta-banner',
    'm6': 'video-background',
    'm7': 'app-showcase',
    'm8': 'countdown',
    'm9': 'newsletter',
    'm10': 'minimal'
  },
  media: {
    'm1': 'article-detail',
    'm2': 'multimedia-embed',
    'm3': 'trending-popular',
    'm4': 'author-page',
    'm5': 'newsletter-signup',
    'm6': 'paywall',
    'm7': 'comment-section',
    'm8': 'related-content',
    'm9': 'breaking-news',
    'm10': 'category-hub'
  },
  portfolio: {
    'm1': 'home',
    'm2': 'project-gallery',
    'm3': 'case-study',
    'm4': 'about',
    'm5': 'services',
    'm6': 'resume',
    'm7': 'contact',
    'm8': 'testimonials',
    'm9': 'speaking-press',
    'm10': 'lead-capture'
  },
  saas: {
    'm1': 'pricing-tiers',
    'm2': 'feature-comparison',
    'm3': 'signup-funnel',
    'm4': 'trial-activation',
    'm5': 'onboarding-wizard',
    'm6': 'billing-portal',
    'm7': 'usage-dashboard',
    'm8': 'integration-marketplace',
    'm9': 'api-docs',
    'm10': 'status-page'
  },
  webapp: {
    'm1': 'dashboard',
    'm2': 'login',
    'm3': 'signup',
    'm4': 'user-profile',
    'm5': 'settings',
    'm6': 'notifications',
    'm7': 'data-table',
    'm8': 'form-wizard',
    'm9': 'modal-dialogs',
    'm10': 'empty-states'
  }
};

// Starter template names (from basic folder)
const STARTER_NAMES = {
  'marketing-general': 'marketing-general',
  'marketing-developers': 'marketing-developers',
  'marketing-systems': 'marketing-systems',
  'product-light': 'product-light',
  'gradient-modern': 'gradient-modern',
  'minimal-typographic': 'minimal-typographic',
  'animated-hero': 'animated-hero',
  'dark-neon': 'dark-neon',
  'product-dashboard': 'product-dashboard'
};

// Track files for migration report
const migrations = [];
const byCategory = {};

/**
 * Scan directory recursively for HTML files
 */
function scanAndCollect(dir, pathParts = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    if (PRESERVE.includes(entry.name)) continue;

    const fullPath = path.join(dir, entry.name);
    const currentParts = [...pathParts, entry.name.toLowerCase()];

    if (entry.isDirectory()) {
      scanAndCollect(fullPath, currentParts);
    } else if (entry.name.endsWith('.html')) {
      processTemplate(fullPath, currentParts);
    }
  }
}

/**
 * Process a single template file
 */
function processTemplate(absolutePath, pathParts) {
  // Determine category from path
  let category = 'starters';
  for (const part of pathParts) {
    const normalized = part.toLowerCase();
    if (CATEGORY_MAP[normalized]) {
      category = CATEGORY_MAP[normalized];
      break;
    }
  }

  // Basic folder = starters
  if (pathParts.includes('basic')) {
    category = 'starters';
  }

  // Determine variant
  let variant = 'm1';
  for (const part of pathParts) {
    if (/^m\d{1,2}$/.test(part)) {
      variant = part;
      break;
    }
    if (/^mi\d{1,2}$/.test(part)) {
      variant = part.replace('mi', 'm');
      break;
    }
  }

  // Generate filename
  const filename = path.basename(absolutePath, '.html').toLowerCase();
  let newName;

  if (category === 'starters' && STARTER_NAMES[filename]) {
    newName = `${STARTER_NAMES[filename]}.html`;
  } else {
    // Check for semantic name in filename first
    const semanticMatch = filename.match(/^[m]\d{1,2}-(.+)$/);
    if (semanticMatch) {
      newName = `${semanticMatch[1]}.html`;
    } else if (SEMANTIC_NAMES[category] && SEMANTIC_NAMES[category][variant]) {
      newName = `${SEMANTIC_NAMES[category][variant]}.html`;
    } else {
      newName = `variant-${variant.replace('m', '')}.html`;
    }
  }

  // Create category folder
  const categoryPath = path.join(HTML_ROOT, category);
  if (!fs.existsSync(categoryPath)) {
    fs.mkdirSync(categoryPath, { recursive: true });
  }

  // Handle duplicates
  let finalName = newName;
  let counter = 2;
  while (fs.existsSync(path.join(categoryPath, finalName))) {
    const base = newName.replace('.html', '');
    finalName = `${base}-${counter}.html`;
    counter++;
  }

  // Copy file to new location
  const destPath = path.join(categoryPath, finalName);
  try {
    fs.copyFileSync(absolutePath, destPath);

    const relativeOld = path.relative(HTML_ROOT, absolutePath);
    migrations.push({
      oldPath: relativeOld,
      newPath: path.join(category, finalName),
      category,
      categoryName: CATEGORY_NAMES[category] || category
    });

    if (!byCategory[category]) {
      byCategory[category] = { name: CATEGORY_NAMES[category], templates: [] };
    }
    byCategory[category].templates.push(finalName);
  } catch (err) {
    console.error(`Failed to copy: ${absolutePath} - ${err.message}`);
  }
}

/**
 * Remove old folder structure
 */
function removeOldFolders() {
  const oldFolders = ['basic', 'mid', 'advanced', 'ultra', 'ultra2', 'pro'];

  oldFolders.forEach(folder => {
    const folderPath = path.join(HTML_ROOT, folder);
    if (fs.existsSync(folderPath)) {
      fs.rmSync(folderPath, { recursive: true });
      console.log(`Removed: ${folder}/`);
    }
  });
}

/**
 * Generate README.md
 */
function generateReadme(total) {
  let readme = `# HTML Templates Collection

**MAIS+ Framework - Professional Template Library**

> Total: ${total} curated templates (score 80+)
> Categories: ${Object.keys(byCategory).length}

---

## Structure

\`\`\`
html/
|-- starters/           # Quick-start templates
|-- blog/               # Blog & content templates
|-- booking/            # Booking & reservations
|-- community/          # Forums & community
|-- corporate/          # Corporate & business
|-- dashboards/         # Analytics dashboards (product_ui)
|-- directory/          # Directory & listings
|-- ecommerce/          # E-commerce pages
|-- entertainment/      # Events & entertainment
|-- food-delivery/      # Restaurant & delivery
|-- landing/            # Landing pages
|-- media/              # Media & news
|-- portfolio/          # Portfolio & personal
|-- saas/               # SaaS & subscriptions
|-- webapp/             # Web application UI (product_ui)
\`-- analysis/           # Quality reports (preserve)
\`\`\`

---

## Categories

`;

  Object.entries(byCategory)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .forEach(([cat, data]) => {
      readme += `### ${data.name} (\`${cat}/\`)\n\n`;
      readme += `Templates: ${data.templates.length}\n\n`;

      const sorted = [...data.templates].sort();
      sorted.forEach(name => {
        readme += `- \`${name.replace('.html', '')}\`\n`;
      });
      readme += '\n';
    });

  readme += `---

## Naming Convention

Templates use semantic naming: \`{purpose}.html\`

Examples:
- \`executive-overview.html\` - Executive dashboard
- \`pricing-tiers.html\` - SaaS pricing page
- \`login.html\` - Authentication page

---

## MAIS+ Brandbook Domains

| Domain | Categories |
|--------|------------|
| \`marketing\` | blog, booking, community, corporate, directory, ecommerce, entertainment, food-delivery, landing, media, portfolio, saas |
| \`product_ui\` | dashboards, webapp, starters |

---

## Usage

\`\`\`bash
# Copy a template to your project
cp dashboards/executive-overview.html /your/project/

# Use with MAIS+ skills
/mais-frontend-design-patterns --template=dashboards/executive-overview
\`\`\`

---

## Quality Standards

All templates have:
- Score >= 80 (quality threshold)
- Semantic HTML5 structure
- ARIA accessibility features
- MAIS+ design token compatibility

---

*Generated: ${new Date().toISOString().split('T')[0]}*
*MAIS+ Framework v10.0.0*
`;

  fs.writeFileSync(path.join(HTML_ROOT, 'README.md'), readme);
  console.log('Generated: README.md');
}

/**
 * Generate migration map
 */
function generateMigrationMap() {
  const map = {
    generated: new Date().toISOString(),
    totalTemplates: migrations.length,
    migrations: migrations.sort((a, b) => a.oldPath.localeCompare(b.oldPath))
  };

  fs.writeFileSync(
    path.join(HTML_ROOT, 'analysis', 'migration-map.json'),
    JSON.stringify(map, null, 2)
  );
  console.log('Generated: analysis/migration-map.json');
}

/**
 * Main execution
 */
function main() {
  console.log('=== HTML Template Reorganization (Final) ===\n');

  // Step 1: Scan and collect all templates
  console.log('Scanning templates...');
  scanAndCollect(HTML_ROOT);
  console.log(`Found ${migrations.length} templates\n`);

  // Step 2: Print summary
  console.log('Categories:');
  Object.entries(byCategory)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .forEach(([cat, data]) => {
      console.log(`  ${data.name}: ${data.templates.length} templates`);
    });

  // Step 3: Remove old folders
  console.log('\nRemoving old folder structure...');
  removeOldFolders();

  // Step 4: Generate documentation
  console.log('\nGenerating documentation...');
  generateReadme(migrations.length);
  generateMigrationMap();

  // Step 5: Cleanup scripts
  const scriptsToRemove = ['reorganize-templates.js', 'fix-reorganization.js'];
  scriptsToRemove.forEach(script => {
    const scriptPath = path.join(HTML_ROOT, script);
    if (fs.existsSync(scriptPath)) {
      fs.unlinkSync(scriptPath);
      console.log(`Removed: ${script}`);
    }
  });

  console.log('\n=== Reorganization Complete ===');
}

// Run
if (require.main === module) {
  main();
}

module.exports = { main };
