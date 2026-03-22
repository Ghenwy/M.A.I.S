/**
 * domain/InputHandlers.ts — Composite input handlers for image viewer
 * Hexagonal architecture: domain layer — pure TypeScript, no framework imports
 */

import { createKeyboardHandler, type KeyboardActions } from './KeyboardHandler';
import { createWheelHandler, createDragHandler } from './MouseHandler';
import type { ImageTransform } from '../ImageTransform';

// Re-export for convenience
export type { KeyboardActions } from './KeyboardHandler';

export interface InputHandlerConfig {
  transform: ImageTransform;
  getContainerRect: () => DOMRect | undefined;
  onUpdate: () => void;
  actions: KeyboardActions;
}

export function createInputHandlers(config: InputHandlerConfig) {
  return {
    keyboard: createKeyboardHandler(config.actions),
    wheel: createWheelHandler(config.transform, config.getContainerRect, config.onUpdate),
    drag: createDragHandler(config.transform, config.onUpdate)
  };
}
