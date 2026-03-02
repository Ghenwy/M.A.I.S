import { Z_LAYERS } from '../wm/types';

export class Wallpaper {
  private el: HTMLElement;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.id = 'os-wallpaper';
    this.el.style.cssText = [
      'position: fixed',
      'inset: 0',
      `z-index: ${Z_LAYERS.BASE}`,
      'background: linear-gradient(135deg, var(--mais-navy), var(--mais-blue-dark))',
      'pointer-events: none',
    ].join(';');
    parent.appendChild(this.el);
  }

  setGradient(css: string): void {
    this.el.style.background = css;
  }

  setImage(url: string): void {
    this.el.style.background = `url(${url}) center / cover no-repeat`;
  }

  destroy(): void {
    this.el.remove();
  }
}

export function mountWallpaper(parent: HTMLElement): Wallpaper {
  return new Wallpaper(parent);
}
