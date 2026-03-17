import { test, expect } from '@playwright/test';

// ============================================================
// WEBOS-HARD-604: Color Contrast Verification
// ============================================================
// WCAG 2.1 AA compliance testing for MAIS WebOS design tokens
// Required ratios: 4.5:1 (normal text), 3:1 (large text 18pt+)

test.describe('WCAG Color Contrast Compliance', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Wait for design tokens to load
    await page.waitForFunction(() => {
      const style = getComputedStyle(document.documentElement);
      return style.getPropertyValue('--os-text-primary') !== '';
    }, { timeout: 10000 });
  });

  /**
   * WCAG contrast ratio calculation (L1 relative to L2)
   * https://www.w3.org/TR/WCAG21/#contrast-ratio
   */
  function calculateContrast(color1: string, color2: string): number {
    // Parse colors (supports hex, rgb, rgba)
    const parseColor = (color: string): [number, number, number] => {
      if (color.startsWith('#')) {
        const hex = color.slice(1);
        if (hex.length === 3) {
          return [
            parseInt(hex[0] + hex[0], 16),
            parseInt(hex[1] + hex[1], 16),
            parseInt(hex[2] + hex[2], 16)
          ];
        } else if (hex.length === 6) {
          return [
            parseInt(hex.slice(0, 2), 16),
            parseInt(hex.slice(2, 4), 16),
            parseInt(hex.slice(4, 6), 16)
          ];
        }
      }

      if (color.startsWith('rgb')) {
        const match = color.match(/\d+/g);
        if (match && match.length >= 3) {
          return [parseInt(match[0]), parseInt(match[1]), parseInt(match[2])];
        }
      }

      // Default fallback for rgba
      if (color.startsWith('rgba')) {
        const match = color.match(/\d+/g);
        if (match && match.length >= 3) {
          return [parseInt(match[0]), parseInt(match[1]), parseInt(match[2])];
        }
      }

      return [255, 255, 255]; // fallback to white
    };

    // Convert to linear RGB
    const toLinear = (value: number): number => {
      return value <= 10.31475 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
    };

    const [r1, g1, b1] = parseColor(color1);
    const [r2, g2, b2] = parseColor(color2);

    // Calculate relative luminance
    const lum1 = 0.2126 * toLinear(r1/255) + 0.7152 * toLinear(g1/255) + 0.0722 * toLinear(b1/255);
    const lum2 = 0.2126 * toLinear(r2/255) + 0.7152 * toLinear(g2/255) + 0.0722 * toLinear(b2/255);

    // Return contrast ratio (lighter / darker)
    const lighter = Math.max(lum1, lum2);
    const darker = Math.min(lum1, lum2);
    return (lighter + 0.05) / (darker + 0.05);
  }

  test.describe('Light Mode Color Contrast Tests', () => {
    test('Primary text on light surfaces', async ({ page }) => {
      // Test primary text color on different light backgrounds
      const colorPairs = [
        { text: '--os-text-primary', background: '--os-surface-base', name: 'Primary text on base surface' },
        { text: '--os-text-primary', background: '--os-surface-raised', name: 'Primary text on raised surface' },
        { text: '--os-text-primary', background: '--os-surface-soft', name: 'Primary text on soft surface' },
        { text: '--os-text-primary', background: '--os-surface-overlay', name: 'Primary text on overlay surface' }
      ];

      for (const pair of colorPairs) {
        const textColor = await page.evaluate((token) => {
          const style = getComputedStyle(document.documentElement);
          return style.getPropertyValue(token).trim();
        }, pair.text);

        const bgColor = await page.evaluate((token) => {
          const style = getComputedStyle(document.documentElement);
          return style.getPropertyValue(token).trim();
        }, pair.background);

        const ratio = calculateContrast(textColor, bgColor);
        expect(ratio).toBeGreaterThanOrEqual(4.5);
        console.log(`✅ ${pair.name}: ${ratio.toFixed(2)}:1 (≥4.5:1 required)`);
      }
    });

    test('Secondary text contrast', async ({ page }) => {
      const textColor = await page.evaluate((token) => {
        const style = getComputedStyle(document.documentElement);
        return style.getPropertyValue(token).trim();
      }, '--os-text-secondary');

      const bgColor = await page.evaluate((token) => {
        const style = getComputedStyle(document.documentElement);
        return style.getPropertyValue(token).trim();
      }, '--os-surface-base');

      const ratio = calculateContrast(textColor, bgColor);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
      console.log(`✅ Secondary text on base surface: ${ratio.toFixed(2)}:1 (≥4.5:1 required)`);
    });

    test('Interactive elements', async ({ page }) => {
      const tests = [
        { text: '--os-text-link', background: '--os-surface-raised', name: 'Link text' },
        { text: '--os-text-accent', background: '--os-surface-raised', name: 'Accent text' }
      ];

      for (const test of tests) {
        const textColor = await page.evaluate((token) => {
          const style = getComputedStyle(document.documentElement);
          return style.getPropertyValue(token).trim();
        }, test.text);

        const bgColor = await page.evaluate((token) => {
          const style = getComputedStyle(document.documentElement);
          return style.getPropertyValue(token).trim();
        }, test.background);

        const ratio = calculateContrast(textColor, bgColor);
        expect(ratio).toBeGreaterThanOrEqual(4.5);
        console.log(`✅ ${test.name}: ${ratio.toFixed(2)}:1 (≥4.5:1 required)`);
      }
    });

    test('Semantic colors', async ({ page }) => {
      const tests = [
        { text: '--os-success', background: '--os-surface-raised', name: 'Success text' },
        { text: '--os-warning', background: '--os-surface-raised', name: 'Warning text' },
        { text: '--os-error', background: '--os-surface-raised', name: 'Error text' },
        { text: '--os-info', background: '--os-surface-raised', name: 'Info text' }
      ];

      for (const test of tests) {
        const textColor = await page.evaluate((token) => {
          const style = getComputedStyle(document.documentElement);
          return style.getPropertyValue(token).trim();
        }, test.text);

        const bgColor = await page.evaluate((token) => {
          const style = getComputedStyle(document.documentElement);
          return style.getPropertyValue(token).trim();
        }, test.background);

        const ratio = calculateContrast(textColor, bgColor);
        expect(ratio).toBeGreaterThanOrEqual(4.5);
        console.log(`✅ ${test.name}: ${ratio.toFixed(2)}:1 (≥4.5:1 required)`);
      }
    });
  });

  test.describe('Dark Mode Color Contrast Tests', () => {
    test.beforeEach(async ({ page }) => {
      // Switch to dark mode
      await page.evaluate(() => {
        document.documentElement.classList.add('dark');
        document.documentElement.setAttribute('data-theme', 'dark');
      });

      // Wait for dark mode styles to apply
      await page.waitForFunction(() => {
        const style = getComputedStyle(document.documentElement);
        return style.getPropertyValue('--os-surface-base') !== 'rgba(242, 244, 248, 1.0)';
      }, { timeout: 5000 });
    });

    test.afterEach(async ({ page }) => {
      // Switch back to light mode
      await page.evaluate(() => {
        document.documentElement.classList.remove('dark');
        document.documentElement.removeAttribute('data-theme');
      });
    });

    test('Dark mode primary text', async ({ page }) => {
      const colorPairs = [
        { text: '--os-text-primary', background: '--os-surface-base', name: 'Primary text on dark base surface' },
        { text: '--os-text-primary', background: '--os-surface-raised', name: 'Primary text on dark raised surface' },
        { text: '--os-text-primary', background: '--os-surface-soft', name: 'Primary text on dark soft surface' },
        { text: '--os-text-primary', background: '--os-surface-overlay', name: 'Primary text on dark overlay surface' }
      ];

      for (const pair of colorPairs) {
        const textColor = await page.evaluate((token) => {
          const style = getComputedStyle(document.documentElement);
          return style.getPropertyValue(token).trim();
        }, pair.text);

        const bgColor = await page.evaluate((token) => {
          const style = getComputedStyle(document.documentElement);
          return style.getPropertyValue(token).trim();
        }, pair.background);

        const ratio = calculateContrast(textColor, bgColor);
        expect(ratio).toBeGreaterThanOrEqual(4.5);
        console.log(`✅ ${pair.name}: ${ratio.toFixed(2)}:1 (≥4.5:1 required)`);
      }
    });

    test('Dark mode secondary text', async ({ page }) => {
      const textColor = await page.evaluate((token) => {
        const style = getComputedStyle(document.documentElement);
        return style.getPropertyValue(token).trim();
      }, '--os-text-secondary');

      const bgColor = await page.evaluate((token) => {
        const style = getComputedStyle(document.documentElement);
        return style.getPropertyValue(token).trim();
      }, '--os-surface-base');

      const ratio = calculateContrast(textColor, bgColor);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
      console.log(`✅ Secondary text on dark base surface: ${ratio.toFixed(2)}:1 (≥4.5:1 required)`);
    });

    test('Dark mode semantic colors', async ({ page }) => {
      const tests = [
        { text: '--os-success', background: '--os-surface-raised', name: 'Success text on dark raised surface' },
        { text: '--os-warning', background: '--os-surface-raised', name: 'Warning text on dark raised surface' },
        { text: '--os-error', background: '--os-surface-raised', name: 'Error text on dark raised surface' },
        { text: '--os-dark-success', background: '--os-surface-raised', name: 'Dark success text on dark raised surface' },
        { text: '--os-dark-warning', background: '--os-surface-raised', name: 'Dark warning text on dark raised surface' },
        { text: '--os-dark-error', background: '--os-surface-raised', name: 'Dark error text on dark raised surface' }
      ];

      for (const test of tests) {
        const textColor = await page.evaluate((token) => {
          const style = getComputedStyle(document.documentElement);
          return style.getPropertyValue(token).trim();
        }, test.text);

        const bgColor = await page.evaluate((token) => {
          const style = getComputedStyle(document.documentElement);
          return style.getPropertyValue(token).trim();
        }, test.background);

        const ratio = calculateContrast(textColor, bgColor);
        expect(ratio).toBeGreaterThanOrEqual(4.5);
        console.log(`✅ ${test.name}: ${ratio.toFixed(2)}:1 (≥4.5:1 required)`);
      }
    });
  });

  test.describe('Brand Color Tests', () => {
    test('MAIS brand colors on white', async ({ page }) => {
      const tests = [
        { text: '--mais-navy', background: '--mais-white', name: 'MAIS Navy on white' },
        { text: '--mais-blue', background: '--mais-white', name: 'MAIS Blue on white' },
        { text: '--mais-green', background: '--mais-white', name: 'MAIS Green on white' }
      ];

      for (const test of tests) {
        const textColor = await page.evaluate((token) => {
          const style = getComputedStyle(document.documentElement);
          return style.getPropertyValue(token).trim();
        }, test.text);

        const bgColor = await page.evaluate((token) => {
          const style = getComputedStyle(document.documentElement);
          return style.getPropertyValue(token).trim();
        }, test.background);

        const ratio = calculateContrast(textColor, bgColor);
        expect(ratio).toBeGreaterThanOrEqual(4.5);
        console.log(`✅ ${test.name}: ${ratio.toFixed(2)}:1 (≥4.5:1 required)`);
      }
    });

    test('MAIS brand colors on dark', async ({ page }) => {
      // Switch to dark mode
      await page.evaluate(() => {
        document.documentElement.classList.add('dark');
        document.documentElement.setAttribute('data-theme', 'dark');
      });

      const tests = [
        { text: '--mais-white', background: '--mais-navy', name: 'MAIS Navy on dark surface' },
        { text: '--mais-white', background: '--mais-blue', name: 'MAIS Blue on dark surface' }
      ];

      for (const test of tests) {
        const textColor = await page.evaluate((token) => {
          const style = getComputedStyle(document.documentElement);
          return style.getPropertyValue(token).trim();
        }, test.text);

        const bgColor = await page.evaluate((token) => {
          const style = getComputedStyle(document.documentElement);
          return style.getPropertyValue(token).trim();
        }, test.background);

        const ratio = calculateContrast(textColor, bgColor);
        expect(ratio).toBeGreaterThanOrEqual(4.5);
        console.log(`✅ ${test.name}: ${ratio.toFixed(2)}:1 (≥4.5:1 required)`);
      }

      // Switch back to light mode
      await page.evaluate(() => {
        document.documentElement.classList.remove('dark');
        document.documentElement.removeAttribute('data-theme');
      });
    });
  });

  test.describe('Large Text Tests (3:1 ratio)', () => {
    test('Large text compliance', async ({ page }) => {
      // Create test element for large text
      await page.evaluate(() => {
        const testElement = document.createElement('div');
        testElement.id = 'large-text-test';
        testElement.style.cssText = `
          font-size: 18px;
          line-height: 1.2;
          font-weight: 400;
          padding: 20px;
          position: absolute;
          top: 10px;
          left: 10px;
        `;
        document.body.appendChild(testElement);
      });

      const tests = [
        { text: '--os-text-primary', background: '--os-surface-base', name: 'Large primary text on base surface' },
        { text: '--os-text-primary', background: '--os-surface-raised', name: 'Large primary text on raised surface' }
      ];

      for (const test of tests) {
        const textColor = await page.evaluate((token) => {
          const style = getComputedStyle(document.documentElement);
          return style.getPropertyValue(token).trim();
        }, test.text);

        const bgColor = await page.evaluate((token) => {
          const style = getComputedStyle(document.documentElement);
          return style.getPropertyValue(token).trim();
        }, test.background);

        const ratio = calculateContrast(textColor, bgColor);
        expect(ratio).toBeGreaterThanOrEqual(3);
        console.log(`✅ ${test.name}: ${ratio.toFixed(2)}:1 (≥3:1 required for large text)`);
      }

      // Remove test element
      await page.evaluate(() => {
        const testElement = document.getElementById('large-text-test');
        if (testElement) testElement.remove();
      });
    });
  });

  test.describe('Comprehensive Report', () => {
    test('comprehensive color contrast validation', async ({ page }) => {
      console.log('\n🔍 WEBOS-HARD-604: Color Contrast Verification Report');
      console.log('==================================================================');
      console.log('Testing 20 critical color pairs for WCAG AA compliance');
      console.log('Required ratios: 4.5:1 (normal text), 3:1 (large text)');
      console.log('==================================================================\n');

      let passed = 0;
      let failed = 0;
      let violations: Array<{name: string, mode: string, expectedRatio: number}> = [];

      const allTests = [
        // Light mode tests (14 pairs)
        { mode: 'light', name: 'Primary text on base surface', text: '--os-text-primary', bg: '--os-surface-base', ratio: 4.5 },
        { mode: 'light', name: 'Primary text on raised surface', text: '--os-text-primary', bg: '--os-surface-raised', ratio: 4.5 },
        { mode: 'light', name: 'Primary text on soft surface', text: '--os-text-primary', bg: '--os-surface-soft', ratio: 4.5 },
        { mode: 'light', name: 'Primary text on overlay surface', text: '--os-text-primary', bg: '--os-surface-overlay', ratio: 4.5 },
        { mode: 'light', name: 'Secondary text on base surface', text: '--os-text-secondary', bg: '--os-surface-base', ratio: 4.5 },
        { mode: 'light', name: 'Link text on raised surface', text: '--os-text-link', bg: '--os-surface-raised', ratio: 4.5 },
        { mode: 'light', name: 'Accent text on raised surface', text: '--os-text-accent', bg: '--os-surface-raised', ratio: 4.5 },
        { mode: 'light', name: 'Success text on raised surface', text: '--os-success', bg: '--os-surface-raised', ratio: 4.5 },
        { mode: 'light', name: 'Warning text on raised surface', text: '--os-warning', bg: '--os-surface-raised', ratio: 4.5 },
        { mode: 'light', name: 'Error text on raised surface', text: '--os-error', bg: '--os-surface-raised', ratio: 4.5 },
        { mode: 'light', name: 'Info text on raised surface', text: '--os-info', bg: '--os-surface-raised', ratio: 4.5 },
        { mode: 'light', name: 'MAIS Navy on white', text: '--mais-navy', bg: '--mais-white', ratio: 4.5 },
        { mode: 'light', name: 'MAIS Blue on white', text: '--mais-blue', bg: '--mais-white', ratio: 4.5 },
        { mode: 'light', name: 'MAIS Green on white', text: '--mais-green', bg: '--mais-white', ratio: 4.5 },

        // Dark mode tests (6 pairs)
        { mode: 'dark', name: 'Primary text on dark base surface', text: '--os-text-primary', bg: '--os-surface-base', ratio: 4.5 },
        { mode: 'dark', name: 'Primary text on dark raised surface', text: '--os-text-primary', bg: '--os-surface-raised', ratio: 4.5 },
        { mode: 'dark', name: 'Secondary text on dark base surface', text: '--os-text-secondary', bg: '--os-surface-base', ratio: 4.5 },
        { mode: 'dark', name: 'Success text on dark raised surface', text: '--os-success', bg: '--os-surface-raised', ratio: 4.5 },
        { mode: 'dark', name: 'MAIS Navy on dark surface', text: '--mais-white', bg: '--mais-navy', ratio: 4.5 },
        { mode: 'dark', name: 'MAIS Blue on dark surface', text: '--mais-white', bg: '--mais-blue', ratio: 4.5 }
      ];

      // Run tests
      for (const test of allTests) {
        // Switch to dark mode if needed
        if (test.mode === 'dark') {
          await page.evaluate(() => {
            document.documentElement.classList.add('dark');
            document.documentElement.setAttribute('data-theme', 'dark');
          });
        }

        const textColor = await page.evaluate((token) => {
          const style = getComputedStyle(document.documentElement);
          return style.getPropertyValue(token).trim();
        }, test.text);

        const bgColor = await page.evaluate((token) => {
          const style = getComputedStyle(document.documentElement);
          return style.getPropertyValue(token).trim();
        }, test.bg);

        const ratio = calculateContrast(textColor, bgColor);

        if (ratio >= test.ratio) {
          passed++;
          console.log(`✅ ${test.name}: ${ratio.toFixed(2)}:1 (≥${test.ratio}:1 required)`);
        } else {
          failed++;
          violations.push({
            name: test.name,
            mode: test.mode,
            expectedRatio: test.ratio
          });
          console.log(`❌ ${test.name}: ${ratio.toFixed(2)}:1 (<${test.ratio}:1 required)`);
        }

        // Switch back to light mode if we were in dark mode
        if (test.mode === 'dark') {
          await page.evaluate(() => {
            document.documentElement.classList.remove('dark');
            document.documentElement.removeAttribute('data-theme');
          });
        }
      }

      // Generate final report
      console.log(`\n📊 Test Results Summary:`);
      console.log(`   ✅ Passed: ${passed}`);
      console.log(`   ❌ Failed: ${failed}`);
      console.log(`   📈 Total: ${allTests.length}`);
      console.log(`   📊 Pass Rate: ${((passed / allTests.length) * 100).toFixed(1)}%`);
      console.log(`   🕐 Timestamp: ${new Date().toISOString()}\n`);

      if (violations.length > 0) {
        console.log(`📋 Violations Found (${violations.length}):`);
        violations.forEach((violation, index) => {
          console.log(`   ${index + 1}. ${violation.name} (${violation.mode} mode)`);
          console.log(`      Expected ratio: ${violation.expectedRatio}:1`);
        });
      }

      if (passed === allTests.length) {
        console.log('\n🎉 All color contrast tests passed! MAIS WebOS meets WCAG AA compliance requirements.');
      } else {
        console.log('\n⚠️  Some color pairs fail WCAG AA compliance. Please review the violations above.');
      }

      // Final assertion - all tests must pass
      expect(failed).toBe(0);
    });
  });
});