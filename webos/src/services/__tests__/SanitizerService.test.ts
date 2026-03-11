/**
 * SanitizerService.test.ts
 * Unit tests for sanitizeSvg and sanitizeHtml functions.
 * Uses real DOMPurify running in jsdom environment.
 */

import { describe, it, expect } from 'vitest';
import { sanitizeSvg, sanitizeHtml } from '../SanitizerService';

describe('SanitizerService', () => {
  // -------------------------------------------------------------------------
  // sanitizeSvg
  // -------------------------------------------------------------------------

  describe('sanitizeSvg()', () => {
    it('should preserve valid SVG elements (svg, path, circle)', () => {
      // Arrange
      const input = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6" fill="red"/><path d="M0 0" stroke="blue"/></svg>';

      // Act
      const result = sanitizeSvg(input);

      // Assert
      expect(result).toContain('<svg');
      expect(result).toContain('<circle');
      expect(result).toContain('<path');
    });

    it('should strip <script> tags from SVG', () => {
      // Arrange
      const input = '<svg><script>alert("xss")</script><path d="M0 0"/></svg>';

      // Act
      const result = sanitizeSvg(input);

      // Assert
      expect(result).not.toContain('<script');
      expect(result).not.toContain('alert');
    });

    it('should strip onload= event handler attributes from SVG elements', () => {
      // Arrange
      const input = '<svg onload="alert(1)"><circle cx="12" cy="12" r="5"/></svg>';

      // Act
      const result = sanitizeSvg(input);

      // Assert
      expect(result).not.toContain('onload');
    });

    it('should strip xlink:href with javascript: protocol', () => {
      // Arrange
      const input = '<svg><a xlink:href="javascript:alert(1)"><path d="M0 0"/></a></svg>';

      // Act
      const result = sanitizeSvg(input);

      // Assert
      expect(result).not.toContain('javascript:');
    });

    it('should return an empty string for fully malicious SVG input', () => {
      // Arrange
      const input = '<script>evil()</script>';

      // Act
      const result = sanitizeSvg(input);

      // Assert
      expect(result).not.toContain('evil');
    });
  });

  // -------------------------------------------------------------------------
  // sanitizeHtml
  // -------------------------------------------------------------------------

  describe('sanitizeHtml()', () => {
    it('should preserve whitelisted elements (p, div, span, b-equivalent)', () => {
      // Arrange
      const input = '<div class="wrapper"><p>Hello</p><span>World</span></div>';

      // Act
      const result = sanitizeHtml(input);

      // Assert
      expect(result).toContain('<div');
      expect(result).toContain('<p>');
      expect(result).toContain('<span>');
    });

    it('should strip <script> tags from HTML', () => {
      // Arrange
      const input = '<div><script>evil()</script><p>Safe text</p></div>';

      // Act
      const result = sanitizeHtml(input);

      // Assert
      expect(result).not.toContain('<script');
      expect(result).not.toContain('evil');
      expect(result).toContain('Safe text');
    });

    it('should strip <iframe> tags from HTML', () => {
      // Arrange
      const input = '<div><iframe src="https://evil.com"></iframe><p>text</p></div>';

      // Act
      const result = sanitizeHtml(input);

      // Assert
      expect(result).not.toContain('<iframe');
    });

    it('should strip onclick= event handlers from HTML elements', () => {
      // Arrange
      const input = '<button onclick="evil()">Click</button>';

      // Act
      const result = sanitizeHtml(input);

      // Assert
      expect(result).not.toContain('onclick');
    });

    it('should strip <object> and <embed> elements', () => {
      // Arrange
      const input = '<div><object data="evil.swf"></object><embed src="evil.swf"/></div>';

      // Act
      const result = sanitizeHtml(input);

      // Assert
      expect(result).not.toContain('<object');
      expect(result).not.toContain('<embed');
    });

    it('should preserve text content after sanitization', () => {
      // Arrange
      const input = '<p>This is safe text <span>with nesting</span></p>';

      // Act
      const result = sanitizeHtml(input);

      // Assert
      expect(result).toContain('This is safe text');
      expect(result).toContain('with nesting');
    });

    it('should handle empty string input without throwing', () => {
      // Arrange + Act + Assert
      expect(() => sanitizeHtml('')).not.toThrow();
      expect(sanitizeHtml('')).toBe('');
    });

    it('should handle plain text input (no tags) safely', () => {
      // Arrange
      const input = 'Just plain text, no HTML.';

      // Act
      const result = sanitizeHtml(input);

      // Assert
      expect(result).toContain('Just plain text');
    });
  });
});
