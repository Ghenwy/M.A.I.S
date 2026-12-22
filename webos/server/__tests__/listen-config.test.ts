// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_HOST,
  DEFAULT_PORT,
  ListenConfigError,
  resolveListenConfig,
} from '../listen-config.ts';

describe('resolveListenConfig', () => {
  it('should default to 127.0.0.1:5173 when nothing is set', () => {
    const config = resolveListenConfig({});
    expect(config).toEqual({ host: DEFAULT_HOST, port: DEFAULT_PORT });
    expect(config).toEqual({ host: '127.0.0.1', port: 5173 });
  });

  it('should take WEBOS_HOST and WEBOS_PORT from the environment', () => {
    const config = resolveListenConfig({ WEBOS_HOST: ' localhost ', WEBOS_PORT: '4300' });
    expect(config).toEqual({ host: 'localhost', port: 4300 });
  });

  it('should treat an empty WEBOS_PORT as unset', () => {
    const config = resolveListenConfig({ WEBOS_PORT: '' });
    expect(config.port).toBe(5173);
  });

  it.each(['abc', '12.5', '-1', '5173x', ' 5173'])('should reject WEBOS_PORT=%j', (raw) => {
    expect(() => resolveListenConfig({ WEBOS_PORT: raw })).toThrow(ListenConfigError);
  });

  it.each(['0', '65536'])('should reject the out-of-range WEBOS_PORT=%s', (raw) => {
    expect(() => resolveListenConfig({ WEBOS_PORT: raw })).toThrow(/between 1 and 65535/);
  });

  it('should reject a WEBOS_HOST made only of spaces', () => {
    expect(() => resolveListenConfig({ WEBOS_HOST: '   ' })).toThrow(/empty/);
  });
});
