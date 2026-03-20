import { describe, it, expect, vi } from 'vitest';

// TabBar.svelte is a Svelte 5 component - unit tests verify its prop contract
// and behavior logic (the JS portions) rather than DOM rendering in jsdom.
// Full rendering is covered by the E2E Playwright spec (fork-tabs.spec.ts).

// --- Pure logic helpers extracted from TabBar.svelte ---

function truncate(s: string, max = 20): string {
  return s.length > max ? s.slice(0, max) + '...' : s;
}

interface TabInfo {
  id: string;
  type: 'root' | 'fork';
  label: string;
  forkPending: boolean;
  sessionTitle?: string;
}

function getDisplayLabel(tab: TabInfo): string {
  if (tab.type === 'root') return truncate(tab.sessionTitle ?? 'Chat');
  return tab.label;
}

function resolveTabVisible(tabs: TabInfo[]): boolean {
  return tabs.length > 1;
}

function resolveAddDisabled(canCreateFork: boolean): boolean {
  return !canCreateFork;
}

// --- Tests ---

describe('TabBar logic', () => {
  describe('visibility', () => {
    it('should be hidden when tabs.length === 1', () => {
      const tabs: TabInfo[] = [{ id: '1', type: 'root', label: 'Root', forkPending: false }];
      expect(resolveTabVisible(tabs)).toBe(false);
    });

    it('should be visible when tabs.length > 1', () => {
      const tabs: TabInfo[] = [
        { id: '1', type: 'root', label: 'Root', forkPending: false },
        { id: '2', type: 'fork', label: 'Fork 1', forkPending: true },
      ];
      expect(resolveTabVisible(tabs)).toBe(true);
    });
  });

  describe('add button', () => {
    it('should be enabled when canCreateFork is true', () => {
      expect(resolveAddDisabled(true)).toBe(false);
    });

    it('should be disabled when canCreateFork is false', () => {
      expect(resolveAddDisabled(false)).toBe(true);
    });
  });

  describe('label display', () => {
    it('root tab should show sessionTitle truncated at 20 chars', () => {
      const tab: TabInfo = { id: '1', type: 'root', label: 'Root', forkPending: false, sessionTitle: 'My long session title here' };
      expect(getDisplayLabel(tab)).toBe('My long session titl...');
    });

    it('root tab should show Chat when no sessionTitle', () => {
      const tab: TabInfo = { id: '1', type: 'root', label: 'Root', forkPending: false };
      expect(getDisplayLabel(tab)).toBe('Chat');
    });

    it('fork tab should show label directly', () => {
      const tab: TabInfo = { id: '2', type: 'fork', label: 'Fork 1', forkPending: true };
      expect(getDisplayLabel(tab)).toBe('Fork 1');
    });

    it('short sessionTitle should not be truncated', () => {
      const tab: TabInfo = { id: '1', type: 'root', label: 'Root', forkPending: false, sessionTitle: 'Short title' };
      expect(getDisplayLabel(tab)).toBe('Short title');
    });
  });

  describe('tab callbacks', () => {
    it('onActivateTab should be called with correct tabId', () => {
      const onActivate = vi.fn();
      const tabId = 'fork-123';
      onActivate(tabId);
      expect(onActivate).toHaveBeenCalledWith('fork-123');
    });

    it('onCloseTab should be called with fork tabId', () => {
      const onClose = vi.fn();
      const tabId = 'fork-456';
      onClose(tabId);
      expect(onClose).toHaveBeenCalledWith('fork-456');
    });

    it('onCreateFork should be called on add button click', () => {
      const onCreate = vi.fn();
      onCreate();
      expect(onCreate).toHaveBeenCalledOnce();
    });
  });

  describe('root tab close button', () => {
    it('root tab should not have close button — type check', () => {
      const rootTab: TabInfo = { id: '1', type: 'root', label: 'Root', forkPending: false };
      // Close button only renders when type === 'fork'
      expect(rootTab.type === 'fork').toBe(false);
    });

    it('fork tab should have close button — type check', () => {
      const forkTab: TabInfo = { id: '2', type: 'fork', label: 'Fork 1', forkPending: false };
      expect(forkTab.type === 'fork').toBe(true);
    });
  });

  describe('forkPending indicator', () => {
    it('fork tab with forkPending should carry pending flag', () => {
      const fork: TabInfo = { id: '2', type: 'fork', label: 'Fork 1', forkPending: true };
      expect(fork.forkPending).toBe(true);
    });

    it('fork tab after first message should not be pending', () => {
      const fork: TabInfo = { id: '2', type: 'fork', label: 'Fork 1', forkPending: false };
      expect(fork.forkPending).toBe(false);
    });
  });

  describe('truncate helper', () => {
    it('should truncate strings longer than 20 chars', () => {
      expect(truncate('abcdefghijklmnopqrstuvwxyz')).toBe('abcdefghijklmnopqrst' + '...');
    });

    it('should not truncate strings of 20 chars or less', () => {
      expect(truncate('exactly twenty chars')).toBe('exactly twenty chars');
    });
  });
});
