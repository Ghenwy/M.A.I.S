import nodePath from 'path';
import * as yaml from 'js-yaml';
import type { GenerateRagPort, GenerateRagInput, GenerateRagOutput } from '../ports/inbound/GenerateRagPort.js';
import type { FileSystemPort } from '../ports/outbound/FileSystemPort.js';
import type { YamlWriterPort } from '../ports/outbound/YamlWriterPort.js';
import type { AgentDispatchPort, AgentInput } from '../ports/outbound/AgentDispatchPort.js';
import type { RegistryPort } from '../ports/outbound/RegistryPort.js';
import type { Level0, DomainRef } from '../domain/schemas/level-0.js';
import type { Level2, ChildRefL2, SectionRef } from '../domain/schemas/level-2.js';

const RAG_VERSION = '0.1.0';
const MAX_PARALLEL_ANALYSTS = 7;
const MAX_PARALLEL_VERIFIERS = 4;
const MIN_SUMMARY_WORDS = 8;

export interface ServiceDeps {
  fileSystem: FileSystemPort;
  yamlWriter: YamlWriterPort;
  agentDispatch: AgentDispatchPort;
  registry: RegistryPort;
}

interface AnalystFileResult {
  path: string;
  startLine: number;
  endLine: number;
  summary: string;
  importance: 'critical' | 'high' | 'medium' | 'low';
  sections: string[];
  see_also: string[];
}

interface AnalystResult {
  domain: string;
  sourcePath: string;
  files: AnalystFileResult[];
}

interface DomainDraft {
  domainName: string;
  domainOutputPath: string;
  sourcePath: string;
  yaml: Level2;
}

interface VerifierEntry {
  location: string;
  verified: boolean;
  status: 'OK' | 'ORPHAN' | 'LINE_DRIFT';
  line_count?: number;
}

function isValidImportance(val: string): val is 'critical' | 'high' | 'medium' | 'low' {
  return ['critical', 'high', 'medium', 'low'].includes(val);
}

function passesQualityGate(summary: string, filePath: string): boolean {
  const wordCount = summary.trim().split(/\s+/).length;
  const basename = nodePath.basename(filePath);
  return wordCount >= MIN_SUMMARY_WORDS && summary !== basename;
}

function batchArray<T>(arr: readonly T[], size: number): T[][] {
  const batches: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    batches.push(arr.slice(i, i + size) as T[]);
  }
  return batches;
}

function buildSectionRefs(sections: string[]): SectionRef[] {
  return sections.map(name => ({ name, lines: { start: 1, end: 1 }, summary: name }));
}

export class GenerationService implements GenerateRagPort {
  private readonly deps: ServiceDeps;

  constructor(deps: ServiceDeps) {
    this.deps = deps;
  }

  async generate(input: GenerateRagInput): Promise<GenerateRagOutput> {
    if (input.dryRun === true) {
      return this.executeDryRun(input);
    }
    return this.executeFullGeneration(input);
  }

  private executeDryRun(input: GenerateRagInput): GenerateRagOutput {
    const sourcePaths = this.surveyPhase(input);
    return {
      success: true,
      ragPath: input.outputPath,
      domainsGenerated: sourcePaths.length,
      filesIndexed: 0,
    };
  }

  private async executeFullGeneration(input: GenerateRagInput): Promise<GenerateRagOutput> {
    const sourcePaths = this.surveyPhase(input);
    const analystResults = await this.analyzePhase(sourcePaths);
    const domainDrafts = this.buildYamlPhase(input, analystResults);
    const verifiedDrafts = await this.verifyPhase(domainDrafts);
    return this.writePhase(input, verifiedDrafts);
  }

  private surveyPhase(input: GenerateRagInput): readonly string[] {
    return input.sourcePaths;
  }

  private async analyzePhase(sourcePaths: readonly string[]): Promise<AnalystResult[]> {
    const batches = batchArray(sourcePaths, MAX_PARALLEL_ANALYSTS);
    const results: AnalystResult[] = [];
    for (const batch of batches) {
      const inputs: AgentInput[] = batch.map(sp => ({ role: 'analyst' as const, context: { sourcePath: sp } }));
      const outputs = await this.deps.agentDispatch.dispatchParallel(inputs);
      for (let i = 0; i < outputs.length; i++) {
        const output = outputs[i];
        if (!output.success) continue;
        const parsed = this.parseAnalystOutput(output.result, batch[i] ?? '');
        if (parsed !== null) results.push(parsed);
      }
    }
    return results;
  }

  private parseAnalystOutput(result: Record<string, unknown>, sourcePath: string): AnalystResult | null {
    const domain = result['domain'];
    const files = result['files'];
    if (typeof domain !== 'string' || !Array.isArray(files)) return null;

    const filtered = (files as unknown[]).reduce<AnalystFileResult[]>((acc, raw) => {
      const file = raw as Record<string, unknown>;
      const filePath = String(file['path'] ?? '');
      const summary = String(file['summary'] ?? '');
      if (!passesQualityGate(summary, filePath)) return acc;

      const rawImportance = String(file['importance'] ?? 'medium');
      acc.push({
        path: filePath,
        startLine: Number(file['startLine'] ?? 1),
        endLine: Number(file['endLine'] ?? 1),
        summary,
        importance: isValidImportance(rawImportance) ? rawImportance : 'medium',
        sections: Array.isArray(file['sections']) ? (file['sections'] as string[]) : [],
        see_also: Array.isArray(file['see_also']) ? (file['see_also'] as string[]) : [],
      });
      return acc;
    }, []);

    return { domain, sourcePath, files: filtered };
  }

  private buildYamlPhase(input: GenerateRagInput, results: AnalystResult[]): DomainDraft[] {
    const now = new Date().toISOString();
    return results.map(result => this.buildDomainDraft(input, result, now));
  }

  private buildDomainDraft(input: GenerateRagInput, result: AnalystResult, now: string): DomainDraft {
    const domainOutputPath = nodePath.join(input.outputPath, result.domain);
    const children: ChildRefL2[] = result.files.map(f => this.buildChildRef(f, now));
    const summary = `${result.domain} domain with ${result.files.length} indexed source files`;

    const level2: Level2 = {
      rag_meta: {
        rag_version: RAG_VERSION,
        level: 2,
        parent: nodePath.join(input.outputPath, '_index.yaml'),
        last_verified: now,
      },
      domain: result.domain,
      source_path: result.sourcePath,
      summary,
      children,
    };

    return {
      domainName: result.domain,
      domainOutputPath,
      sourcePath: result.sourcePath,
      yaml: level2,
    };
  }

  private buildChildRef(file: AnalystFileResult, now: string): ChildRefL2 {
    const sections = buildSectionRefs(file.sections);
    const base: ChildRefL2 = {
      name: nodePath.basename(file.path),
      location: file.path,
      lines: { start: file.startLine, end: file.endLine },
      importance: file.importance,
      summary: file.summary,
      last_verified: now,
    };
    return {
      ...base,
      ...(sections.length > 0 ? { sections } : {}),
      ...(file.see_also.length > 0 ? { see_also: file.see_also } : {}),
    };
  }

  private async verifyPhase(drafts: DomainDraft[]): Promise<DomainDraft[]> {
    const batches = batchArray(drafts, MAX_PARALLEL_VERIFIERS);
    const verified: DomainDraft[] = [];
    for (const batch of batches) {
      const inputs: AgentInput[] = batch.map(d => ({
        role: 'verifier' as const,
        context: { domain: d.domainName, entries: d.yaml.children ?? [] },
      }));
      const outputs = await this.deps.agentDispatch.dispatchParallel(inputs);
      for (let i = 0; i < batch.length; i++) {
        const output = outputs[i];
        const draft = batch[i] as DomainDraft;
        if (output?.success === true) {
          verified.push(this.applyVerifierOutput(draft, output.result));
        } else {
          verified.push(draft);
        }
      }
    }
    return verified;
  }

  private applyVerifierOutput(draft: DomainDraft, result: Record<string, unknown>): DomainDraft {
    const entries = result['entries'];
    if (!Array.isArray(entries)) return draft;

    const vMap = new Map<string, VerifierEntry>();
    for (const e of entries as VerifierEntry[]) vMap.set(e.location, e);

    const filteredChildren = (draft.yaml.children ?? []).reduce<ChildRefL2[]>((acc, child) => {
      const ve = vMap.get(child.location);
      if (!ve) { acc.push(child); return acc; }
      if (ve.status === 'ORPHAN') return acc;
      if (ve.status === 'LINE_DRIFT' && ve.line_count !== undefined) {
        acc.push({ ...child, lines: { start: child.lines.start, end: ve.line_count } });
        return acc;
      }
      acc.push(child);
      return acc;
    }, []);

    return { ...draft, yaml: { ...draft.yaml, children: filteredChildren } };
  }

  private async writePhase(input: GenerateRagInput, drafts: DomainDraft[]): Promise<GenerateRagOutput> {
    const now = new Date().toISOString();
    await this.deps.fileSystem.mkdir(input.outputPath, { recursive: true });

    let totalFiles = 0;
    const domainRefs: DomainRef[] = [];

    for (const draft of drafts) {
      await this.deps.fileSystem.mkdir(draft.domainOutputPath, { recursive: true });
      const domainIndexPath = nodePath.join(draft.domainOutputPath, '_index.yaml');
      await this.deps.yamlWriter.writeAndValidate(domainIndexPath, draft.yaml, 2);
      totalFiles += draft.yaml.children?.length ?? 0;

      domainRefs.push({
        name: draft.domainName,
        path: draft.domainOutputPath,
        index: domainIndexPath,
        source_path: draft.sourcePath,
        summary: draft.yaml.summary,
        last_verified: now,
      });
    }

    const rootIndexPath = nodePath.join(input.outputPath, '_index.yaml');
    const level0: Level0 = {
      rag_meta: { rag_version: RAG_VERSION, level: 0, generated_at: now, last_verified: now, project_name: input.ragName },
      domains: domainRefs,
    };
    await this.deps.yamlWriter.writeAndValidate(rootIndexPath, level0, 0);

    await this.writeChangelog(input.outputPath, input.ragName, drafts.length, totalFiles, now);

    const registryEntry = await this.deps.registry.register({
      name: input.ragName,
      path: input.outputPath,
      index: rootIndexPath,
      active: true,
    });

    return {
      success: true,
      ragPath: input.outputPath,
      domainsGenerated: drafts.length,
      filesIndexed: totalFiles,
      registryEntry: registryEntry.name,
    };
  }

  private async writeChangelog(outputPath: string, ragName: string, domains: number, files: number, now: string): Promise<void> {
    const changelogPath = nodePath.join(outputPath, '_changelog.yaml');
    const event = { timestamp: now, action: 'generate', rag_name: ragName, details: { domains_generated: domains, files_indexed: files } };
    const content = yaml.dump({ events: [event] }, { indent: 2 });
    await this.deps.fileSystem.writeFile(changelogPath, content);
  }
}
