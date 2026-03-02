import { Z_LAYERS } from '../wm/types';

/** Default MAIS branded wallpaper — served from public/wallpapers/ */
const DEFAULT_WALLPAPER = '/wallpapers/maiswp-hd.jpg';

export class Wallpaper {
  private el: HTMLElement;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.id = 'os-wallpaper';
    this.el.style.cssText = [
      'position: fixed',
      'top: 0',
      'left: 0',
      'right: 0',
      'bottom: 0',
      'width: 100vw',
      'height: 100vh',
      `z-index: ${Z_LAYERS.BASE}`,
      'background-repeat: no-repeat',
      'background-position: center bottom',
      'background-size: cover',
      `background-image: url(${DEFAULT_WALLPAPER})`,
      'opacity: 0.7',
      'pointer-events: none',
    ].join(';');
    parent.appendChild(this.el);
  }

  setGradient(css: string): void {
    this.el.style.background = css;
  }

  setImage(url: string): void {
    this.el.style.backgroundImage = `url(${url})`;
    this.el.style.backgroundSize = 'cover';
    this.el.style.backgroundPosition = 'center bottom';
    this.el.style.backgroundRepeat = 'no-repeat';
  }

  destroy(): void {
    this.el.remove();
  }
}

export function mountWallpaper(parent: HTMLElement): Wallpaper {
  return new Wallpaper(parent);
}
