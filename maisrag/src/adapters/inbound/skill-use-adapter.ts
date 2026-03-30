import { RetrievalService } from '../../services/retrieval-service.js';
import { NodeFsAdapter } from '../outbound/node-fs-adapter.js';
import { JsYamlAdapter } from '../outbound/js-yaml-adapter.js';
import { ClaudeAgentAdapter } from '../outbound/claude-agent-adapter.js';
import { SettingsJsonRegistryAdapter } from '../outbound/settings-json-registry-adapter.js';

// ── CLI args schema ────────────────────────────────────────────────────────

interface SkillUseArgs {
  readonly query: string;
  readonly ragName?: string;
  readonly noCache?: boolean;
}

// ── Arg parser ─────────────────────────────────────────────────────────────

function parseArgs(argv: readonly string[]): SkillUseArgs {
  const args = argv.slice(2);
  let query = '';
  let ragName: string | undefined;
  let noCache = false;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--rag-name' && args[i + 1]) {
      ragName = args[i + 1];
      i++;
    } else if (arg === '--no-cache') {
      noCache = true;
    } else if (!arg.startsWith('--')) {
      query = arg;
    }
  }

  if (!query) {
    throw new Error('skill-use-adapter: query argument required');
  }

  return { query, ragName, noCache };
}

// ── Main ───────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const parsedArgs = parseArgs(process.argv);

  const fileSystem = new NodeFsAdapter();
  const yamlReader = new JsYamlAdapter();
  const agentDispatch = new ClaudeAgentAdapter();
  const registry = new SettingsJsonRegistryAdapter();

  const service = new RetrievalService({ fileSystem, yamlReader, agentDispatch, registry });

  const result = await service.query({
    query: parsedArgs.query,
    ragName: parsedArgs.ragName,
    noCache: parsedArgs.noCache,
  });

  process.stdout.write(JSON.stringify(result, null, 2));
  process.stdout.write('\n');
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  const code = (err as { code?: string }).code ?? 'RAG-USE-000';
  process.stderr.write(JSON.stringify({ error: message, code }) + '\n');
  process.exit(1);
});
