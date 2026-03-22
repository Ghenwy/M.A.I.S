/**
 * domain/__tests__/ImageViewerState.test.ts
 * Unit tests for ImageViewerState — core state management
 * BDD/AAA pattern with Vitest
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ImageViewerState } from '../ImageViewerState';
import { ImageTransform } from '../../ImageTransform';

describe('ImageViewerState', () => {
  let imageViewerState: ImageViewerState;
  let mockTransform: ImageTransform;

  beforeEach(() => {
    // Arrange
    mockTransform = new ImageTransform();
    imageViewerState = new ImageViewerState(mockTransform, [
      '/path/to/image1.jpg',
      '/path/to/image2.jpg',
      '/path/to/image3.jpg'
    ]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('initialization', () => {
    it('should initialize with default state', () => {
      // Arrange
      const state = new ImageViewerState(mockTransform, []);

      // Act & Assert
      expect(state.imageState.path).toBe('');
      expect(state.imageState.url).toBe('');
      expect(state.imageState.loading).toBe(false);
      expect(state.imageState.error).toBe('');
      expect(state.imageState.naturalWidth).toBe(0);
      expect(state.imageState.naturalHeight).toBe(0);
      expect(state.currentIndex).toBe(0);
      expect(state.showInfo).toBe(false);
    });

    it('should accept an image list in constructor', () => {
      // Arrange
      const imageList = ['/img1.jpg', '/img2.jpg'];
      const state = new ImageViewerState(mockTransform, imageList);

      // Act & Assert
      expect(state.navigationState.totalCount).toBe(2);
    });
  });

  describe('loadImage', () => {
    it('should set loading state and encode path in URL', () => {
      // Arrange
      const testPath = '/path/to/my image.jpg';

      // Act
      imageViewerState.loadImage(testPath);

      // Assert
      expect(imageViewerState.imageState.path).toBe(testPath);
      expect(imageViewerState.imageState.loading).toBe(true);
      expect(imageViewerState.imageState.error).toBe('');
      expect(imageViewerState.imageState.url).toBe(
        '/api/fs/raw?path=' + encodeURIComponent(testPath)
      );
    });

    it('should clear previous error when loading new image', () => {
      // Arrange
      imageViewerState.imageState.error = 'Previous error';
      const testPath = '/new/image.jpg';

      // Act
      imageViewerState.loadImage(testPath);

      // Assert
      expect(imageViewerState.imageState.error).toBe('');
    });

    it('should reset transform when loading image', () => {
      // Arrange
      const resetSpy = vi.spyOn(mockTransform, 'reset');

      // Act
      imageViewerState.loadImage('/test.jpg');

      // Assert
      expect(resetSpy).toHaveBeenCalledOnce();
    });

    it('should handle paths with special characters', () => {
      // Arrange
      const pathWithSpecial = '/path/with spaces & special=chars?.jpg';

      // Act
      imageViewerState.loadImage(pathWithSpecial);

      // Assert
      expect(imageViewerState.imageState.path).toBe(pathWithSpecial);
      expect(imageViewerState.imageState.url).toContain('%2F'); // URL encoded
      expect(imageViewerState.imageState.url).toContain('%20'); // Space encoded
    });
  });

  describe('loadByIndex', () => {
    it('should load image at given index', () => {
      // Arrange
      const loadImageSpy = vi.spyOn(imageViewerState, 'loadImage');

      // Act
      imageViewerState.loadByIndex(1);

      // Assert
      expect(imageViewerState.currentIndex).toBe(1);
      expect(loadImageSpy).toHaveBeenCalledWith('/path/to/image2.jpg');
    });

    it('should not load image when index is negative', () => {
      // Arrange
      const loadImageSpy = vi.spyOn(imageViewerState, 'loadImage');

      // Act
      imageViewerState.loadByIndex(-1);

      // Assert
      expect(loadImageSpy).not.toHaveBeenCalled();
      expect(imageViewerState.currentIndex).toBe(0);
    });

    it('should not load image when index exceeds list length', () => {
      // Arrange
      const loadImageSpy = vi.spyOn(imageViewerState, 'loadImage');

      // Act
      imageViewerState.loadByIndex(10);

      // Assert
      expect(loadImageSpy).not.toHaveBeenCalled();
      expect(imageViewerState.currentIndex).toBe(0);
    });

    it('should load image at boundary indices', () => {
      // Arrange
      const loadImageSpy = vi.spyOn(imageViewerState, 'loadImage');

      // Act
      imageViewerState.loadByIndex(2);

      // Assert
      expect(imageViewerState.currentIndex).toBe(2);
      expect(loadImageSpy).toHaveBeenCalledWith('/path/to/image3.jpg');
    });
  });

  describe('handleImageLoad', () => {
    it('should set natural dimensions and clear loading state', () => {
      // Arrange
      imageViewerState.imageState.loading = true;

      // Act
      imageViewerState.handleImageLoad(1920, 1080);

      // Assert
      expect(imageViewerState.imageState.loading).toBe(false);
      expect(imageViewerState.imageState.naturalWidth).toBe(1920);
      expect(imageViewerState.imageState.naturalHeight).toBe(1080);
      expect(imageViewerState.imageState.error).toBe('');
    });

    it('should clear any previous error on successful load', () => {
      // Arrange
      imageViewerState.imageState.error = 'File not found';

      // Act
      imageViewerState.handleImageLoad(800, 600);

      // Assert
      expect(imageViewerState.imageState.error).toBe('');
    });

    it('should handle zero dimensions', () => {
      // Arrange & Act
      imageViewerState.handleImageLoad(0, 0);

      // Assert
      expect(imageViewerState.imageState.naturalWidth).toBe(0);
      expect(imageViewerState.imageState.naturalHeight).toBe(0);
    });

    it('should handle very large dimensions', () => {
      // Arrange & Act
      imageViewerState.handleImageLoad(100000, 100000);

      // Assert
      expect(imageViewerState.imageState.naturalWidth).toBe(100000);
      expect(imageViewerState.imageState.naturalHeight).toBe(100000);
    });
  });

  describe('handleImageError', () => {
    it('should set error message and clear loading state', () => {
      // Arrange
      imageViewerState.imageState.loading = true;

      // Act
      imageViewerState.handleImageError('File not found');

      // Assert
      expect(imageViewerState.imageState.error).toBe('File not found');
      expect(imageViewerState.imageState.loading).toBe(false);
    });

    it('should replace previous error with new one', () => {
      // Arrange
      imageViewerState.imageState.error = 'Old error';

      // Act
      imageViewerState.handleImageError('New error');

      // Assert
      expect(imageViewerState.imageState.error).toBe('New error');
    });

    it('should handle empty error message', () => {
      // Arrange & Act
      imageViewerState.handleImageError('');

      // Assert
      expect(imageViewerState.imageState.error).toBe('');
    });
  });

  describe('navigation — hasPrev getter', () => {
    it('should return false when at first image', () => {
      // Arrange
      imageViewerState.currentIndex = 0;

      // Act & Assert
      expect(imageViewerState.hasPrev).toBe(false);
    });

    it('should return true when not at first image', () => {
      // Arrange
      imageViewerState.currentIndex = 1;

      // Act & Assert
      expect(imageViewerState.hasPrev).toBe(true);
    });

    it('should return false when list has single image', () => {
      // Arrange
      const singleImage = new ImageViewerState(mockTransform, ['/single.jpg']);

      // Act & Assert
      expect(singleImage.hasPrev).toBe(false);
    });

    it('should return false when list is empty', () => {
      // Arrange
      const emptyState = new ImageViewerState(mockTransform, []);

      // Act & Assert
      expect(emptyState.hasPrev).toBe(false);
    });
  });

  describe('navigation — hasNext getter', () => {
    it('should return true when not at last image', () => {
      // Arrange
      imageViewerState.currentIndex = 0;

      // Act & Assert
      expect(imageViewerState.hasNext).toBe(true);
    });

    it('should return false when at last image', () => {
      // Arrange
      imageViewerState.currentIndex = 2;

      // Act & Assert
      expect(imageViewerState.hasNext).toBe(false);
    });

    it('should return false when list has single image', () => {
      // Arrange
      const singleImage = new ImageViewerState(mockTransform, ['/single.jpg']);

      // Act & Assert
      expect(singleImage.hasNext).toBe(false);
    });

    it('should return false when list is empty', () => {
      // Arrange
      const emptyState = new ImageViewerState(mockTransform, []);

      // Act & Assert
      expect(emptyState.hasNext).toBe(false);
    });
  });

  describe('navigationState getter', () => {
    it('should return complete navigation state', () => {
      // Arrange
      imageViewerState.currentIndex = 1;

      // Act
      const state = imageViewerState.navigationState;

      // Assert
      expect(state.hasPrev).toBe(true);
      expect(state.hasNext).toBe(true);
      expect(state.currentIndex).toBe(1);
      expect(state.totalCount).toBe(3);
    });

    it('should reflect current boundaries in navigation state', () => {
      // Arrange
      imageViewerState.currentIndex = 0;

      // Act
      const state = imageViewerState.navigationState;

      // Assert
      expect(state.hasPrev).toBe(false);
      expect(state.hasNext).toBe(true);
    });
  });

  describe('state immutability', () => {
    it('should not mutate imageState reference when accessed multiple times', () => {
      // Arrange
      const firstAccess = imageViewerState.imageState;

      // Act
      imageViewerState.loadImage('/test.jpg');
      const secondAccess = imageViewerState.imageState;

      // Assert
      expect(firstAccess).toBe(secondAccess); // Same reference
      expect(secondAccess.path).toBe('/test.jpg');
    });
  });
});
