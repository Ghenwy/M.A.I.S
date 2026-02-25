// Remove templates with quality score < 80
// Generated: 2026-02-18
// Templates to remove: 88 (score 60-79)

const fs = require('fs');
const path = require('path');

const templatesToRemove = [
  // Score 79 (5 templates)
  'advanced/blog/m6/index.html',
  'advanced/directory/m6-price-comparison.html',
  'advanced/directory/m7-feature-matrix.html',
  'mid/ecommerce/m5/index.html',
  'ultra/saas/m10/index.html',

  // Score 78 (7 templates)
  'advanced/ecommerce/m7/index.html',
  'advanced/onepager/m9/index.html',
  'mid/corporate/m10/index.html',
  'mid/ecommerce/m10/index.html',
  'ultra/ecommerce/m5-account-dashboard.html',
  'ultra/saas/m4/index.html',
  'ultra/saas/m6/index.html',
  'ultra/webapp/m3-signup.html',

  // Score 77 (4 templates)
  'advanced/blog/m9/index.html',
  'advanced/booking/m5-payment-step.html',
  'mid/portfolio/m6/index.html',
  'ultra/saas/m5/index.html',

  // Score 76 (4 templates)
  'advanced/directory/m4-map-placeholder.html',
  'advanced/onepager/m10/index.html',
  'advanced/portfolio/m10-lead-capture.html',
  'advanced/booking/m4-guest-information.html',

  // Score 75 (8 templates)
  'advanced/m8/index.html',
  'mid/booking/mi/index.html',
  'mid/directoy/m10/index.html',
  'mid/directoy/m8/index.html',
  'mid/webapp/m1/index.html',
  'mid/webapp/m6/index.html',
  'mid/webapp/m7/index.html',
  'ultra/webapp/m2-login.html',

  // Score 74 (6 templates)
  'advanced/community/m10-private-messaging.html',
  'advanced/directory/m10-sponsored-listings.html',
  'advanced/saas/m4-trial-activation.html',
  'mid/portfolio/m9/index.html',
  'mid/webapp/m8/index.html',
  'ultra/corpo/m10-privacy.html',

  // Score 73 (8 templates)
  'advanced/booking/m2-availability-grid.html',
  'advanced/booking/m7-cancellation-policy.html',
  'advanced/m10/index.html',
  'mid/media/m10/index.html',
  'mid/webapp/m2/index.html',
  'mid/webapp/m3/index.html',
  'ultra/saas/m7/index.html',
  'ultra/saas/m9/index.html',

  // Score 72 (1 template)
  'ultra/ecommerce/m7-product-comparison.html',

  // Score 71 (1 template)
  'ultra/ecommerce/m10-reviews.html',

  // Score 70 (1 template)
  'ultra/ecommerce/m9-order-confirmation.html',

  // Score 69 (2 templates)
  'mid/portfolio/m5/index.html',
  'mid/saas/m6/index.html',

  // Score 68 (5 templates)
  'mid/media/m2/index.html',
  'mid/media/m7/index.html',
  'mid/portfolio/m2/index.html',
  'mid/saas/m1/index.html',
  'mid/saas/m4/index.html',

  // Score 68 (cont)
  'mid/saas/m5/index.html',

  // Score 67 (3 templates)
  'advanced/booking/m10-loyalty-program.html',
  'mid/portfolio/m4/index.html',
  'mid/portfolio/m8/index.html',

  // Score 66 (4 templates)
  'advanced/booking/m9-reviews-post-stay.html',
  'mid/media/m6/index.html',
  'mid/saas/m10/index.html',
  'mid/saas/m9/index.html',

  // Score 65 (7 templates)
  'advanced/booking/m6-confirmation.html',
  'basic/template-mais-admin.html',
  'mid/booking/m3/index.html',
  'mid/booking/m5/index.html',
  'mid/booking/m6/index.html',
  'mid/booking/m9/index.html',
  'mid/saas/m8/index.html',

  // Score 64 (1 template)
  'mid/portfolio/m10/index.html',

  // Score 63 (2 templates)
  'mid/community/m10/index.html',
  'mid/portfolio/m1/index.html',

  // Score 62 (1 template)
  'mid/media/m3/index.html',

  // Score 61 (3 templates)
  'mid/community/m6/index.html',
  'mid/saas/m2/index.html',
  'mid/webapp/m10/index.html',

  // Score 60 (8 templates)
  'advanced/booking/m8-booking-management.html',
  'basic/template-mais-dashboard.html',
  'basic/template-mais-dev.html',
  'basic/template-mais-saas.html',
  'mid/booking/m10/index.html',
  'mid/booking/m7/index.html',
  'mid/booking/m8/index.html',
  'mid/community/m7/index.html',
  'mid/community/m8/index.html',
  'mid/ecommerce/m7/index.html',
  'mid/ecommerce/m9/index.html',

  // Score 50 (REVIEW - 2 templates)
  'basic/template-free-creative.html',
  'basic/template-free-typography.html',

  // Score 45 (already removed)
  // 'basic/template-free-interactive.html'
];

const basePath = '.claude/core/templates/html';
let removed = 0;
let errors = [];

console.log(`Removing ${templatesToRemove.length} templates with quality score < 80...\n`);

templatesToRemove.forEach(template => {
  const fullPath = path.join(basePath, template);
  try {
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
      removed++;
      console.log(`[OK] Removed: ${template}`);
    } else {
      console.log(`[SKIP] Not found: ${template}`);
    }
  } catch (error) {
    errors.push({ template, error: error.message });
    console.log(`[ERROR] Failed: ${template} - ${error.message}`);
  }
});

console.log(`\n=== Summary ===`);
console.log(`Total to remove: ${templatesToRemove.length}`);
console.log(`Successfully removed: ${removed}`);
console.log(`Errors: ${errors.length}`);
console.log(`Not found: ${templatesToRemove.length - removed - errors.length}`);

// Save log
const logPath = 'removal-log.json';
fs.writeFileSync(logPath, JSON.stringify({
  timestamp: new Date().toISOString(),
  total: templatesToRemove.length,
  removed,
  errors,
  remaining: 313 - removed
}, null, 2));

console.log(`\nLog saved to: ${logPath}`);
