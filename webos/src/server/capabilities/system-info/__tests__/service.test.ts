// @vitest-environment node
/**
 * system-info capability ATDD tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as os from 'node:os';
import * as childProcess from 'node:child_process';

// Mock child_process to avoid actual df command execution
vi.mock('node:child_process', () => ({
  execFile: vi.fn(),
}));

describe('system-info service tests', () => {
  const execFileMock = childProcess.execFile as ReturnType<typeof vi.fn>;

  function mockDfResult(stdout: string, error: Error | null = null): void {
    execFileMock.mockImplementation((...args: unknown[]) => {
      const callback = args.at(-1);
      if (typeof callback !== 'function') {
        throw new Error('Missing execFile callback');
      }
      callback(error, stdout, '');
      return { pid: 1234 } as ReturnType<typeof childProcess.execFile>;
    });
  }

  beforeEach(() => {
    vi.clearAllMocks();
    mockDfResult(
      'Filesystem     1B-blocks      Used Available Use% Mounted on\n' +
        '/dev/root     107374182400 53687091200 53687091200  50% /',
    );
  });

  describe('getSystemMetrics', () => {
    it('should calculate cpuPercent correctly from loadavg', async () => {
      const { getSystemMetrics } = await import('../service.ts');

      const result = await getSystemMetrics();

      expect(result.ok).toBe(true);
      if (result.ok) {
        const metrics = result.value;
        expect(metrics.cpu).toBeGreaterThanOrEqual(0);
        expect(metrics.cpu).toBeLessThanOrEqual(100);
        expect(typeof metrics.cpu).toBe('number');
      }
    });

    it('should return cpuCores equal to os.cpus().length', async () => {
      const { getSystemMetrics } = await import('../service.ts');

      const result = await getSystemMetrics();

      expect(result.ok).toBe(true);
      if (result.ok) {
        const metrics = result.value;
        expect(metrics.cpuCores).toBe(os.cpus().length);
      }
    });

    it('should return loadAvg with length 3', async () => {
      const { getSystemMetrics } = await import('../service.ts');

      const result = await getSystemMetrics();

      expect(result.ok).toBe(true);
      if (result.ok) {
        const metrics = result.value;
        expect(metrics.loadAvg).toHaveLength(3);
        expect(metrics.loadAvg[0]).toBeGreaterThanOrEqual(0);
        expect(metrics.loadAvg[1]).toBeGreaterThanOrEqual(0);
        expect(metrics.loadAvg[2]).toBeGreaterThanOrEqual(0);
      }
    });

    it('should return memory metrics with correct types', async () => {
      const { getSystemMetrics } = await import('../service.ts');

      const result = await getSystemMetrics();

      expect(result.ok).toBe(true);
      if (result.ok) {
        const metrics = result.value;
        expect(metrics.memoryTotal).toBeGreaterThan(0);
        expect(metrics.memoryUsed).toBeGreaterThan(0);
        expect(metrics.memoryFree).toBeGreaterThanOrEqual(0);
        expect(typeof metrics.memoryTotal).toBe('number');
        expect(typeof metrics.memoryUsed).toBe('number');
        expect(typeof metrics.memoryFree).toBe('number');
      }
    });

    it('should return disk metrics when df command succeeds', async () => {
      mockDfResult(
        'Filesystem     1B-blocks      Used Available Use% Mounted on\n' +
          '/dev/root     107374182400 53687091200 53687091200  50% /',
      );

      const { getSystemMetrics } = await import('../service.ts');

      const result = await getSystemMetrics();

      expect(result.ok).toBe(true);
      if (result.ok) {
        const metrics = result.value;
        expect(metrics.diskTotal).toBe(107374182400);
        expect(metrics.diskUsed).toBe(53687091200);
      }
    });

    it('should return disk metrics as 0 when df command fails', async () => {
      mockDfResult('', new Error('df command not available'));

      const { getSystemMetrics } = await import('../service.ts');

      const result = await getSystemMetrics();

      expect(result.ok).toBe(true);
      if (result.ok) {
        const metrics = result.value;
        expect(metrics.diskTotal).toBe(0);
        expect(metrics.diskUsed).toBe(0);
      }
    });

    it('should return cpuModel from os.cpus()[0].model', async () => {
      const { getSystemMetrics } = await import('../service.ts');

      const result = await getSystemMetrics();

      expect(result.ok).toBe(true);
      if (result.ok) {
        const metrics = result.value;
        expect(metrics.cpuModel).toBe(os.cpus()[0]?.model || 'Unknown');
        expect(typeof metrics.cpuModel).toBe('string');
      }
    });

    it('should return uptime from os.uptime()', async () => {
      const uptimeBefore = os.uptime();
      const { getSystemMetrics } = await import('../service.ts');

      const result = await getSystemMetrics();
      const uptimeAfter = os.uptime();

      expect(result.ok).toBe(true);
      if (result.ok) {
        const metrics = result.value;
        expect(metrics.uptime).toBeGreaterThanOrEqual(uptimeBefore);
        expect(metrics.uptime).toBeLessThanOrEqual(uptimeAfter);
        expect(typeof metrics.uptime).toBe('number');
      }
    });
  });

  describe('getSystemInfo', () => {
    it('should return hostname from os.hostname()', async () => {
      const { getSystemInfo } = await import('../service.ts');

      const result = getSystemInfo();

      expect(result.ok).toBe(true);
      if (result.ok) {
        const info = result.value;
        expect(info.hostname).toBe(os.hostname());
        expect(typeof info.hostname).toBe('string');
      }
    });

    it('should return platform from os.platform()', async () => {
      const { getSystemInfo } = await import('../service.ts');

      const result = getSystemInfo();

      expect(result.ok).toBe(true);
      if (result.ok) {
        const info = result.value;
        expect(info.platform).toBe(os.platform());
        expect(typeof info.platform).toBe('string');
      }
    });

    it('should return arch from os.arch()', async () => {
      const { getSystemInfo } = await import('../service.ts');

      const result = getSystemInfo();

      expect(result.ok).toBe(true);
      if (result.ok) {
        const info = result.value;
        expect(info.arch).toBe(os.arch());
        expect(typeof info.arch).toBe('string');
      }
    });

    it('should return release from os.release()', async () => {
      const { getSystemInfo } = await import('../service.ts');

      const result = getSystemInfo();

      expect(result.ok).toBe(true);
      if (result.ok) {
        const info = result.value;
        expect(info.release).toBe(os.release());
        expect(typeof info.release).toBe('string');
      }
    });

    it('should return username from os.userInfo()', async () => {
      const { getSystemInfo } = await import('../service.ts');

      const result = getSystemInfo();

      expect(result.ok).toBe(true);
      if (result.ok) {
        const info = result.value;
        expect(info.user).toBe(os.userInfo().username);
        expect(typeof info.user).toBe('string');
      }
    });

    it('should return homeDir from os.homedir()', async () => {
      const { getSystemInfo } = await import('../service.ts');

      const result = getSystemInfo();

      expect(result.ok).toBe(true);
      if (result.ok) {
        const info = result.value;
        expect(info.homeDir).toBe(os.homedir());
        expect(typeof info.homeDir).toBe('string');
      }
    });

    it('should return tmpDir from os.tmpdir()', async () => {
      const { getSystemInfo } = await import('../service.ts');

      const result = getSystemInfo();

      expect(result.ok).toBe(true);
      if (result.ok) {
        const info = result.value;
        expect(info.tmpDir).toBe(os.tmpdir());
        expect(typeof info.tmpDir).toBe('string');
      }
    });

    it('should return cpuCores from os.cpus()', async () => {
      const { getSystemInfo } = await import('../service.ts');

      const result = getSystemInfo();

      expect(result.ok).toBe(true);
      if (result.ok) {
        const info = result.value;
        expect(info.cpuCores).toBe(os.cpus().length);
        expect(typeof info.cpuCores).toBe('number');
      }
    });

    it('should return totalMemory from os.totalmem()', async () => {
      const { getSystemInfo } = await import('../service.ts');

      const result = getSystemInfo();

      expect(result.ok).toBe(true);
      if (result.ok) {
        const info = result.value;
        expect(info.totalMemory).toBe(os.totalmem());
        expect(typeof info.totalMemory).toBe('number');
      }
    });

    it('should return all required fields with correct types', async () => {
      const { getSystemInfo } = await import('../service.ts');

      const result = getSystemInfo();

      expect(result.ok).toBe(true);
      if (result.ok) {
        const info = result.value;
        expect(Object.keys(info)).toEqual([
          'hostname',
          'platform',
          'arch',
          'release',
          'user',
          'homeDir',
          'tmpDir',
          'cpuCores',
          'totalMemory',
          'userDataDir',
          'maisRoot',
        ]);
      }
    });
  });
});
