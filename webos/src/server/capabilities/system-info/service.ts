import * as os from 'node:os';
import * as path from 'node:path';
import { ok, type Result } from '../_shared/result.ts';

export interface SystemMetrics {
  cpu: number;
  cpuCores: number;
  cpuModel: string;
  loadAvg: [number, number, number];
  memoryTotal: number;
  memoryUsed: number;
  memoryFree: number;
  diskTotal: number;
  diskUsed: number;
  uptime: number;
}

export interface SystemInfo {
  hostname: string;
  platform: NodeJS.Platform;
  arch: string;
  release: string;
  user: string;
  homeDir: string;
  tmpDir: string;
  cpuCores: number;
  totalMemory: number;
  userDataDir: string;
  maisRoot: string;
}

export interface MaisRootInfo {
  maisRoot: string;
}

export async function getSystemMetrics(): Promise<Result<SystemMetrics>> {
  const cpus = os.cpus();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const loadAvg = os.loadavg() as SystemMetrics['loadAvg'];
  const cpuPercent = Math.min(100, Math.round((loadAvg[0] / cpus.length) * 100));

  let diskUsed = 0;
  let diskTotal = 0;
  try {
    const { execFile } = await import('node:child_process');
    const dfOutput = await new Promise<string>((resolve, reject) => {
      execFile('df', ['-B1', '/'], { encoding: 'utf-8', timeout: 5_000 }, (error, stdout) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(stdout);
      });
    });
    const lines = dfOutput.trim().split('\n');
    if (lines.length >= 2) {
      const parts = lines[1].split(/\s+/);
      diskTotal = parseInt(parts[1] ?? '0', 10) || 0;
      diskUsed = parseInt(parts[2] ?? '0', 10) || 0;
    }
  } catch {
    // ignore disk info failures
  }

  return ok({
    cpu: cpuPercent,
    cpuCores: cpus.length,
    cpuModel: cpus[0]?.model || 'Unknown',
    loadAvg,
    memoryTotal: totalMem,
    memoryUsed: usedMem,
    memoryFree: freeMem,
    diskTotal,
    diskUsed,
    uptime: os.uptime(),
  });
}

export function getSystemInfo(): Result<SystemInfo> {
  return ok({
    hostname: os.hostname(),
    platform: os.platform(),
    arch: os.arch(),
    release: os.release(),
    user: os.userInfo().username,
    homeDir: os.homedir(),
    tmpDir: os.tmpdir(),
    cpuCores: os.cpus().length,
    totalMemory: os.totalmem(),
    userDataDir: path.join(process.cwd(), 'user-data'),
    maisRoot: path.resolve('..'),
  });
}

export function getMaisRoot(): Result<MaisRootInfo> {
  return ok({ maisRoot: path.resolve('..') });
}
