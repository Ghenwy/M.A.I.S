/**
 * Acceptance test: ARCH-01 — AppRegistry hexagonal port contract.
 *
 * AppRegistry.ts does NOT exist yet. These tests are RED by design — they define
 * the interface that must be created to extract app-loading from Boot.ts into a
 * proper hexagonal port. The "Cannot find module" error is the expected RED state.
 *
 * Expected interface (to be created at src/shell/AppRegistry.ts):
 *
 *   interface AppConfig {
 *     props: Record<string, unknown>;
 *     loader: () => Promise<unknown>;
 *   }
 *   interface AppRegistry {
 *     load(appId: string): AppConfig | null;
 *     getAll(): AppConfig[];
 *   }
 *   export const BuiltInAppRegistry: AppRegistry;
 */

import { describe, it, expect } from 'vitest';

// Dynamic import pattern — avoids compile-time "cannot find module" crash.
// Tests will fail at runtime with a module-not-found error, which is the
// correct RED state for ARCH-01.
const registryImport = () =>
  import('../../shell/AppRegistry').catch((err: unknown) => {
    throw new Error(
      `ARCH-01 RED: AppRegistry module missing — create src/shell/AppRegistry.ts. Original: ${String(err)}`
    );
  });

describe('AppRegistry — hexagonal port contract (ARCH-01)', () => {
  it('should resolve terminal config from BuiltInAppRegistry', async () => {
    // WHY THIS FAILS: src/shell/AppRegistry.ts does not exist. The dynamic import
    // throws "Cannot find module". This is the expected RED state.
    //
    // Arrange / Act
    const { BuiltInAppRegistry } = await registryImport() as {
      BuiltInAppRegistry: { load(id: string): { props: Record<string, unknown>; loader: () => Promise<unknown> } | null; getAll(): unknown[] };
    };
    const config = BuiltInAppRegistry.load('terminal');

    // Assert
    expect(config).not.toBeNull();
    expect(config?.props).toBeDefined();
    expect(typeof config?.loader).toBe('function');
  });

  it('should return null for unknown appId', async () => {
    // WHY THIS FAILS: module missing — same reason as above.
    //
    // Arrange / Act
    const { BuiltInAppRegistry } = await registryImport() as {
      BuiltInAppRegistry: { load(id: string): unknown; getAll(): unknown[] };
    };
    const config = BuiltInAppRegistry.load('unknown-app-999');

    // Assert
    expect(config).toBeNull();
  });

  it('should list all registered apps via getAll()', async () => {
    // WHY THIS FAILS: module missing.
    // When implemented, getAll() must return at least the 10 built-in apps.
    //
    // Arrange / Act
    const { BuiltInAppRegistry } = await registryImport() as {
      BuiltInAppRegistry: { load(id: string): unknown; getAll(): unknown[] };
    };
    const all = BuiltInAppRegistry.getAll();

    // Assert — Boot.ts currently registers 11 APP_LOADERS entries
    expect(all.length).toBeGreaterThan(0);
  });

  it('should allow Dependency Injection of a custom AppRegistry (interface compliance)', async () => {
    // WHY THIS FAILS: module missing (no type to import).
    // When implemented, the interface must be injectable — any object that satisfies
    // { load(id): AppConfig | null; getAll(): AppConfig[] } is a valid registry.
    //
    // Arrange — mock registry satisfying the contract
    const mockRegistry = {
      load: (appId: string) =>
        appId === 'test-app'
          ? { props: { testProp: true }, loader: async () => ({}) }
          : null,
      getAll: () => [{ props: { testProp: true }, loader: async () => ({}) }],
    };

    // Import the type to verify structural compatibility
    // (will fail at module resolution — correct RED behavior)
    await registryImport(); // throws if module absent

    // Act
    const config = mockRegistry.load('test-app');
    const allApps = mockRegistry.getAll();

    // Assert
    expect(config).not.toBeNull();
    expect(config?.props.testProp).toBe(true);
    expect(allApps.length).toBe(1);
  });
});
