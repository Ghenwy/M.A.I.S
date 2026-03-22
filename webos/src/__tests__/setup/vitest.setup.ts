/**
 * Global vitest setup — runs before any test module is imported.
 *
 * Two jsdom gaps patched here:
 *
 * 1. window.matchMedia — svelte/motion exports `prefersReducedMotion` as a
 *    module-level constant that instantiates MediaQuery (via window.matchMedia)
 *    when svelte/motion is first imported. jsdom does not implement
 *    window.matchMedia, so we stub it before any Svelte component that uses
 *    spring() or svelte/motion is loaded.
 *
 * 2. Element.prototype.animate — Svelte transitions (fly, fade, etc.) use the
 *    Web Animations API (element.animate). jsdom does not implement it. We stub
 *    it with a no-op that returns a minimal Animation-like object so that
 *    transition:fly on rendered components does not throw in tests.
 */

if (typeof window !== 'undefined' && !window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string): MediaQueryList =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList,
  });
}

if (typeof Element !== 'undefined' && !Element.prototype.animate) {
  Element.prototype.animate = function (_keyframes: unknown, _options?: unknown) {
    return {
      cancel: () => {},
      finish: () => {},
      pause: () => {},
      play: () => {},
      reverse: () => {},
      persist: () => {},
      commitStyles: () => {},
      updatePlaybackRate: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
      currentTime: 0,
      effect: null,
      finished: Promise.resolve({} as Animation),
      id: '',
      pending: false,
      playState: 'finished' as AnimationPlayState,
      playbackRate: 1,
      ready: Promise.resolve({} as Animation),
      replaceState: 'active' as AnimationReplaceState,
      startTime: 0,
      timeline: null,
      oncancel: null,
      onfinish: null,
      onremove: null,
    } as unknown as Animation;
  };
}
