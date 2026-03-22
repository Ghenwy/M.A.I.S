import { Z_LAYERS } from '../wm/types';
import type { EventBus } from '../ipc/types';

const WALLPAPERS: Record<string, string> = {
  light: '/wallpapers/maiswp-hd.jpg',
  dark: '/wallpapers/dark-abstract.jpg',
};

const WALLPAPER_OPACITY = {
  light: '0.7',
  dark: '0.97',
} as const;

export class Wallpaper {
  private el: HTMLElement;

  constructor(parent: HTMLElement, bus?: EventBus) {
    const initial = document.documentElement.getAttribute('data-theme') || 'light';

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
      `background-image: url(${WALLPAPERS[initial] || WALLPAPERS.light})`,
      `opacity: ${initial === 'dark' ? WALLPAPER_OPACITY.dark : WALLPAPER_OPACITY.light}`,
      'pointer-events: none',
      'transition: background-image 0.6s ease, opacity 0.6s ease',
    ].join(';');
    parent.appendChild(this.el);

    if (bus) {
      bus.on('theme:change', ({ mode }) => {
        const wp = WALLPAPERS[mode] || WALLPAPERS.light;
        this.el.style.opacity = mode === 'dark' ? WALLPAPER_OPACITY.dark : WALLPAPER_OPACITY.light;
        this.setImage(wp);
      });
    }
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

export function mountWallpaper(parent: HTMLElement, bus?: EventBus): Wallpaper {
  return new Wallpaper(parent, bus);
}
