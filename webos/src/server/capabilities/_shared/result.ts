import type { CapabilityError } from './errors.ts';

export type Result<T, E = CapabilityError> =
  | { ok: true; value: T }
  | { ok: false; error: E };

export function ok<T>(value: T): Result<T> {
  return { ok: true, value };
}

export function err<E = CapabilityError>(error: E): Result<never, E> {
  return { ok: false, error };
}
