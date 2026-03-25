import type { QueryRagPort, QueryRagInput, QueryRagOutput } from '../ports/inbound/QueryRagPort.js';
import type { FileSystemPort } from '../ports/outbound/FileSystemPort.js';
import type { YamlReaderPort } from '../ports/outbound/YamlReaderPort.js';
import type { AgentDispatchPort } from '../ports/outbound/AgentDispatchPort.js';
import type { RegistryPort } from '../ports/outbound/RegistryPort.js';
import type { Finding, BreadcrumbNode } from '../domain/schemas/finding.js';
import { prioritizeByImportance, mergeFindings } from '../domain/rules/navigation-rules.js';

// ── Types returned by agent dispatch ──────────────────────────────────────

interface ExplorerFinding {
  readonly breadcrumb_chain: readonly BreadcrumbNode[];
  readonly file: string;
  readonly lines: { readonly start: number; readonly end: number };
  readonly importance: 'critical' | 'high' | 'medium' | 'low';
  readonly extract_hint: string;
  readonly yaml_origin: string;
}

interface ExplorerOutput {
  readonly route_type: 'fast' | 'skip2' | 'full';
  readonly rationale: string;
  readonly findings: readonly ExplorerFinding[];
}

interface ValidatorFinding {
  readonly breadcrumb_chain: readonly BreadcrumbNode[];
  readonly file: string;
  readonly lines: { readonly start: number; readonly end: number };
  readonly importance: 'critical' | 'high' | 'medium' | 'low';
  readonly extract: string;
  readonly validated: boolean;
  readonly yaml_origin: string;
  readonly see_also_followed?: readonly string[];
}

interface ValidatorOutput {
  readonly validated: readonly ValidatorFinding[];
  readonly discarded: readonly { readonly file: string; readonly reason: string }[];
}

interface StalenessEntry {
  readonly domain: string;
  readonly stale: boolean;
  readonly hoursSinceVerified: number;
  readonly stalenessHoursThreshold: number;
}

// ── Service dependencies ───────────────────────────────────────────────────

export interface RetrievalServiceDeps {
  readonly fileSystem: FileSystemPort;
  readonly yamlReader: YamlReaderPort;
  readonly agentDispatch: AgentDispatchPort;
  readonly registry: RegistryPort;
}

// ── RetrievalService ──────────────────────────────────────────────────────

export class RetrievalService implements QueryRagPort {
  private readonly deps: RetrievalServiceDeps;

  constructor(deps: RetrievalServiceDeps) {
    this.deps = deps;
  }

  async query(input: QueryRagInput): Promise<QueryRagOutput> {
    const ragEntry = await this.resolveRagEntry(input.ragName);
    const rootData = await this.readRootIndex(ragEntry.index);

    const stalenessTriggered = await this.stalenessPhase(rootData);
    const routeType = await this.intentRouterPhase(input.query, rootData);
    const explorerFindings = await this.navigationPhase(input.query, rootData, routeType);
    const validatedFindings = await this.validationPhase(explorerFindings, rootData);

    return {
      findings: validatedFindings,
      routeType,
      stalenessTriggered,
    };
  }

  // ── Phase 0: Staleness check ───────────────────────────────────────────

  private async stalenessPhase(rootData: Record<string, unknown>): Promise<boolean> {
    const stalenessList = this.checkStalenessMechanical(rootData);
    const staleEntries = stalenessList.filter((e) => e.stale);

    if (staleEntries.length === 0) {
      return false;
    }

    await this.dispatchUpdaterForStale(staleEntries);
    return true;
  }

  private checkStalenessMechanical(rootData: Record<string, unknown>): StalenessEntry[] {
    const DEFAULT_HOURS = 72;
    const domains = (rootData['domains'] as { name?: string; last_verified?: string; staleness_hours?: number }[]) ?? [];
    const now = Date.now();

    return domains.map((domain) => {
      const threshold = domain.staleness_hours ?? DEFAULT_HOURS;
      const lastMs = domain.last_verified ? new Date(domain.last_verified).getTime() : 0;
      const deltaMs = now - lastMs;
      const hoursSince = deltaMs / 3_600_000;
      return {
        domain: domain.name ?? 'unknown',
        stale: hoursSince > threshold,
        hoursSinceVerified: hoursSince,
        stalenessHoursThreshold: threshold,
      };
    });
  }

  private async dispatchUpdaterForStale(staleEntries: readonly StalenessEntry[]): Promise<void> {
    const inputs = staleEntries.map((entry) => ({
      role: 'updater' as const,
      context: { domain: entry.domain, reason: 'STALE', hoursSinceVerified: entry.hoursSinceVerified },
      timeoutMs: 60_000,
    }));

    await this.deps.agentDispatch.dispatchParallel(inputs);
  }

  // ── Phase 1: Intent router ─────────────────────────────────────────────

  private async intentRouterPhase(
    query: string,
    rootData: Record<string, unknown>,
  ): Promise<'fast' | 'skip2' | 'full'> {
    const routerContext = this.buildIntentRouterContext(query, rootData);

    const routerResult = await this.deps.agentDispatch.dispatch({
      role: 'explorer',
      context: { ...routerContext, task: 'decide_route' },
      timeoutMs: 30_000,
    });

    const output = routerResult.result as Partial<ExplorerOutput>;
    return output.route_type ?? 'full';
  }

  private buildIntentRouterContext(
    query: string,
    rootData: Record<string, unknown>,
  ): Record<string, unknown> {
    const domains = (rootData['domains'] as { name?: string; summary?: string }[]) ?? [];
    const domainSummaries = domains.map((d) => ({ name: d.name, summary: d.summary }));
    return { query, domainSummaries };
  }

  // ── Phase 2: Chain navigation ──────────────────────────────────────────

  private async navigationPhase(
    query: string,
    rootData: Record<string, unknown>,
    routeType: 'fast' | 'skip2' | 'full',
  ): Promise<readonly ExplorerFinding[]> {
    const contexts = this.buildNavigationContexts(query, rootData, routeType);

    const results = await this.deps.agentDispatch.dispatchParallel(contexts);

    const allFindings: ExplorerFinding[] = [];
    for (const result of results) {
      if (!result.success) continue;
      const output = result.result as Partial<ExplorerOutput>;
      const findings = output.findings ?? [];
      allFindings.push(...findings);
    }

    return allFindings.slice(0, 15);
  }

  private buildNavigationContexts(
    query: string,
    rootData: Record<string, unknown>,
    routeType: 'fast' | 'skip2' | 'full',
  ): readonly { role: 'explorer'; context: Record<string, unknown>; timeoutMs: number }[] {
    const domains = (rootData['domains'] as { name?: string; summary?: string; index?: string }[]) ?? [];

    return [
      {
        role: 'explorer' as const,
        context: { query, domains, routeType, task: 'primary_route' },
        timeoutMs: 45_000,
      },
      {
        role: 'explorer' as const,
        context: { query, domains, routeType, task: 'alternative_routes' },
        timeoutMs: 45_000,
      },
      {
        role: 'explorer' as const,
        context: { query, domains, routeType, task: 'keyword_scan' },
        timeoutMs: 45_000,
      },
    ];
  }

  // ── Phase 3: Validation ────────────────────────────────────────────────

  private async validationPhase(
    explorerFindings: readonly ExplorerFinding[],
    rootData: Record<string, unknown>,
  ): Promise<readonly Finding[]> {
    if (explorerFindings.length === 0) {
      return [];
    }

    const validatorResult = await this.deps.agentDispatch.dispatch({
      role: 'validator',
      context: { findings: explorerFindings, rootData },
      timeoutMs: 60_000,
    });

    const output = validatorResult.result as Partial<ValidatorOutput>;
    const validated = output.validated ?? [];

    const findings = validated
      .filter((f) => f.validated === true)
      .map((f) => this.toFinding(f));

    const raw = mergeFindings([findings]);
    return prioritizeByImportance(raw);
  }

  private toFinding(f: ValidatorFinding): Finding {
    return {
      breadcrumb_chain: f.breadcrumb_chain.map((b) => ({ ...b })),
      file: f.file,
      lines: { start: f.lines.start, end: f.lines.end },
      importance: f.importance,
      extract: f.extract,
      validated: true,
      yaml_origin: f.yaml_origin,
      see_also_followed: f.see_also_followed ? [...f.see_also_followed] : undefined,
    };
  }

  // ── Helpers ────────────────────────────────────────────────────────────

  private async resolveRagEntry(ragName?: string): Promise<{ index: string; name: string }> {
    if (ragName) {
      const entry = await this.deps.registry.findByName(ragName);
      if (!entry) {
        throw Object.assign(new Error(`RAG-USE-002: Named RAG not found: ${ragName}`), {
          code: 'RAG-USE-002',
        });
      }
      return { index: entry.index, name: entry.name };
    }

    const defaultEntry = await this.deps.registry.getDefault();
    if (!defaultEntry) {
      throw Object.assign(new Error('RAG-USE-001: No RAG registered in settings.local.json'), {
        code: 'RAG-USE-001',
      });
    }
    return { index: defaultEntry.index, name: defaultEntry.name };
  }

  private async readRootIndex(indexPath: string): Promise<Record<string, unknown>> {
    if (!this.deps.fileSystem.existsSync(indexPath)) {
      throw Object.assign(new Error(`RAG-USE-003: Root _index.yaml missing: ${indexPath}`), {
        code: 'RAG-USE-003',
      });
    }

    const raw = await this.deps.yamlReader.readAndValidate(indexPath, 0);
    return raw as Record<string, unknown>;
  }
}
