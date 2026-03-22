/**
 * DesktopConfigService Tests
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { DesktopConfigService } from '../DesktopConfigService';
import type { VirtualFileSystem } from '../../../vfs/types';

describe('DesktopConfigService', () => {
  let service: DesktopConfigService;
  let mockVfs: VirtualFileSystem;

  beforeEach(() => {
    mockVfs = {
      readText: vi.fn(),
      write: vi.fn(),
    } as unknown as VirtualFileSystem;
    service = new DesktopConfigService();
  });

  afterEach(() => {
    service.destroy();
  });

  describe('init', () => {
    it('should load config from VFS', async () => {
      const config = {
        iconPositions: [{ appId: 'test', x: 100, y: 200 }],
        autoArrange: false,
        snapToGrid: true,
        gridSize: 16,
      };
      vi.mocked(mockVfs.readText).mockResolvedValue({ ok: true, data: JSON.stringify(config) });

      await service.init(mockVfs);

      expect(mockVfs.readText).toHaveBeenCalledWith('~/user-data/desktop-config.json');
      expect(service.getIconPosition('test')).toEqual({ appId: 'test', x: 100, y: 200 });
    });

    it('should use defaults when config not found', async () => {
      vi.mocked(mockVfs.readText).mockResolvedValue({ ok: false });

      await service.init(mockVfs);

      expect(service.getConfig()).toEqual({
        iconPositions: [],
        autoArrange: false,
        snapToGrid: true,
        gridSize: 16,
      });
    });

    it('should handle corrupted JSON gracefully', async () => {
      vi.mocked(mockVfs.readText).mockResolvedValue({ ok: true, data: 'invalid json{' });

      await service.init(mockVfs);

      expect(service.getConfig().iconPositions).toEqual([]);
    });
  });

  describe('setIconPosition', () => {
    it('should add new icon position', async () => {
      vi.mocked(mockVfs.readText).mockResolvedValue({ ok: false });
      vi.mocked(mockVfs.write).mockResolvedValue({ ok: true });
      await service.init(mockVfs);

      await service.setIconPosition('terminal', 50, 100);

      expect(service.getIconPosition('terminal')).toEqual({ appId: 'terminal', x: 50, y: 100 });
      expect(mockVfs.write).toHaveBeenCalled();
    });

    it('should update existing icon position', async () => {
      vi.mocked(mockVfs.readText).mockResolvedValue({ ok: false });
      vi.mocked(mockVfs.write).mockResolvedValue({ ok: true });
      await service.init(mockVfs);

      await service.setIconPosition('terminal', 50, 100);
      await service.setIconPosition('terminal', 150, 200);

      expect(service.getIconPosition('terminal')).toEqual({ appId: 'terminal', x: 150, y: 200 });
    });
  });

  describe('removeIconPosition', () => {
    it('should remove icon position', async () => {
        vi.mocked(mockVfs.readText).mockResolvedValue({ ok: false });
        vi.mocked(mockVfs.write).mockResolvedValue({ ok: true });
        await service.init(mockVfs);

        await service.setIconPosition('terminal', 50, 100);
        await service.removeIconPosition('terminal');

        expect(service.getIconPosition('terminal')).toBeUndefined();
    });
  });

  describe('subscribe', () => {
    it('should notify listeners on config change', async () => {
      vi.mocked(mockVfs.readText).mockResolvedValue({ ok: false });
      vi.mocked(mockVfs.write).mockResolvedValue({ ok: true });
      await service.init(mockVfs);

      const listener = vi.fn();
      const unsubscribe = service.subscribe(listener);

      await service.setIconPosition('test', 10, 20);

      expect(listener).toHaveBeenCalled();

      unsubscribe();
    });
  });
});
