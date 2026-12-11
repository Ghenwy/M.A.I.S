import * as yaml from 'js-yaml';
import type { HealthCheckPort, HealthCheckInput, HealthCheckOutput, HealthIssue } from '../ports/inbound/HealthCheckPort.js';
import type { FileSystemPort } from '../ports/outbound/FileSystemPort.js';
import type { YamlReaderPort } from '../ports/outbound/YamlReaderPort.js';
import type { YamlWriterPort } from '../ports/outbound/YamlWriterPort.js';
import type { AgentDispatchPort } from '../ports/outbound/AgentDispatchPort.js';
import type { RegistryPort } from '../ports/outbound/RegistryPort.js';
import type { ChildRefL2, Level2, SectionRef } from '../domain/schemas/level-2.js';

// ── Domain types ───────────────────────────────────────────────────────────

interface DomainStats {
  readonly domain: string;
  checks: number;
  healed: number;
  orphans: number;
  failures: number;
  structural: number;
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

    let raw: string;
    try {
      raw = await this.deps.fileSystem.readFile(yamlPath, 'utf8');
    } catch (err) {
      issues.push(this.createInvalidYamlIssue(yamlPath, `Unable to read YAML: ${this.getErrorMessage(err)}`));
      return issues;
    }

    let loaded: unknown;
    try {
      loaded = yaml.load(raw);
    } catch (err) {
      issues.push(this.createInvalidYamlIssue(yamlPath, `YAML parse failed: ${this.getErrorMessage(err)}`));
      return issues;
    }

    if (!loaded || typeof loaded !== 'object' || Array.isArray(loaded)) {
      issues.push(this.createInvalidYamlIssue(yamlPath, 'YAML root must be an object'));
      return issues;
    }

    const doc = loaded as Record<string, unknown>;

    const ragMeta = doc['rag_meta'] as { level?: number; last_verified?: string } | undefined;
    const level = ragMeta?.level ?? 0;

    if (level < 2) {
      return issues;
    }

    const children = Array.isArray(doc['children'])
      ? doc['children'] as Array<{
          location?: string;
          lines?: { start?: number; end?: number };
          last_verified?: string;
        }>
      : [];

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

      const lastVerified = child.last_verified ?? ragMeta?.last_verified;
      if (lastVerified && await this.isStale(location, lastVerified)) {
        issues.push({
          type: 'STALE',
          yamlPath,
          entryKey,
          location,
          evidence: `file mtime exceeds last_verified=${lastVerified}`,
        });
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

  private createInvalidYamlIssue(yamlPath: string, evidence: string): HealthIssue {
    return {
      type: 'INVALID_YAML',
      yamlPath,
      entryKey: 'document',
      location: yamlPath,
      evidence,
    };
  }

  private async isStale(filePath: string, lastVerified: string): Promise<boolean> {
    const lastVerifiedMs = new Date(lastVerified).getTime();
    if (!Number.isFinite(lastVerifiedMs)) {
      return false;
    }

    try {
      const stat = await this.deps.fileSystem.stat(filePath);
      return stat.mtimeMs > lastVerifiedMs;
    } catch {
      return false;
    }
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
    if (issue.type === 'INVALID_YAML') {
      return { issue, healed: false, stillOrphan: false };
    }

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

    const healed = agentResult.success
      ? await this.writeHealedEntry(issue, agentResult.result, ragRoot)
      : false;
    const stillOrphan = issue.type === 'ORPHAN' && !healed;

    return { issue, healed, stillOrphan };
  }

  private async writeHealedEntry(
    issue: HealthIssue,
    updatedEntry: Record<string, unknown>,
    ragRoot: string,
  ): Promise<boolean> {
    try {
      const doc = await this.deps.yamlReader.readAndValidate(issue.yamlPath, 2) as Level2;
      const childIndex = this.extractChildIndex(issue.entryKey);
      const children = [...(doc.children ?? [])];
      if (childIndex === null || childIndex < 0 || childIndex >= children.length) {
        return false;
      }

      const currentChild = children[childIndex] as ChildRefL2;
      const nextChild = await this.buildHealedChild(issue, currentChild, updatedEntry);
      if (!nextChild) {
        return false;
      }

      children[childIndex] = nextChild;
      const now = new Date().toISOString();
      const nextDoc: Level2 = {
        ...doc,
        rag_meta: {
          ...doc.rag_meta,
          last_verified: now,
        },
        children,
      };

      await this.deps.yamlWriter.writeAndValidate(issue.yamlPath, nextDoc, 2);
      await this.deps.yamlReader.readAndValidate(issue.yamlPath, 2);
      await this.appendHealingChangelog(issue, ragRoot);
      return true;
    } catch {
      return false;
    }
  }

  private extractChildIndex(entryKey: string): number | null {
    const match = entryKey.match(/^children\[(\d+)\]$/);
    if (!match) return null;
    return Number.parseInt(match[1] ?? '', 10);
  }

  private async buildHealedChild(
    issue: HealthIssue,
    currentChild: ChildRefL2,
    result: Record<string, unknown>,
  ): Promise<ChildRefL2 | null> {
    const payload = this.unwrapUpdatedEntry(result);
    const now = new Date().toISOString();
    const nextChild: ChildRefL2 = {
      ...currentChild,
      last_verified: now,
    };

    if (issue.type === 'ORPHAN') {
      const replacementLocation = this.readStringField(payload, ['location', 'replacement_location', 'resolved_path', 'path']);
      if (!replacementLocation || !this.deps.fileSystem.existsSync(replacementLocation)) {
        return null;
      }
      nextChild.location = replacementLocation;
      const lineCount = await this.countLines(replacementLocation);
      if (lineCount > 0) {
        nextChild.lines = { start: currentChild.lines.start, end: lineCount };
      }
    }

    if (issue.type === 'LINE_DRIFT') {
      const lineCount = await this.countLines(nextChild.location);
      if (lineCount <= 0) {
        return null;
      }
      nextChild.lines = { start: currentChild.lines.start, end: lineCount };
    }

    if (issue.type === 'STALE') {
      const actualLineCount = await this.countLines(nextChild.location);
      if (actualLineCount > 0 && currentChild.lines.end > actualLineCount) {
        nextChild.lines = { start: currentChild.lines.start, end: actualLineCount };
      }
    }

    const summary = this.readStringField(payload, ['summary']);
    if (summary) {
      nextChild.summary = summary;
    }

    const lines = this.extractLines(payload['lines']);
    if (lines) {
      nextChild.lines = lines;
    }

    const sectionRefs = this.extractSectionRefs(payload['sections']);
    if (sectionRefs) {
      if (sectionRefs.length > 0) {
        nextChild.sections = sectionRefs;
      } else {
        delete nextChild.sections;
      }
    }

    const seeAlso = this.extractStringArray(payload['see_also']);
    if (seeAlso) {
      if (seeAlso.length > 0) {
        nextChild.see_also = seeAlso;
      } else {
        delete nextChild.see_also;
      }
    }

    return nextChild;
  }

  private unwrapUpdatedEntry(result: Record<string, unknown>): Record<string, unknown> {
    const entry = result['entry'];
    if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      return entry as Record<string, unknown>;
    }

    const updatedEntry = result['updated_entry'];
    if (updatedEntry && typeof updatedEntry === 'object' && !Array.isArray(updatedEntry)) {
      return updatedEntry as Record<string, unknown>;
    }

    return result;
  }

  private readStringField(
    payload: Record<string, unknown>,
    keys: readonly string[],
  ): string | undefined {
    for (const key of keys) {
      const value = payload[key];
      if (typeof value === 'string' && value.length > 0) {
        return value;
      }
    }
    return undefined;
  }

  private extractLines(value: unknown): { start: number; end: number } | null {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return null;
    }

    const start = Number((value as { start?: unknown }).start);
    const end = Number((value as { end?: unknown }).end);
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end < 1) {
      return null;
    }

    return { start, end };
  }

  private extractSectionRefs(value: unknown): SectionRef[] | null {
    if (!Array.isArray(value)) {
      return null;
    }

    const refs: SectionRef[] = [];
    for (const section of value) {
      if (typeof section === 'string' && section.length > 0) {
        refs.push({ name: section, lines: { start: 1, end: 1 }, summary: section });
        continue;
      }

      if (!section || typeof section !== 'object' || Array.isArray(section)) {
        continue;
      }

      const name = typeof section.name === 'string' ? section.name : undefined;
      const summary = typeof section.summary === 'string' ? section.summary : name;
      const lines = this.extractLines(section.lines);
      if (!name || !summary || !lines) {
        continue;
      }
      refs.push({ name, summary, lines });
    }

    return refs;
  }

  private extractStringArray(value: unknown): string[] | null {
    if (!Array.isArray(value)) {
      return null;
    }

    return value.filter((item): item is string => typeof item === 'string' && item.length > 0);
  }

  private async appendHealingChangelog(
    issue: HealthIssue,
    ragRoot: string,
  ): Promise<void> {
    try {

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
        statsMap.set(domain, { domain, checks: 0, healed: 0, orphans: 0, failures: 0, structural: 0 });
      }
      const s = statsMap.get(domain)!;
      statsMap.set(domain, {
        ...s,
        checks: s.checks + 1,
        structural: s.structural + (issue.type === 'INVALID_YAML' ? 1 : 0),
      });
    }

    for (const result of healResults) {
      const domain = this.extractDomain(result.issue.yamlPath);
      if (!statsMap.has(domain)) {
        statsMap.set(domain, { domain, checks: 0, healed: 0, orphans: 0, failures: 0, structural: 0 });
      }
      const s = statsMap.get(domain)!;
      if (result.healed) {
        statsMap.set(domain, { ...s, healed: s.healed + 1 });
        continue;
      }
      if (result.stillOrphan) {
        statsMap.set(domain, { ...s, orphans: s.orphans + 1 });
        continue;
      }
      statsMap.set(domain, { ...s, failures: s.failures + 1 });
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
      const status = s.structural > 0
        ? 'STRUCTURAL'
        : s.orphans > 0
          ? 'ORPHANS'
          : s.failures > 0
            ? 'ISSUES'
            : s.healed > 0
              ? 'HEALED'
              : 'OK';
      const dom = s.domain.padEnd(16);
      return `${dom} | ${String(s.checks).padStart(6)} | ${String(s.healed).padStart(6)} | ${String(s.orphans).padStart(7)} | ${status}`;
    });

    return [header, divider, ...rows].join('\n');
  }

  private computeExitCode(orphans: number, issues: readonly HealthIssue[]): 0 | 1 | 2 {
    if (issues.length === 0) return 0;
    if (issues.some((issue) => issue.type === 'INVALID_YAML')) return 2;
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

  private getErrorMessage(err: unknown): string {
    if (err instanceof Error && err.message) {
      return err.message;
    }
    return 'unknown error';
  }
}
