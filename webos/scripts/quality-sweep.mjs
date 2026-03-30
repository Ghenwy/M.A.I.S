#!/usr/bin/env node

import { promises as fs } from 'node:fs';
import path from 'node:path';

const MAX_MODULE_LOC = 650;
const DEFAULT_OUT_DIR = path.resolve(
  process.cwd(),
  '../.claude/Framework/temp/enterprise-remediation/sprint-04/artifacts',
);
const SOURCE_EXTENSIONS = new Set(['.ts', '.js', '.mjs', '.svelte']);
const OPEN_MAISTACK_RE = /\b(?:async\s+)?function\s+openMaiStack\s*\(/;
const IMPORT_RE = /(?:import\s+[^'"]*from\s+|import\s*\()\s*['"]([^'"]+)['"]/g;

function getArg(flag) {
  const index = process.argv.indexOf(flag);
  if (index === -1) return null;
  return process.argv[index + 1] ?? null;
}

function toPosix(filePath) {
  return filePath.split(path.sep).join('/');
}

async function ensureDir(dirPath) {
  await fs.mkdir(dirPath, { recursive: true });
}

async function collectFiles(rootDir, predicate) {
  const results = [];

  async function walk(currentDir) {
    let entries = [];
    try {
      entries = await fs.readdir(currentDir, { withFileTypes: true });
    } catch {
      return;
    }

    await Promise.all(entries.map(async (entry) => {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
        return;
      }

      if (predicate(fullPath)) {
        results.push(fullPath);
      }
    }));
  }

  await walk(rootDir);
  return results.sort();
}

async function readFileSafe(filePath) {
  try {
    return await fs.readFile(filePath, 'utf8');
  } catch {
    return '';
  }
}

function countLoc(source) {
  if (!source) return 0;
  const lines = source.split('\n');
  return lines.length;
}

function isScopedE2eFile(filePath) {
  const normalized = toPosix(filePath);
  return (
    normalized.endsWith('/e2e/helpers/maistack.ts') ||
    normalized.endsWith('/e2e/fork-tabs.spec.ts') ||
    /\/e2e\/maistack.*\.(spec|test)\.[cm]?[jt]sx?$/.test(normalized)
  );
}

function resolveImportTarget(importer, specifier, candidatesByPath) {
  const projectRoot = process.cwd();
  const importerDir = path.dirname(importer);
  const possibleBases = [];

  if (specifier.startsWith('.')) {
    possibleBases.push(path.resolve(importerDir, specifier));
  } else if (specifier.startsWith('@apps/')) {
    possibleBases.push(path.resolve(projectRoot, 'src/apps', specifier.slice('@apps/'.length)));
  } else {
    return null;
  }

  for (const base of possibleBases) {
    const variants = [
      base,
      `${base}.ts`,
      `${base}.js`,
      `${base}.mjs`,
      `${base}.svelte`,
      path.join(base, 'index.ts'),
      path.join(base, 'index.js'),
      path.join(base, 'index.mjs'),
      path.join(base, 'index.svelte'),
    ];

    for (const variant of variants) {
      if (candidatesByPath.has(variant)) {
        return variant;
      }
    }
  }

  return null;
}

function buildMarkdown(report) {
  const lines = [
    '# Quality Sweep Report',
    '',
    `Generated: ${report.generatedAt}`,
    '',
    '## Scope',
    '',
    `- Source root: \`${report.scope.sourceRoot}\``,
    `- E2E root: \`${report.scope.e2eRoot}\``,
    `- Max module LOC target: ${report.thresholds.maxModuleLoc}`,
    '',
    '## Summary',
    '',
    `- Source files scanned: ${report.summary.sourceFiles}`,
    `- E2E files scanned: ${report.summary.e2eFiles}`,
    `- Oversized files: ${report.summary.oversizedFiles}`,
    `- Duplicate openMaiStack helpers: ${report.summary.duplicateOpenMaiStackHelpers}`,
    `- Candidate unreferenced files: ${report.summary.candidateUnreferencedFiles}`,
    `- Orphan Playwright specs: ${report.summary.orphanPlaywrightSpecs}`,
    `- Session artifacts in repo tree: ${report.summary.sessionArtifactFiles}`,
    '',
    '## Oversized Files',
    '',
  ];

  if (report.oversizedFiles.length === 0) {
    lines.push('- none', '');
  } else {
    for (const item of report.oversizedFiles) {
      lines.push(`- \`${item.path}\` (${item.loc} LOC)`);
    }
    lines.push('');
  }

  lines.push('## Duplicate Helpers', '');
  if (report.duplicateHelpers.length === 0) {
    lines.push('- none', '');
  } else {
    for (const helper of report.duplicateHelpers) {
      lines.push(`- \`${helper.name}\` defined ${helper.occurrences.length} times`);
      for (const occurrence of helper.occurrences) {
        lines.push(`  - \`${occurrence}\``);
      }
    }
    lines.push('');
  }

  lines.push('## Candidate Unreferenced Files', '');
  if (report.candidateUnreferencedFiles.length === 0) {
    lines.push('- none', '');
  } else {
    for (const candidate of report.candidateUnreferencedFiles) {
      lines.push(`- \`${candidate}\``);
    }
    lines.push('');
  }

  lines.push('## Runner Discovery', '');
  if (report.orphanPlaywrightSpecs.length === 0 && report.orphanVitestSpecs.length === 0) {
    lines.push('- no orphan specs detected in scope', '');
  } else {
    for (const orphan of report.orphanPlaywrightSpecs) {
      lines.push(`- Playwright orphan: \`${orphan}\``);
    }
    for (const orphan of report.orphanVitestSpecs) {
      lines.push(`- Vitest orphan: \`${orphan}\``);
    }
    lines.push('');
  }

  lines.push('## Session Artifacts', '');
  lines.push(`- Files under \`src/apps/maistack/sessions\`: ${report.sessionArtifacts.fileCount}`);
  lines.push(`- Bytes under \`src/apps/maistack/sessions\`: ${report.sessionArtifacts.totalBytes}`);
  if (report.sessionArtifacts.samples.length > 0) {
    lines.push('- Sample files:');
    for (const sample of report.sessionArtifacts.samples) {
      lines.push(`  - \`${sample}\``);
    }
  }
  lines.push('');

  return `${lines.join('\n')}\n`;
}

async function main() {
  const projectRoot = process.cwd();
  const sourceRoot = path.resolve(projectRoot, 'src/apps/maistack');
  const e2eRoot = path.resolve(projectRoot, 'e2e');
  const sessionArtifactsRoot = path.resolve(sourceRoot, 'sessions');
  const outDir = path.resolve(projectRoot, getArg('--out-dir') ?? DEFAULT_OUT_DIR);

  const sourceFiles = await collectFiles(
    sourceRoot,
    (filePath) => SOURCE_EXTENSIONS.has(path.extname(filePath)),
  );
  const e2eFiles = await collectFiles(
    e2eRoot,
    (filePath) => SOURCE_EXTENSIONS.has(path.extname(filePath)) && isScopedE2eFile(filePath),
  );
  const sourceEmbeddedE2eFiles = await collectFiles(
    sourceRoot,
    (filePath) =>
      /\.(spec|test)\.[cm]?[jt]sx?$/.test(filePath) &&
      filePath.includes(`${path.sep}e2e${path.sep}`),
  );

  const sourceContents = new Map();
  const e2eContents = new Map();
  for (const filePath of [...sourceFiles, ...e2eFiles]) {
    const content = await readFileSafe(filePath);
    if (filePath.startsWith(sourceRoot)) {
      sourceContents.set(filePath, content);
    } else {
      e2eContents.set(filePath, content);
    }
  }

  const oversizedFiles = [...sourceContents.entries(), ...e2eContents.entries()]
    .map(([filePath, content]) => ({
      path: toPosix(path.relative(projectRoot, filePath)),
      loc: countLoc(content),
    }))
    .filter((entry) => entry.loc > MAX_MODULE_LOC)
    .sort((left, right) => right.loc - left.loc);

  const duplicateHelpers = [];
  const openMaiStackOccurrences = [...e2eContents.entries()]
    .filter(([, content]) => OPEN_MAISTACK_RE.test(content))
    .map(([filePath]) => toPosix(path.relative(projectRoot, filePath)));
  if (openMaiStackOccurrences.length > 1) {
    duplicateHelpers.push({ name: 'openMaiStack', occurrences: openMaiStackOccurrences });
  }

  const candidateSourceFiles = sourceFiles.filter((filePath) => {
    const ext = path.extname(filePath);
    if (!SOURCE_EXTENSIONS.has(ext)) return false;
    const rel = toPosix(path.relative(projectRoot, filePath));
    if (rel.endsWith('.test.ts')) return false;
    if (rel.includes('/__tests__/')) return false;
    return true;
  });

  const candidatesByPath = new Set(candidateSourceFiles);
  const inDegree = new Map(candidateSourceFiles.map((filePath) => [filePath, 0]));

  for (const [importer, content] of sourceContents.entries()) {
    let match;
    while ((match = IMPORT_RE.exec(content)) !== null) {
      const resolved = resolveImportTarget(importer, match[1], candidatesByPath);
      if (!resolved) continue;
      inDegree.set(resolved, (inDegree.get(resolved) ?? 0) + 1);
    }
  }

  const rootEntries = new Set([
    path.resolve(projectRoot, 'src/apps/maistack/MaiStack.svelte'),
    path.resolve(projectRoot, 'src/apps/maistack/MaiStackGit.svelte'),
  ]);
  const candidateUnreferencedFiles = candidateSourceFiles
    .filter((filePath) => !rootEntries.has(filePath))
    .filter((filePath) => (inDegree.get(filePath) ?? 0) === 0)
    .map((filePath) => toPosix(path.relative(projectRoot, filePath)))
    .sort();

  const orphanPlaywrightSpecs = sourceEmbeddedE2eFiles
    .map((filePath) => toPosix(path.relative(projectRoot, filePath)))
    .sort();

  const orphanVitestSpecs = [];

  const sessionArtifactFiles = await collectFiles(
    sessionArtifactsRoot,
    (filePath) => !filePath.endsWith('.gitkeep'),
  );
  const sessionArtifactStats = await Promise.all(
    sessionArtifactFiles.map(async (filePath) => ({
      filePath,
      stat: await fs.stat(filePath),
    })),
  );
  const sessionArtifactBytes = sessionArtifactStats.reduce((sum, entry) => sum + entry.stat.size, 0);

  const report = {
    generatedAt: new Date().toISOString(),
    scope: {
      sourceRoot: toPosix(path.relative(projectRoot, sourceRoot)),
      e2eRoot: toPosix(path.relative(projectRoot, e2eRoot)),
    },
    thresholds: {
      maxModuleLoc: MAX_MODULE_LOC,
    },
    summary: {
      sourceFiles: sourceFiles.length,
      e2eFiles: e2eFiles.length,
      oversizedFiles: oversizedFiles.length,
      duplicateOpenMaiStackHelpers: duplicateHelpers.length,
      candidateUnreferencedFiles: candidateUnreferencedFiles.length,
      orphanPlaywrightSpecs: orphanPlaywrightSpecs.length,
      sessionArtifactFiles: sessionArtifactFiles.length,
    },
    oversizedFiles,
    duplicateHelpers,
    candidateUnreferencedFiles,
    orphanPlaywrightSpecs,
    orphanVitestSpecs,
    sessionArtifacts: {
      fileCount: sessionArtifactFiles.length,
      totalBytes: sessionArtifactBytes,
      samples: sessionArtifactFiles
        .slice(0, 10)
        .map((filePath) => toPosix(path.relative(projectRoot, filePath))),
    },
  };

  await ensureDir(outDir);
  await fs.writeFile(
    path.join(outDir, 'quality-sweep.json'),
    `${JSON.stringify(report, null, 2)}\n`,
    'utf8',
  );
  await fs.writeFile(
    path.join(outDir, 'quality-sweep.md'),
    buildMarkdown(report),
    'utf8',
  );

  process.stdout.write(`${JSON.stringify(report.summary, null, 2)}\n`);
}

await main();
