import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import DOMPurify from 'dompurify';

/**
 * XSS Security Test Suite - DOMPurify Integration
 *
 * Tests for XSS vulnerability prevention using DOMPurify with SVG allow list.
 * This suite verifies that malicious SVG content is properly sanitized while
 * preserving safe SVG elements and attributes.
 *
 * MAIS+ Security Rules Compliance:
 * - JS-DOMXSS-001: Sanitize with DOMPurify before DOM insertion
 * - SVG allow list matches SanitizerService configuration
 * - Zero tolerance for script/event handler injection
 */

// SVG Allow List matching SanitizerService
const SVG_ALLOW_LIST = {
  'svg': ['viewBox', 'fill', 'stroke', 'stroke-width'],
  'circle': ['cx', 'cy', 'r', 'fill'],
  'path': ['d', 'fill', 'stroke'],
  'polyline': ['points'],
  'line': ['x1', 'y1', 'x2', 'y2'],
  'rect': ['x', 'y', 'width', 'height'],
};

function sanitizeSvg(unsafe: string): string {
  return DOMPurify.sanitize(unsafe, {
    ALLOWED_TAGS: Object.keys(SVG_ALLOW_LIST),
    ALLOWED_ATTR: Object.values(SVG_ALLOW_LIST).flat(),
  });
}

describe('XSS Security Tests', () => {
  describe('Script Injection Prevention', () => {
    it('should strip script tags from SVG', () => {
      // Arrange
      const malicious = '<svg><script>alert("XSS")</script></svg>';

      // Act
      const result = sanitizeSvg(malicious);

      // Assert
      expect(result).not.toContain('script');
      expect(result).not.toContain('alert');
    });

    it('should remove on* event handlers', () => {
      // Arrange
      const malicious = '<svg onload="alert(1)"><circle cx="10" cy="10" r="5" onclick="steal()"/></svg>';

      // Act
      const result = sanitizeSvg(malicious);

      // Assert
      expect(result).not.toContain('onload');
      expect(result).not.toContain('onclick');
    });

    it('should block javascript: URLs', () => {
      // Arrange
      const malicious = '<svg><a xlink:href="javascript:alert(1)"><circle r="5"/></a></svg>';

      // Act
      const result = sanitizeSvg(malicious);

      // Assert
      expect(result).not.toContain('javascript:');
    });
  });

  describe('SVG Element Filtering', () => {
    it('should preserve safe SVG elements', () => {
      // Arrange
      const safe = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="blue"/></svg>';

      // Act
      const result = sanitizeSvg(safe);

      // Assert
      expect(result).toContain('svg');
      expect(result).toContain('circle');
      expect(result).toContain('cx="50"');
    });

    it('should remove foreignObject elements', () => {
      // Arrange
      const malicious = '<svg><foreignObject><body onload="alert(1)"></body></foreignObject></svg>';

      // Act
      const result = sanitizeSvg(malicious);

      // Assert
      expect(result).not.toContain('foreignObject');
    });

    it('should remove use elements with external references', () => {
      // Arrange
      const malicious = '<svg><use href="http://evil.com/malicious.svg#payload"/></svg>';

      // Act
      const result = sanitizeSvg(malicious);

      // Assert
      expect(result).not.toContain('evil.com');
    });
  });

  describe('Attribute Sanitization', () => {
    it('should preserve safe attributes', () => {
      // Arrange
      const safe = '<svg viewBox="0 0 100 100"><rect x="10" y="10" width="80" height="80" fill="red"/></svg>';

      // Act
      const result = sanitizeSvg(safe);

      // Assert
      expect(result).toContain('viewBox');
      expect(result).toContain('width="80"');
      expect(result).toContain('fill="red"');
    });

    it('should remove data-* attributes with code', () => {
      // Arrange
      const malicious = '<svg data-payload="&lt;script&gt;alert(1)&lt;/script&gt;"><circle r="5"/></svg>';

      // Act
      const result = sanitizeSvg(malicious);

      // Assert
      expect(result).not.toContain('data-payload');
    });
  });
});
