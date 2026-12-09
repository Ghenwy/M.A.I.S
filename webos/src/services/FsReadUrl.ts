/**
 * URL to read a file that may legitimately not exist yet: first run,
 * framework not initialised, report not generated.
 *
 * With `optional=1` the server answers HTTP 200 and the usual
 * `{ ok: false, error: { code: 'FS_NOT_FOUND' } }` envelope instead of 404,
 * so an expected absence is not logged by the browser as a failed request.
 * Callers keep branching on `ok` exactly as before.
 */
export function optionalFileReadUrl(absolutePath: string): string {
  const encodedPath = encodeURIComponent(absolutePath);
  return `/api/fs/read?path=${encodedPath}&optional=1`;
}
