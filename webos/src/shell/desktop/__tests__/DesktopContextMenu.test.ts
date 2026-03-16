/**
 * DesktopContextMenu Tests
 */
import { describe, it, expect } from 'vitest';
import { getBackgroundMenuItems, getIconMenuItems } from '../DesktopContextMenu';

describe('DesktopContextMenu', () => {
  describe('getBackgroundMenuItems', () => {
    it('should return background menu items', () => {
      const items = getBackgroundMenuItems();

      expect(items.length).toBeGreaterThan(0);
      expect(items.find(i => i.action === 'new-file')).toBeDefined();
      expect(items.find(i => i.action === 'new-folder')).toBeDefined();
      expect(items.find(i => i.action === 'organize')).toBeDefined();
      expect(items.find(i => i.action === 'refresh')).toBeDefined();
      expect(items.find(i => i.action === 'display-settings')).toBeDefined();
    });

    it('should include dividers', () => {
      const items = getBackgroundMenuItems();

      const dividers = items.filter(i => i.divider);
      expect(dividers.length).toBeGreaterThan(0);
    });
  });

  describe('getIconMenuItems', () => {
    it('should return icon menu items', () => {
      const items = getIconMenuItems('terminal', false);

      expect(items.find(i => i.action === 'open')).toBeDefined();
      expect(items.find(i => i.action === 'copy-path')).toBeDefined();
      expect(items.find(i => i.action === 'copy-full-path')).toBeDefined();
      expect(items.find(i => i.action === 'rename')).toBeDefined();
      expect(items.find(i => i.action === 'delete')).toBeDefined();
      expect(items.find(i => i.action === 'properties')).toBeDefined();
    });

    it('should include reset-position when has custom position', () => {
      const items = getIconMenuItems('terminal', true);

      expect(items.find(i => i.action === 'reset-position')).toBeDefined();
    });

    it('should not include reset-position when no custom position', () => {
      const items = getIconMenuItems('terminal', false);

      expect(items.find(i => i.action === 'reset-position')).toBeUndefined();
    });

    it('should include shortcuts for common actions', () => {
      const items = getIconMenuItems('terminal', false);

      const openItem = items.find(i => i.action === 'open');
      expect(openItem?.shortcut).toBe('Enter');

      const renameItem = items.find(i => i.action === 'rename');
      expect(renameItem?.shortcut).toBe('F2');
    });
  });
});
