// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { getPathFromUrl } from '../schema.ts';

type FsReadContext = Parameters<typeof getPathFromUrl>[0];

interface MockRequestContext {
  url: {
    searchParams: {
      get: (key: string) => string | null;
    };
  };
}

describe('filesystem-read schema', () => {
  describe('getPathFromUrl', () => {
    it('extracts path from search params when present', () => {
      const mockCtx: MockRequestContext = {
        url: {
          searchParams: {
            get: vi.fn().mockReturnValue('/home/user/file.txt')
          }
        }
      };

      const result = getPathFromUrl(mockCtx as unknown as FsReadContext);
      expect(result).toBe('/home/user/file.txt');
      expect(mockCtx.url.searchParams.get).toHaveBeenCalledWith('path');
    });

    it('returns empty string when path param is missing', () => {
      const mockCtx: MockRequestContext = {
        url: {
          searchParams: {
            get: vi.fn().mockReturnValue(null)
          }
        }
      };

      const result = getPathFromUrl(mockCtx as unknown as FsReadContext);
      expect(result).toBe('');
      expect(mockCtx.url.searchParams.get).toHaveBeenCalledWith('path');
    });

    it('returns empty string when path param is empty', () => {
      const mockCtx: MockRequestContext = {
        url: {
          searchParams: {
            get: vi.fn().mockReturnValue('')
          }
        }
      };

      const result = getPathFromUrl(mockCtx as unknown as FsReadContext);
      expect(result).toBe('');
      expect(mockCtx.url.searchParams.get).toHaveBeenCalledWith('path');
    });

    it('handles other search params correctly', () => {
      const mockCtx: MockRequestContext = {
        url: {
          searchParams: {
            get: vi.fn().mockImplementation((key: string) => {
              if (key === 'path') return '/home/user/file.txt';
              if (key === 'other') return 'value';
              return null;
            })
          }
        }
      };

      const result = getPathFromUrl(mockCtx as unknown as FsReadContext);
      expect(result).toBe('/home/user/file.txt');
      expect(mockCtx.url.searchParams.get).toHaveBeenCalledWith('path');
    });
  });

  it('returns empty string when searchParams is not defined', () => {
    const mockCtx = {
      url: {
        searchParams: undefined
      }
    };

    const result = getPathFromUrl(mockCtx as unknown as FsReadContext);
    expect(result).toBe('');
  });

  it('handles undefined URL gracefully', () => {
    const mockCtx = {};

    const result = getPathFromUrl(mockCtx as unknown as FsReadContext);
    expect(result).toBe('');
  });
});
