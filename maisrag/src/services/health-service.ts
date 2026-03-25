import yaml from 'js-yaml';
import type { HealthCheckPort, HealthCheckInput, HealthCheckOutput, HealthIssue } from '../ports/inbound/HealthCheckPort.js';
import type { FileSystemPort } from '../ports/outbound/FileSystemPort.js';
import type { YamlReaderPort } from '../ports/outbound/YamlReaderPort.js';
import type { YamlWriterPort } from '../ports/outbound/YamlWriterPort.js';
import type { AgentDispatchPort } from '../ports/outbound/AgentDispatchPort.js';
import type { RegistryPort } from '../ports/outbound/RegistryPort.js';

// ── Domain types ───────────────────────────────────────────────────────────

interface DomainStats {
  readonly domain: string;
  checks: number;
  healed: number;
  orphans: number;
}

interface HealResult {
  readonly issue: HealthIssue;
  readonly healed: boolean;
  readonly stillOrphan: boolean;
}

// ── Service dependencies ───────────────────────────────────────────────────

export interface HealthServiceDeps {
  readonly fileSystem: FileSystemPort;
  readonly yamlReader: YamlReaderPort;
  readonly yamlWriter: YamlWriterPort;
  readonly agentDispatch: AgentDispatchPort;
  readonly registry: RegistryPort;
}

// ── HealthService ─────────────────────────────────────────────────────────

export class HealthService implements HealthCheckPort {
  private readonly deps: HealthServiceDeps;

  constructor(deps: HealthServiceDeps) {
    this.deps = deps;
  }

  async check(input: HealthCheckInput): Promise<HealthCheckOutput> {
    const ragEntry = await this.resolveRagEntry(input.ragName);
    const ragRoot = ragEntry.path;

    if (!this.deps.fileSystem.existsSync(ragEntry.index)) {
      throw Object.assign(new Error(`RAG-HEALTH-003: Root _index.yaml missing: ${ragEntry.index}`), {
        code: 'RAG-HEALTH-003',
      });
    }

    const issues = await this.detectIssues(ragRoot);
    const healResults = await this.healIssues(issues, ragRoot);

    const domainStats = this.aggregateStats(issues, healResults);
    const totalHealed = healResults.filter((r) => r.healed).length;
    const totalOrphans = healResults.filter((r) => r.stillOrphan).length;

    const report = this.buildAsciiReport(domainStats);
    const exitCode = this.computeExitCode(totalOrphans, issues);

    return {
      issues,
      healed: totalHealed,
      orphans: totalOrphans,
      exitCode,
      report,
    };
  }

  // ── Layer 1: Mechanical detection ────────────────────────────────────────

  private async detectIssues(ragRoot: string): Promise<readonly HealthIssue[]> {
    const indexFiles = await this.findIndexYamls(ragRoot);
    const issues: HealthIssue[] = [];

    for (const yamlPath of indexFiles) {
      const fileIssues = await this.checkSingleYaml(yamlPath);
      issues.push(...fileIssues);
    }

    return issues;
  }

  private async findIndexYamls(dir: string): Promise<string[]> {
    const results: string[] = [];
    try {
      const entries = await this.deps.fileSystem.readdir(dir);
      for (const entry of entries) {
        const fullPath = `${dir}/${entry}`;
        const stat = await this.deps.fileSystem.stat(fullPath);
        if (stat.isDirectory) {
          const nested = await this.findIndexYamls(fullPath);
          results.push(...nested);
        } else if (entry === '_index.yaml') {
          results.push(fullPath);
        }
      }
    } catch {
      // directory unreadable — skip
    }
    return results;
  }

  private async checkSingleYaml(yamlPath: string): Promise<HealthIssue[]> {
    const issues: HealthIssue[] = [];

    let doc: Record<string, unknown>;
    try {
      const raw = await this.deps.fileSystem.readFile(yamlPath, 'utf8');
      doc = yaml.load(raw) as Record<string, unknown>;
    } catch {
      return issues;
    }

    const ragMeta = doc['rag_meta'] as { level?: number } | undefined;
    const level = ragMeta?.level ?? 0;

    if (level < 2) {
      return issues;
    }

    const children = (doc['children'] ?? []) as Array<{
      location?: string;
      lines?: { start?: number; end?: number };
      last_verified?: string;
    }>;

    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      const location = child.location ?? '';
      const entryKey = `children[${i}]`;

      if (!location) continue;

      const fileExists = this.deps.fileSystem.existsSync(location);

      if (!fileExists) {
        issues.push({
          type: 'ORPHAN',
          yamlPath,
          entryKey,
          location,
          evidence: `File not found: ${location}`,
        });
        continue;
      }

      const linesEnd = child.lines?.end;
      if (linesEnd !== undefined) {
        const lineCount = await this.countLines(location);
        if (lineCount > 0 && linesEnd > lineCount) {
          issues.push({
            type: 'LINE_DRIFT',
            yamlPath,
            entryKey,
            location,
            evidence: `lines.end=${linesEnd} > actual=${lineCount}`,
          });
        }
      }
    }

    return issues;
  }

  private async countLines(filePath: string): Promise<number> {
    try {
      const content = await this.deps.fileSystem.readFile(filePath, 'utf8');
      return content.split('\n').length;
    } catch {
      return 0;
    }
  }

  // ── Layer 2: Agent healing ────────────────────────────────────────────────

  private async healIssues(
    issues: readonly HealthIssue[],
    ragRoot: string,
  ): Promise<HealResult[]> {
    const results: HealResult[] = [];

    for (const issue of issues) {
      const healResult = await this.healSingleIssue(issue, ragRoot);
      results.push(healResult);
    }

    return results;
  }

  private async healSingleIssue(issue: HealthIssue, ragRoot: string): Promise<HealResult> {
    const agentRole = issue.type === 'ORPHAN' ? 'verifier' : 'updater';

    const agentResult = await this.deps.agentDispatch.dispatch({
      role: agentRole,
      context: {
        issue: {
          type: issue.type,
          yamlPath: issue.yamlPath,
          entryKey: issue.entryKey,
          location: issue.location,
          evidence: issue.evidence,
        },
        ragRoot,
        reason: issue.type,
      },
      timeoutMs: 60_000,
    });

    const stillOrphan = issue.type === 'ORPHAN' && !agentResult.success;
    const healed = agentResult.success;

    if (healed) {
      await this.writeHealedEntry(issue, agentResult.result, ragRoot);
    }

    return { issue, healed, stillOrphan };
  }

  private async writeHealedEntry(
    issue: HealthIssue,
    updatedEntry: Record<string, unknown>,
    ragRoot: string,
  ): Promise<void> {
    try {
      if (!updatedEntry || Object.keys(updatedEntry).length === 0) return;

      const changelogPath = `${ragRoot}/_changelog.yaml`;
      const entry = {
        timestamp: new Date().toISOString(),
        action: 'HEALED',
        issue_type: issue.type,
        yaml_path: issue.yamlPath,
        entry_key: issue.entryKey,
        location: issue.location,
      };

      let changelog: unknown[] = [];
      if (this.deps.fileSystem.existsSync(changelogPath)) {
        try {
          const raw = await this.deps.fileSystem.readFile(changelogPath, 'utf8');
          const parsed = yaml.load(raw);
          if (Array.isArray(parsed)) {
            changelog = parsed;
          }
        } catch {
          changelog = [];
        }
      }

      changelog.push(entry);
      const yamlContent = yaml.dump(changelog, { lineWidth: 120 });
      await this.deps.fileSystem.writeFile(changelogPath, yamlContent);
    } catch {
      // changelog write failure is non-critical
    }
  }

  // ── Layer 3: Report ────────────────────────────────────────────────────────

  private aggregateStats(
    issues: readonly HealthIssue[],
    healResults: readonly HealResult[],
  ): DomainStats[] {
    const statsMap = new Map<string, DomainStats>();

    for (const issue of issues) {
      const domain = this.extractDomain(issue.yamlPath);
      if (!statsMap.has(domain)) {
        statsMap.set(domain, { domain, checks: 0, healed: 0, orphans: 0 });
      }
      const s = statsMap.get(domain)!;
      statsMap.set(domain, { ...s, checks: s.checks + 1 });
    }

    for (const result of healResults) {
      const domain = this.extractDomain(result.issue.yamlPath);
      if (!statsMap.has(domain)) {
        statsMap.set(domain, { domain, checks: 0, healed: 0, orphans: 0 });
      }
      const s = statsMap.get(domain)!;
      if (result.healed) {
        statsMap.set(domain, { ...s, healed: s.healed + 1 });
      }
      if (result.stillOrphan) {
        statsMap.set(domain, { ...s, orphans: s.orphans + 1 });
      }
    }

    return Array.from(statsMap.values());
  }

  private extractDomain(yamlPath: string): string {
    const parts = yamlPath.replace(/\\/g, '/').split('/');
    const idxFile = parts.findIndex((p) => p === '_index.yaml');
    if (idxFile > 0) return parts[idxFile - 1];
    return 'root';
  }

  private buildAsciiReport(stats: readonly DomainStats[]): string {
    if (stats.length === 0) {
      return 'Domain | Checks | Healed | Orphans | Status\n-------|--------|--------|---------|-------\n(no issues detected)';
    }

    const header = 'Domain           | Checks | Healed | Orphans | Status';
    const divider = '-----------------|--------|--------|---------|-------';
    const rows = stats.map((s) => {
      const status = s.orphans > 0 ? 'ORPHANS' : s.healed > 0 ? 'HEALED' : 'OK';
      const dom = s.domain.padEnd(16);
      return `${dom} | ${String(s.checks).padStart(6)} | ${String(s.healed).padStart(6)} | ${String(s.orphans).padStart(7)} | ${status}`;
    });

    return [header, divider, ...rows].join('\n');
  }

  private computeExitCode(orphans: number, issues: readonly HealthIssue[]): 0 | 1 | 2 {
    if (issues.length === 0) return 0;
    if (orphans > 0) return 1;
    return 0;
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  private async resolveRagEntry(ragName?: string): Promise<{ path: string; index: string }> {
    if (ragName) {
      const entry = await this.deps.registry.findByName(ragName);
      if (!entry) {
        throw Object.assign(new Error(`RAG-HEALTH-002: Named RAG not found: ${ragName}`), {
          code: 'RAG-HEALTH-002',
        });
      }
      return { path: entry.path, index: entry.index };
    }

    const defaultEntry = await this.deps.registry.getDefault();
    if (!defaultEntry) {
      throw Object.assign(new Error('RAG-HEALTH-001: No RAG registered'), {
        code: 'RAG-HEALTH-001',
      });
    }
    return { path: defaultEntry.path, index: defaultEntry.index };
  }
}
