/**
 * Global Window augmentation for WebOS runtime properties.
 *
 * L-11 fix: replaces scattered `(window as any).WEBOS_ROOT` casts with
 * a proper ambient type declaration.
 */

interface Window {
  /** Absolute path to the MAIS project root, injected by vite-fs-plugin.ts transformIndexHtml. */
  WEBOS_ROOT?: string;
}
