// @vitest-environment node
/**
 * The WebOS html plugin: WEBOS_ROOT in index.html, and no start under plain
 * `vite dev` (the /api routes and their guard live in the WebOS server).
 */
import { describe, expect, it } from 'vitest';
import * as path from 'node:path';
import { injectWebosRoot, webosHtmlPlugin } from '../webos-html-plugin.ts';

type HtmlHook = (html: string) => string;
type ServerHook = (server: unknown) => void;

describe('webosHtmlPlugin', () => {
  it('should inject WEBOS_ROOT, the parent of the working directory, right after <head>', () => {
    const plugin = webosHtmlPlugin();
    const transform = plugin.transformIndexHtml as HtmlHook;

    const html = transform('<html><head><title>x</title></head></html>');

    const expected = `<head>\n  <script>window.WEBOS_ROOT=${JSON.stringify(path.resolve('..'))};</script><title>`;
    expect(html).toContain(expected);
  });

  it('should only apply while serving, so a build never bakes in the build machine path', () => {
    const plugin = webosHtmlPlugin();

    expect(plugin.apply).toBe('serve');
  });

  it('should escape < so that no path can close the script element', () => {
    const html = injectWebosRoot('<head></head>', '/x</script><script>alert(1)//');

    expect(html).not.toContain('</script><script>alert');
    expect(html).toContain('\\u003c/script>');
  });

  it('should refuse to start under plain vite dev, where Vite owns the HTTP server', () => {
    const plugin = webosHtmlPlugin();
    const configureServer = plugin.configureServer as ServerHook;

    expect(() => configureServer({ httpServer: {} })).toThrow(/pnpm dev/);
  });

  it('should start inside the WebOS server (middlewareMode, no httpServer)', () => {
    const plugin = webosHtmlPlugin();
    const configureServer = plugin.configureServer as ServerHook;

    expect(() => configureServer({ httpServer: null })).not.toThrow();
  });
});
