import { describe, it, expect } from 'vitest';
import { RegistryEntrySchema, RegistrySchema } from '@domain/schemas/registry.js';

describe('RegistryEntrySchema', () => {
  const validEntry = {
    name: 'MaisRag_WebOS',
    path: '/home/user/.mais/rags/MaisRag_WebOS',
    index: '/home/user/.mais/rags/MaisRag_WebOS/_index.yaml',
    registered_at: '2026-01-01T00:00:00Z',
    active: true,
  };

  it('should parse valid registry entry without errors', () => {
    const result = RegistryEntrySchema.safeParse(validEntry);
    expect(result.success).toBe(true);
  });

  it('should reject entry with empty name', () => {
    const invalid = { ...validEntry, name: '' };
    const result = RegistryEntrySchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('should reject entry with empty path', () => {
    const invalid = { ...validEntry, path: '' };
    const result = RegistryEntrySchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });
});

describe('RegistrySchema', () => {
  it('should parse registry with multiple entries', () => {
    const registry = {
      registrations: [
        {
          name: 'MaisRag_WebOS',
          path: '/rags/WebOS',
          index: '/rags/WebOS/_index.yaml',
          registered_at: '2026-01-01T00:00:00Z',
          active: true,
        },
      ],
    };
    const result = RegistrySchema.safeParse(registry);
    expect(result.success).toBe(true);
  });

  it('should parse registry with empty registrations', () => {
    const result = RegistrySchema.safeParse({ registrations: [] });
    expect(result.success).toBe(true);
  });
});
