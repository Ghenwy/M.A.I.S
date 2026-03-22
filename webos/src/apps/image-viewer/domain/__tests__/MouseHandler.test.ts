/**
 * domain/__tests__/MouseHandler.test.ts
 * Unit tests for MouseHandler — wheel and drag handlers
 * BDD/AAA pattern with Vitest
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createWheelHandler, createDragHandler } from '../MouseHandler';
import { ImageTransform } from '../../ImageTransform';

describe('MouseHandler', () => {
  let mockTransform: ImageTransform;
  let onUpdateMock: () => void;

  beforeEach(() => {
    // Arrange
    mockTransform = new ImageTransform();
    onUpdateMock = vi.fn() as unknown as () => void;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('createWheelHandler', () => {
    it('should zoom in when scrolling up with Ctrl key', () => {
      // Arrange
      const mockRect = {
        left: 100,
        top: 100,
        right: 900,
        bottom: 900,
        width: 800,
        height: 800,
        x: 100,
        y: 100,
        toJSON: () => ({})
      };
      const getContainerRect = () => mockRect;
      const zoomSpy = vi.spyOn(mockTransform, 'zoom');
      const wheelHandler = createWheelHandler(mockTransform, getContainerRect, onUpdateMock);

      // Act
      const event = new WheelEvent('wheel', {
        deltaY: -100,
        ctrlKey: true,
        clientX: 400,
        clientY: 400
      });
      const preventDefaultSpy = vi.spyOn(event, 'preventDefault');

      wheelHandler(event);

      // Assert
      expect(preventDefaultSpy).toHaveBeenCalled();
      expect(zoomSpy).toHaveBeenCalledWith(1, 300, 300);
      expect(onUpdateMock).toHaveBeenCalledOnce();
    });

    it('should zoom out when scrolling down with Ctrl key', () => {
      // Arrange
      const mockRect = {
        left: 100,
        top: 100,
        right: 900,
        bottom: 900,
        width: 800,
        height: 800,
        x: 100,
        y: 100,
        toJSON: () => ({})
      };
      const getContainerRect = () => mockRect;
      const zoomSpy = vi.spyOn(mockTransform, 'zoom');
      const wheelHandler = createWheelHandler(mockTransform, getContainerRect, onUpdateMock);

      // Act
      const event = new WheelEvent('wheel', {
        deltaY: 100,
        ctrlKey: true,
        clientX: 400,
        clientY: 400
      });

      wheelHandler(event);

      // Assert
      expect(zoomSpy).toHaveBeenCalledWith(-1, 300, 300);
      expect(onUpdateMock).toHaveBeenCalledOnce();
    });

    it('should zoom when Meta key is pressed (macOS)', () => {
      // Arrange
      const mockRect = {
        left: 0,
        top: 0,
        right: 800,
        bottom: 800,
        width: 800,
        height: 800,
        x: 0,
        y: 0,
        toJSON: () => ({})
      };
      const getContainerRect = () => mockRect;
      const zoomSpy = vi.spyOn(mockTransform, 'zoom');
      const wheelHandler = createWheelHandler(mockTransform, getContainerRect, onUpdateMock);

      // Act
      const event = new WheelEvent('wheel', {
        deltaY: -50,
        metaKey: true,
        clientX: 400,
        clientY: 400
      });

      wheelHandler(event);

      // Assert
      expect(zoomSpy).toHaveBeenCalled();
    });

    it('should not zoom without Ctrl or Meta key', () => {
      // Arrange
      const mockRect = {
        left: 0,
        top: 0,
        right: 800,
        bottom: 800,
        width: 800,
        height: 800,
        x: 0,
        y: 0,
        toJSON: () => ({})
      };
      const getContainerRect = () => mockRect;
      const zoomSpy = vi.spyOn(mockTransform, 'zoom');
      const wheelHandler = createWheelHandler(mockTransform, getContainerRect, onUpdateMock);

      // Act
      const event = new WheelEvent('wheel', {
        deltaY: -100,
        ctrlKey: false,
        clientX: 400,
        clientY: 400
      });
      const preventDefaultSpy = vi.spyOn(event, 'preventDefault');

      wheelHandler(event);

      // Assert
      expect(preventDefaultSpy).not.toHaveBeenCalled();
      expect(zoomSpy).not.toHaveBeenCalled();
      expect(onUpdateMock).not.toHaveBeenCalled();
    });

    it('should not zoom when container rect is undefined', () => {
      // Arrange
      const getContainerRect = () => undefined;
      const zoomSpy = vi.spyOn(mockTransform, 'zoom');
      const wheelHandler = createWheelHandler(mockTransform, getContainerRect, onUpdateMock);

      // Act
      const event = new WheelEvent('wheel', {
        deltaY: -100,
        ctrlKey: true,
        clientX: 400,
        clientY: 400
      });

      wheelHandler(event);

      // Assert
      expect(zoomSpy).not.toHaveBeenCalled();
      expect(onUpdateMock).not.toHaveBeenCalled();
    });

    it('should calculate zoom position correctly relative to container', () => {
      // Arrange
      const mockRect = {
        left: 50,
        top: 50,
        right: 850,
        bottom: 850,
        width: 800,
        height: 800,
        x: 50,
        y: 50,
        toJSON: () => ({})
      };
      const getContainerRect = () => mockRect;
      const zoomSpy = vi.spyOn(mockTransform, 'zoom');
      const wheelHandler = createWheelHandler(mockTransform, getContainerRect, onUpdateMock);

      // Act
      const event = new WheelEvent('wheel', {
        deltaY: -100,
        ctrlKey: true,
        clientX: 450,
        clientY: 350
      });

      wheelHandler(event);

      // Assert
      expect(zoomSpy).toHaveBeenCalledWith(1, 400, 300);
    });
  });

  describe('createDragHandler', () => {
    it('should not drag when zoom is 1 (fit)', () => {
      // Arrange
      const panSpy = vi.spyOn(mockTransform, 'pan');
      const dragHandler = createDragHandler(mockTransform, onUpdateMock);

      // Act
      const event = new MouseEvent('mousedown', {
        clientX: 100,
        clientY: 100
      });

      dragHandler(event);

      // Assert
      expect(panSpy).not.toHaveBeenCalled();
      expect(onUpdateMock).not.toHaveBeenCalled();
    });

    it('should setup drag handlers when zoom > 1', () => {
      // Arrange
      mockTransform.zoom(5, 400, 400); // Zoom to 150%
      const dragHandler = createDragHandler(mockTransform, onUpdateMock);
      const addEventListenerSpy = vi.spyOn(document, 'addEventListener');

      // Act
      const event = new MouseEvent('mousedown', {
        clientX: 100,
        clientY: 100
      });

      dragHandler(event);

      // Assert
      expect(addEventListenerSpy).toHaveBeenCalledWith('mousemove', expect.any(Function));
      expect(addEventListenerSpy).toHaveBeenCalledWith('mouseup', expect.any(Function));
    });

    it('should pan image on mouse move during drag', () => {
      // Arrange
      mockTransform.zoom(5, 400, 400); // Zoom to 150%
      const panSpy = vi.spyOn(mockTransform, 'pan');
      const dragHandler = createDragHandler(mockTransform, onUpdateMock);
      const addEventListenerSpy = vi.spyOn(document, 'addEventListener');

      // Act
      const mouseDownEvent = new MouseEvent('mousedown', {
        clientX: 100,
        clientY: 100
      });
      dragHandler(mouseDownEvent);

      // Get the mousemove handler that was registered
      const calls = addEventListenerSpy.mock.calls;
      const mouseMoveCall = calls.find(call => call[0] === 'mousemove');
      expect(mouseMoveCall).toBeDefined();

      if (mouseMoveCall) {
        const mouseMoveHandler = mouseMoveCall[1] as EventListener;
        const moveEvent = new MouseEvent('mousemove', {
          clientX: 150,
          clientY: 150
        });
        mouseMoveHandler(moveEvent);

        // Assert
        expect(panSpy).toHaveBeenCalledWith(50, 50);
        expect(onUpdateMock).toHaveBeenCalled();
      }
    });

    it('should remove event listeners on mouse up', () => {
      // Arrange
      mockTransform.zoom(5, 400, 400);
      const dragHandler = createDragHandler(mockTransform, onUpdateMock);
      const addEventListenerSpy = vi.spyOn(document, 'addEventListener');
      const removeEventListenerSpy = vi.spyOn(document, 'removeEventListener');

      // Act
      const mouseDownEvent = new MouseEvent('mousedown', {
        clientX: 100,
        clientY: 100
      });
      dragHandler(mouseDownEvent);

      const addCalls = addEventListenerSpy.mock.calls;
      const mouseUpCall = addCalls.find(call => call[0] === 'mouseup');
      expect(mouseUpCall).toBeDefined();

      if (mouseUpCall) {
        const mouseUpHandler = mouseUpCall[1] as EventListener;
        const upEvent = new MouseEvent('mouseup', {});
        mouseUpHandler(upEvent);

        // Assert
        expect(removeEventListenerSpy).toHaveBeenCalledWith('mousemove', expect.any(Function));
        expect(removeEventListenerSpy).toHaveBeenCalledWith('mouseup', expect.any(Function));
      }
    });

    it('should handle drag with incremental movement', () => {
      // Arrange
      mockTransform.zoom(3, 400, 400);
      const panSpy = vi.spyOn(mockTransform, 'pan');
      const dragHandler = createDragHandler(mockTransform, onUpdateMock);
      const addEventListenerSpy = vi.spyOn(document, 'addEventListener');

      // Act
      const mouseDownEvent = new MouseEvent('mousedown', {
        clientX: 100,
        clientY: 100
      });
      dragHandler(mouseDownEvent);

      const addCalls = addEventListenerSpy.mock.calls;
      const mouseMoveCall = addCalls.find(call => call[0] === 'mousemove');

      if (mouseMoveCall) {
        const mouseMoveHandler = mouseMoveCall[1] as EventListener;

        // First move
        mouseMoveHandler(new MouseEvent('mousemove', {
          clientX: 110,
          clientY: 110
        }));

        // Second move
        mouseMoveHandler(new MouseEvent('mousemove', {
          clientX: 115,
          clientY: 115
        }));

        // Assert
        expect(panSpy).toHaveBeenCalledTimes(2);
        expect(panSpy).toHaveBeenNthCalledWith(1, 10, 10);
        expect(panSpy).toHaveBeenNthCalledWith(2, 5, 5);
      }
    });

    it('should track drag start position correctly', () => {
      // Arrange
      mockTransform.zoom(2, 400, 400);
      const dragHandler = createDragHandler(mockTransform, onUpdateMock);
      const addEventListenerSpy = vi.spyOn(document, 'addEventListener');

      // Act
      const mouseDownEvent = new MouseEvent('mousedown', {
        clientX: 250,
        clientY: 350
      });
      dragHandler(mouseDownEvent);

      const addCalls = addEventListenerSpy.mock.calls;
      const mouseMoveCall = addCalls.find(call => call[0] === 'mousemove');

      if (mouseMoveCall) {
        const mouseMoveHandler = mouseMoveCall[1] as EventListener;
        const moveEvent = new MouseEvent('mousemove', {
          clientX: 260,
          clientY: 365
        });
        mouseMoveHandler(moveEvent);

        // Assert: delta should be relative to start position
        expect(mockTransform.getTransform().panX).not.toBe(0);
        expect(mockTransform.getTransform().panY).not.toBe(0);
      }
    });
  });

  describe('edge cases', () => {
    it('should handle zoom at minimum level (0.1)', () => {
      // Arrange
      mockTransform.zoom(-100, 400, 400); // Force to minimum
      const dragHandler = createDragHandler(mockTransform, onUpdateMock);

      // Act
      const event = new MouseEvent('mousedown', {
        clientX: 100,
        clientY: 100
      });

      dragHandler(event);

      // Assert: should not drag at 1x zoom
      expect(onUpdateMock).not.toHaveBeenCalled();
    });

    it('should handle zero delta wheel events', () => {
      // Arrange
      const mockRect = {
        left: 0,
        top: 0,
        right: 800,
        bottom: 800,
        width: 800,
        height: 800,
        x: 0,
        y: 0,
        toJSON: () => ({})
      };
      const getContainerRect = () => mockRect;
      const zoomSpy = vi.spyOn(mockTransform, 'zoom');
      const wheelHandler = createWheelHandler(mockTransform, getContainerRect, onUpdateMock);

      // Act
      const event = new WheelEvent('wheel', {
        deltaY: 0,
        ctrlKey: true,
        clientX: 400,
        clientY: 400
      });

      wheelHandler(event);

      // Assert: Still considers it as zoom out (delta = -1)
      expect(zoomSpy).toHaveBeenCalledWith(1, 400, 400);
    });
  });
});
