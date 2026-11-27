import { describe, it, expect } from 'vitest';
import { execSync } from 'child_process';
import { existsSync, readdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const MAISRAG_ROOT = resolve(__dirname, '../../');
const SRC_ROOT = resolve(MAISRAG_ROOT, 'src');
const PORTS_ROOT = resolve(SRC_ROOT, 'ports');

describe('AT-FND-001: TypeScript compilation', () => {
  it('Given maisrag/, When tsc --noEmit runs, Then exit 0', { timeout: 30_000 }, () => {
    expect(() => {
      execSync('pnpm exec tsc --noEmit', { cwd: MAISRAG_ROOT, stdio: 'pipe' });
    }).not.toThrow();
  });
});

describe('AT-FND-002: Level-0 schema validation', () => {
  it('Given level-0 schema, When valid _index.yaml data parsed, Then Zod validates without error', async () => {
    const { Level0Schema } = await import('@domain/schemas/level-0.js');
    const validData = {
      rag_meta: {
        rag_version: '1.0.0',
        level: 0 as const,
        generated_at: '2026-01-01T00:00:00Z',
        last_verified: '2026-01-01T00:00:00Z',
        project_name: 'test',
      },
      domains: [],
    };
    const result = Level0Schema.safeParse(validData);
    expect(result.success).toBe(true);
  });
});

describe('AT-FND-003: Level-3 schema validation -- missing location', () => {
  it('Given level-3 schema, When entry missing location, Then Zod throws error with field path', async () => {
    const { Level3Schema } = await import('@domain/schemas/level-3.js');
    const invalid = {
      rag_meta: { rag_version: '1.0.0', level: 3 as const, parent: 'parent', last_verified: '2026-01-01T00:00:00Z' },
      domain: 'test',
      source_path: 'src/test',
      summary: 'Test domain summary',
      files: [
        {
          name: 'test.ts',
          // location intentionally missing
          lines: { start: 1, end: 10 },
          importance: 'high' as const,
          summary: 'Test file',
        },
      ],
    };
    const result = Level3Schema.safeParse(invalid);
    expect(result.success).toBe(false);
    if (!result.success) {
      const hasLocationError = result.error.issues.some(
        (issue) => issue.path.includes('location'),
      );
      expect(hasLocationError).toBe(true);
    }
  });
});

describe('AT-FND-004: Finding model typing', () => {
  it('Given Finding model, When constructed with all required fields, Then all fields are correctly typed', async () => {
    const { FindingSchema } = await import('@domain/schemas/finding.js');
    const finding = {
      breadcrumb_chain: [
        { level: 0, domain: 'root', path: '_index.yaml', summary: 'Root index' },
      ],
      file: 'src/shell/Boot.ts',
      lines: { start: 1, end: 100 },
      importance: 'critical' as const,
      extract: 'export class Boot {',
      validated: true,
      yaml_origin: '_index.yaml',
    };
    const result = FindingSchema.safeParse(finding);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(typeof result.data.file).toBe('string');
      expect(typeof result.data.validated).toBe('boolean');
      expect(Array.isArray(result.data.breadcrumb_chain)).toBe(true);
    }
  });
});

describe('AT-FND-005: Port interfaces resolvable', () => {
  it('Given port interfaces, When imported, Then 5 inbound + 7 outbound are resolvable', async () => {
    const inboundPorts = await Promise.all([
      import('@ports/inbound/GenerateRagPort.js'),
      import('@ports/inbound/QueryRagPort.js'),
      import('@ports/inbound/HealthCheckPort.js'),
      import('@ports/inbound/RegisterRagPort.js'),
      import('@ports/inbound/AddDomainPort.js'),
    ]);
    expect(inboundPorts).toHaveLength(5);

    const outboundPorts = await Promise.all([
      import('@ports/outbound/FileSystemPort.js'),
      import('@ports/outbound/YamlReaderPort.js'),
      import('@ports/outbound/YamlWriterPort.js'),
      import('@ports/outbound/AgentDispatchPort.js'),
      import('@ports/outbound/RegistryPort.js'),
      import('@ports/outbound/WatcherPort.js'),
      import('@ports/outbound/McpToolPort.js'),
    ]);
    expect(outboundPorts).toHaveLength(7);
  });

  it('Given port directories, When checked on filesystem, Then 5 inbound + 7 outbound files exist', () => {
    const inbound = resolve(PORTS_ROOT, 'inbound');
    const outbound = resolve(PORTS_ROOT, 'outbound');

    expect(existsSync(inbound)).toBe(true);
    expect(existsSync(outbound)).toBe(true);

    const inboundFiles = readdirSync(inbound).filter((f: string) => f.endsWith('.ts'));
    const outboundFiles = readdirSync(outbound).filter((f: string) => f.endsWith('.ts'));

    expect(inboundFiles).toHaveLength(5);
    expect(outboundFiles).toHaveLength(7);
  });
});
