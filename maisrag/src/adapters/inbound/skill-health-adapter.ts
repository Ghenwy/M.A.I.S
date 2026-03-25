import { HealthService } from '../../services/health-service.js';
import { NodeFsAdapter } from '../outbound/node-fs-adapter.js';
import { JsYamlAdapter } from '../outbound/js-yaml-adapter.js';
import { ClaudeAgentAdapter } from '../outbound/claude-agent-adapter.js';
import { SettingsJsonRegistryAdapter } from '../outbound/settings-json-registry-adapter.js';

// ── CLI args schema ────────────────────────────────────────────────────────

interface SkillHealthArgs {
  readonly ragName?: string;
}

// ── Arg parser ─────────────────────────────────────────────────────────────

function parseArgs(argv: readonly string[]): SkillHealthArgs {
  const args = argv.slice(2);
  let ragName: string | undefined;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--rag-name' && args[i + 1]) {
      ragName = args[i + 1];
      i++;
    }
  }

  return { ragName };
}

// ── Main ───────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const parsedArgs = parseArgs(process.argv);

  const fileSystem = new NodeFsAdapter();
  const yamlAdapter = new JsYamlAdapter();
  const agentDispatch = new ClaudeAgentAdapter();
  const registry = new SettingsJsonRegistryAdapter();

  const service = new HealthService({
    fileSystem,
    yamlReader: yamlAdapter,
    yamlWriter: yamlAdapter,
    agentDispatch,
    registry,
  });

  const result = await service.check({ ragName: parsedArgs.ragName });

  process.stdout.write(result.report + '\n');
  process.stdout.write(
    JSON.stringify({ healed: result.healed, orphans: result.orphans, exitCode: result.exitCode }, null, 2) + '\n',
  );

  process.exit(result.exitCode);
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  const code = (err as { code?: string }).code ?? 'RAG-HEALTH-000';
  process.stderr.write(JSON.stringify({ error: message, code }) + '\n');
  process.exit(2);
});
