// build.js -- writes a RAG index from the analysis an agent produced.
// Mechanical only: it checks that each file exists, fits line ranges to the real file, validates
// against the level schemas and writes the YAML. It never writes or rewrites a summary.
//
// Usage: node build.js --name <rag> --output <dir> --analysis <file.json> [--settings <path>] [--no-register]
// Analysis: { domains: [{ name, source_path, summary, files: [{ path, summary, importance,
//             lines?: {start,end}, sections?: [{name, lines, summary}], see_also?: [] }] }] }
// Paths are relative to the current directory (the project root). Run again with more domains
// to extend an index: domains with the same name are replaced, the rest are kept.
// A domain whose files are all gone is dropped with { "remove": ["<domain>"] } (alone or next to
// "domains"): its index file is deleted and it leaves the root index.
// Exit: 0 index written | 1 nothing written | 2 bad usage or unreadable analysis.
import fs from 'fs';
import path from 'path';
import * as yaml from 'js-yaml';
import { z } from 'zod';
import { readYaml, writeYaml } from './yaml-io.js';
import { register } from './registry.js';

const RAG_VERSION = '1.0.0';
const MIN_SUMMARY_WORDS = 8;
const DOMAIN_NAME_PATTERN = /^[a-z0-9][a-z0-9_-]*$/;

const LinesInput = z.object({ start: z.number().int().min(1), end: z.number().int().min(1) });

const FileInput = z.object({
  path: z.string().min(1),
  summary: z.string().min(1),
  importance: z.enum(['critical', 'high', 'medium', 'low']),
  lines: LinesInput.optional(),
  sections: z.array(z.object({ name: z.string().min(1), lines: LinesInput, summary: z.string().min(1) })).optional(),
  see_also: z.array(z.string()).optional(),
});

const AnalysisInput = z.object({
  domains: z.array(z.object({
    name: z.string().regex(DOMAIN_NAME_PATTERN),
    source_path: z.string().min(1),
    summary: z.string().min(1),
    files: z.array(FileInput).min(1),
  })).default([]),
  remove: z.array(z.string().regex(DOMAIN_NAME_PATTERN)).default([]),
}).refine(input => input.domains.length + input.remove.length > 0, {
  message: 'analysis needs at least one domain to write or one name in remove',
});

function parseArgs(argv) {
  const options = { register: true };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === '--no-register') {
      options.register = false;
      continue;
    }
    const value = argv[i + 1];
    if (flag === '--name') options.name = value;
    if (flag === '--output') options.output = value;
    if (flag === '--analysis') options.analysis = value;
    if (flag === '--settings') options.settings = value;
    i++;
  }
  return options;
}

function toPosix(filePath) {
  return filePath.split(path.sep).join('/');
}

// A path is usable when it stays inside the project root.
function toProjectRelative(filePath, projectRoot) {
  const absolute = path.resolve(projectRoot, filePath);
  const relative = path.relative(projectRoot, absolute);
  const escapes = relative.startsWith('..') || path.isAbsolute(relative);
  if (escapes) return null;
  return toPosix(relative);
}

function countLines(absolutePath) {
  const content = fs.readFileSync(absolutePath, 'utf8');
  if (content.length === 0) return 0;
  const lines = content.split('\n');
  const endsWithNewline = content.endsWith('\n');
  return endsWithNewline ? lines.length - 1 : lines.length;
}

function isWeakSummary(summary, fileName) {
  const words = summary.trim().split(/\s+/);
  const tooShort = words.length < MIN_SUMMARY_WORDS;
  const isFileName = summary.trim() === fileName;
  return tooShort || isFileName;
}

function fitLines(lines, lineCount) {
  if (!lines) return { start: 1, end: lineCount };
  const end = Math.min(lines.end, lineCount);
  const start = Math.min(lines.start, end);
  return { start, end };
}

function fitSections(sections, lineCount) {
  if (!sections) return undefined;
  const inside = sections.filter(section => section.lines.start <= lineCount);
  const fitted = inside.map(section => ({
    name: section.name,
    lines: fitLines(section.lines, lineCount),
    summary: section.summary,
  }));
  return fitted.length > 0 ? fitted : undefined;
}

function buildChild(file, projectRoot, now) {
  const location = toProjectRelative(file.path, projectRoot);
  if (!location) return { rejected: 'OUTSIDE_PROJECT' };
  const absolute = path.join(projectRoot, location);
  const exists = fs.existsSync(absolute) && fs.statSync(absolute).isFile();
  if (!exists) return { rejected: 'FILE_NOT_FOUND' };
  const fileName = path.basename(location);
  if (isWeakSummary(file.summary, fileName)) return { rejected: 'WEAK_SUMMARY' };
  const lineCount = countLines(absolute);
  if (lineCount === 0) return { rejected: 'EMPTY_FILE' };

  const child = {
    name: fileName,
    location,
    lines: fitLines(file.lines, lineCount),
    importance: file.importance,
    summary: file.summary.trim(),
    last_verified: now,
  };
  const sections = fitSections(file.sections, lineCount);
  if (sections) child.sections = sections;
  if (file.see_also && file.see_also.length > 0) child.see_also = file.see_also;
  return { child };
}

function buildDomain(domain, projectRoot, now) {
  const children = [];
  const rejected = [];
  for (const file of domain.files) {
    const result = buildChild(file, projectRoot, now);
    if (result.child) children.push(result.child);
    if (result.rejected) rejected.push({ domain: domain.name, path: file.path, reason: result.rejected });
  }
  const level2 = {
    rag_meta: { rag_version: RAG_VERSION, level: 2, parent: '../_index.yaml', last_verified: now },
    domain: domain.name,
    source_path: toPosix(domain.source_path),
    summary: domain.summary.trim(),
    children,
  };
  return { level2, rejected };
}

function removeDomainIndex(ragRoot, domainName) {
  const domainDir = path.join(ragRoot, domainName);
  const domainIndexPath = path.join(domainDir, '_index.yaml');
  fs.rmSync(domainIndexPath, { force: true });
  const isEmptyDir = fs.existsSync(domainDir) && fs.readdirSync(domainDir).length === 0;
  if (isEmptyDir) {
    fs.rmdirSync(domainDir);
  }
}

async function readExistingDomains(rootIndexPath) {
  if (!fs.existsSync(rootIndexPath)) return { domains: [], generatedAt: null };
  const existing = await readYaml(rootIndexPath, 0);
  return { domains: existing.data.domains, generatedAt: existing.data.rag_meta.generated_at };
}

function appendChangelog(ragRoot, event) {
  const changelogPath = path.join(ragRoot, '_changelog.yaml');
  let events = [];
  if (fs.existsSync(changelogPath)) {
    const previous = yaml.load(fs.readFileSync(changelogPath, 'utf8'));
    if (previous && Array.isArray(previous.events)) events = previous.events;
  }
  events.push(event);
  fs.writeFileSync(changelogPath, yaml.dump({ events }, { lineWidth: 120 }), 'utf8');
}

export async function build(options) {
  const projectRoot = options.projectRoot ?? process.cwd();
  const analysis = AnalysisInput.parse(options.analysis);
  const now = options.now ?? new Date().toISOString();
  const ragRoot = path.resolve(projectRoot, options.output);
  const rootIndexPath = path.join(ragRoot, '_index.yaml');

  const written = [];
  const rejected = [];
  const newRefs = [];
  for (const domain of analysis.domains) {
    const result = buildDomain(domain, projectRoot, now);
    rejected.push(...result.rejected);
    if (result.level2.children.length === 0) continue;
    const domainIndex = `${domain.name}/_index.yaml`;
    await writeYaml(path.join(ragRoot, domainIndex), result.level2, 2);
    written.push({ name: domain.name, index: domainIndex, files: result.level2.children.length });
    newRefs.push({
      name: domain.name,
      path: domain.name,
      index: domainIndex,
      source_path: result.level2.source_path,
      summary: result.level2.summary,
      last_verified: now,
    });
  }

  const existing = await readExistingDomains(rootIndexPath);
  const writtenNames = new Set(newRefs.map(ref => ref.name));
  const existingNames = new Set(existing.domains.map(ref => ref.name));
  // A domain just written wins over a request to remove it.
  const removed = analysis.remove.filter(name => existingNames.has(name) && !writtenNames.has(name));

  if (written.length === 0 && removed.length === 0) {
    return { written: false, ragRoot: toPosix(path.relative(projectRoot, ragRoot)), domains: [], filesIndexed: 0, rejected, removed };
  }

  for (const domainName of removed) {
    removeDomainIndex(ragRoot, domainName);
  }
  const droppedNames = new Set([...writtenNames, ...removed]);
  const keptRefs = existing.domains.filter(ref => !droppedNames.has(ref.name));
  const level0 = {
    rag_meta: {
      rag_version: RAG_VERSION,
      level: 0,
      generated_at: existing.generatedAt ?? now,
      last_verified: now,
      project_name: options.name,
    },
    domains: [...keptRefs, ...newRefs],
  };
  await writeYaml(rootIndexPath, level0, 0);

  const filesIndexed = written.reduce((total, domain) => total + domain.files, 0);
  appendChangelog(ragRoot, {
    timestamp: now,
    action: existing.generatedAt ? 'update' : 'generate',
    rag_name: options.name,
    details: { domains: written.map(domain => domain.name), files_indexed: filesIndexed, rejected: rejected.length, removed },
  });

  const relativeRoot = toPosix(path.relative(projectRoot, ragRoot));
  let registered = false;
  if (options.register !== false) {
    await register(relativeRoot, options.name, options.settings);
    registered = true;
  }
  return { written: true, ragRoot: relativeRoot, rootIndex: `${relativeRoot}/_index.yaml`, domains: written, filesIndexed, rejected, removed, registered };
}

function fail(message, code, exitCode) {
  console.error(JSON.stringify({ error: message, code }));
  process.exit(exitCode);
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const options = parseArgs(process.argv.slice(2));
  const missing = ['name', 'output', 'analysis'].filter(key => !options[key]);
  if (missing.length > 0) {
    fail(`Missing --${missing.join(', --')}. Usage: node build.js --name <rag> --output <dir> --analysis <file.json> [--settings <path>] [--no-register]`, 'RAG_BUILD_USAGE', 2);
  }
  let analysis;
  try {
    analysis = JSON.parse(fs.readFileSync(options.analysis, 'utf8'));
  } catch (err) {
    fail(`Cannot read analysis file: ${err.message}`, 'RAG_BUILD_ANALYSIS', 2);
  }
  build({ ...options, analysis })
    .then(result => {
      process.stdout.write(JSON.stringify(result) + '\n');
      process.exit(result.written ? 0 : 1);
    })
    .catch(err => {
      const isShape = err instanceof z.ZodError;
      fail(err.message, isShape ? 'RAG_BUILD_ANALYSIS' : (err.code ?? 'RAG_BUILD_WRITE'), isShape ? 2 : 1);
    });
}
