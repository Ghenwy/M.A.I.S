import { test, expect } from '@playwright/test';

test('Detailed analysis of localhost:5173', async ({ page }) => {
  const consoleLogs: any[] = [];
  page.on('console', msg => {
    consoleLogs.push({
      type: msg.type(),
      text: msg.text(),
      location: msg.location()
    });
  });

  const pageErrors: any[] = [];
  page.on('pageerror', err => {
    pageErrors.push({ message: err.message, stack: err.stack });
  });

  await page.goto('http://localhost:5173', { waitUntil: 'networkidle', timeout: 10000 });
  await page.waitForTimeout(1500);

  // Get all visible elements
  const pageAnalysis = await page.evaluate(() => {
    return {
      title: document.title,
      url: window.location.href,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      body: {
        childCount: document.body.children.length,
        innerHTML_length: document.body.innerHTML.length,
        textContent: document.body.textContent?.trim().substring(0, 300) || 'EMPTY'
      },
      buttons: Array.from(document.querySelectorAll('button')).map(b => ({
        text: b.textContent?.trim(),
        class: b.className,
        id: b.id,
        visible: b.offsetHeight > 0
      })),
      icons: Array.from(document.querySelectorAll('[class*="icon"], svg')).length,
      headings: Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6')).map(h => ({
        level: h.tagName,
        text: h.textContent?.trim()
      })),
      images: Array.from(document.querySelectorAll('img')).map(img => ({
        src: img.src.substring(img.src.length - 50),
        alt: img.alt || 'NO ALT',
        visible: img.offsetHeight > 0
      })),
      forms: Array.from(document.querySelectorAll('form, input, textarea')).length,
      links: Array.from(document.querySelectorAll('a')).map(a => ({
        text: a.textContent?.trim(),
        href: a.href.substring(a.href.length - 50),
        visible: a.offsetHeight > 0
      })).slice(0, 5),
      errorElements: Array.from(document.querySelectorAll('[role="alert"], .error, [class*="error"]'))
        .filter(e => (e.textContent?.trim() || '').length > 0)
        .map(e => ({ text: e.textContent?.trim().substring(0, 100), class: e.className }))
    };
  });

  console.log('\n========== DETAILED PAGE ANALYSIS ==========');
  console.log('Page Title:', pageAnalysis.title);
  console.log('URL:', pageAnalysis.url);
  console.log('Viewport:', pageAnalysis.viewport);
  console.log('\nBody Structure:');
  console.log('  - Child Elements:', pageAnalysis.body.childCount);
  console.log('  - HTML Size:', pageAnalysis.body.innerHTML_length, 'bytes');
  console.log('  - Text Preview:', pageAnalysis.body.textContent.substring(0, 100));
  console.log('\nUI Elements Found:');
  console.log('  - Buttons:', pageAnalysis.buttons.length);
  pageAnalysis.buttons.forEach((b, i) => {
    console.log(`    [${i+1}] "${b.text}" (visible: ${b.visible})`);
  });
  console.log('  - Icons/SVGs:', pageAnalysis.icons);
  console.log('  - Headings:', pageAnalysis.headings.length);
  pageAnalysis.headings.forEach(h => {
    console.log(`    - ${h.level}: ${h.text}`);
  });
  console.log('  - Images:', pageAnalysis.images.length);
  pageAnalysis.images.forEach((img, i) => {
    console.log(`    [${i+1}] ${img.src} (alt: "${img.alt}", visible: ${img.visible})`);
  });
  console.log('  - Forms/Inputs:', pageAnalysis.forms);
  console.log('  - Links:', pageAnalysis.links.length);
  pageAnalysis.links.forEach((link, i) => {
    console.log(`    [${i+1}] ${link.text} -> ${link.href}`);
  });

  console.log('\nConsole Output:');
  console.log(`  Total Messages: ${consoleLogs.length}`);
  consoleLogs.forEach((log, i) => {
    console.log(`  [${i+1}] ${log.type.toUpperCase()}: ${log.text.substring(0, 150)}`);
  });

  if (pageErrors.length > 0) {
    console.log('\nPage Errors:');
    pageErrors.forEach((err, i) => {
      console.log(`  [${i+1}] ${err.message}`);
    });
  } else {
    console.log('\nNo JavaScript errors detected.');
  }

  if (pageAnalysis.errorElements.length > 0) {
    console.log('\nError Elements in DOM:');
    pageAnalysis.errorElements.forEach((err, i) => {
      console.log(`  [${i+1}] ${err.text}`);
    });
  } else {
    console.log('\nNo error elements found in DOM.');
  }

  console.log('===========================================\n');
});
