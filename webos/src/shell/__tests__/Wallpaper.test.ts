// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { Wallpaper, mountWallpaper } from '../Wallpaper';
import type { EventBus } from '../../ipc/types';

function expectHandlers(list: Array<(data: unknown) => void> | undefined): Array<(data: unknown) => void> {
  if (list) {
    return list;
  }
  throw new Error('Expected event handler list to exist');
}

function makeEventBus(): EventBus {
  const handlers: Map<string, Array<(data: unknown) => void>> = new Map();
  return {
    emit: vi.fn((event: string, data: unknown) => {
      (handlers.get(event) ?? []).forEach((h) => h(data));
    }),
    on: vi.fn((event: string, handler: (data: unknown) => void) => {
      if (!handlers.has(event)) handlers.set(event, []);
      expectHandlers(handlers.get(event)).push(handler);
      return () => {};
    }),
    once: vi.fn(),
  } as unknown as EventBus;
}

describe('Wallpaper', () => {
  it('should create #os-wallpaper element in parent', () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const wp = new Wallpaper(parent);
    expect(parent.querySelector('#os-wallpaper')).not.toBeNull();
    wp.destroy();
    document.body.removeChild(parent);
  });

  it('should remove element on destroy', () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const wp = new Wallpaper(parent);
    wp.destroy();
    expect(parent.querySelector('#os-wallpaper')).toBeNull();
    document.body.removeChild(parent);
  });

  it('should set backgroundImage via setImage', () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const wp = new Wallpaper(parent);
    wp.setImage('/wallpapers/test.jpg');
    const el = parent.querySelector<HTMLElement>('#os-wallpaper');
    expect(el?.style.backgroundImage).toContain('test.jpg');
    wp.destroy();
    document.body.removeChild(parent);
  });

  it('should set background via setGradient', () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const wp = new Wallpaper(parent);
    wp.setGradient('linear-gradient(red, blue)');
    const el = parent.querySelector<HTMLElement>('#os-wallpaper');
    expect(el?.style.background).toContain('gradient');
    wp.destroy();
    document.body.removeChild(parent);
  });

  it('should update backgroundImage on theme:change bus event', () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const bus = makeEventBus();
    const wp = new Wallpaper(parent, bus);
    (bus.emit as unknown as (event: string, data: unknown) => void)('theme:change', { mode: 'dark' });
    const el = parent.querySelector<HTMLElement>('#os-wallpaper');
    expect(el?.style.backgroundImage).toContain('dark');
    expect(el?.style.opacity).toBe('0.97');
    wp.destroy();
    document.body.removeChild(parent);
  });

  it('should start with a darker wallpaper opacity in dark mode', () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    document.documentElement.setAttribute('data-theme', 'dark');

    const wp = new Wallpaper(parent);
    const el = parent.querySelector<HTMLElement>('#os-wallpaper');

    expect(el?.style.opacity).toBe('0.97');

    wp.destroy();
    document.body.removeChild(parent);
    document.documentElement.removeAttribute('data-theme');
  });
});

describe('mountWallpaper', () => {
  it('should return a Wallpaper instance', () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const wp = mountWallpaper(parent);
    expect(wp).toBeInstanceOf(Wallpaper);
    wp.destroy();
    document.body.removeChild(parent);
  });
});
