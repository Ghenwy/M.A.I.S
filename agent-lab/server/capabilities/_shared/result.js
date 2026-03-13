/**
 * @template T
 * @param {T} value
 * @returns {{ ok: true, value: T }}
 */
export function ok(value) {
  return { ok: true, value };
}

/**
 * @template E
 * @param {E} error
 * @returns {{ ok: false, error: E }}
 */
export function err(error) {
  return { ok: false, error };
}
