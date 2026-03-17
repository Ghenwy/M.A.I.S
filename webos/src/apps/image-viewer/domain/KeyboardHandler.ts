/**
 * domain/KeyboardHandler.ts — Keyboard shortcuts for image viewer
 * Hexagonal architecture: domain layer — pure TypeScript, no framework imports
 */

export interface KeyboardActions {
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  navigatePrev: () => void;
  navigateNext: () => void;
  toggleInfo: () => void;
  toggleFullscreen: () => void;
  toggleSlideshow: () => void;
  actualSize: () => void;
}

export function createKeyboardHandler(actions: KeyboardActions): (e: KeyboardEvent) => void {
  return (e: KeyboardEvent) => {
    switch (e.key) {
      case '+':
      case '=':
        e.preventDefault();
        actions.zoomIn();
        break;
      case '-':
        e.preventDefault();
        actions.zoomOut();
        break;
      case '0':
      case 'r':
      case 'R':
        e.preventDefault();
        actions.resetZoom();
        break;
      case 'ArrowLeft':
        e.preventDefault();
        actions.navigatePrev();
        break;
      case 'ArrowRight':
        e.preventDefault();
        actions.navigateNext();
        break;
      case 'i':
      case 'I':
        e.preventDefault();
        actions.toggleInfo();
        break;
      case 'f':
      case 'F':
        e.preventDefault();
        actions.toggleFullscreen();
        break;
      case 's':
      case 'S':
        e.preventDefault();
        actions.toggleSlideshow();
        break;
      case '1':
        e.preventDefault();
        actions.actualSize();
        break;
    }
  };
}
