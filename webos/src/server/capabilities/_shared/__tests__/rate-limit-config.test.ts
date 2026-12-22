import { describe, it, expect } from 'vitest';
import { DEFAULT_API_REQUESTS_PER_MINUTE, resolveApiRequestsPerMinute } from '../rate-limit-config.ts';

describe('resolveApiRequestsPerMinute', () => {
  it('should use the default when the variable is not set', () => {
    expect(resolveApiRequestsPerMinute(undefined)).toBe(DEFAULT_API_REQUESTS_PER_MINUTE);
  });

  it('should use the default when the variable is empty', () => {
    expect(resolveApiRequestsPerMinute('')).toBe(DEFAULT_API_REQUESTS_PER_MINUTE);
  });

  it('should accept a positive integer', () => {
    expect(resolveApiRequestsPerMinute('5000')).toBe(5000);
  });

  it.each(['0', '-1', '12.5', 'abc', '1e3', ' 50'])('should reject %j instead of guessing', (raw) => {
    expect(() => resolveApiRequestsPerMinute(raw)).toThrow(/WEBOS_API_RATE_LIMIT_PER_MINUTE/);
  });
});
