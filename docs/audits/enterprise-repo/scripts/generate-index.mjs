import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outputPath = path.join(rootDir, 'indice.md');
const sectionOrder = ['root', 'adrs', 'evidence'];

async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'scripts') continue;
      files.push(...await walk(fullPath));
      continue;
    }
    if (!entry.name.endsWith('.md')) continue;
    if (entry.name === 'indice.md') continue;
    files.push(fullPath);
  }

  return files.sort((a, b) => a.localeCompare(b));
}

function firstHeading(markdown) {
  const match = markdown.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : null;
}

function firstSummaryLine(markdown) {
  const lines = markdown
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => !line.startsWith('#'))
    .filter((line) => !line.startsWith('|'))
    .filter((line) => !line.startsWith('```'))
    .filter((line) => !line.startsWith('---'));

  return (lines[0] ?? 'Documento sin resumen breve.').replace(/^-\s+/, '');
}

function groupFor(relativePath) {
  const [firstPart] = relativePath.split('/');
  if (!firstPart || !relativePath.includes('/')) return 'root';
  return firstPart;
}

function sectionLabel(group) {
  if (group === 'root') return 'Dossier Principal';
  if (group === 'adrs') return 'ADRs';
  if (group === 'evidence') return 'Evidencia';
  return group;
}

function sortDocs(group, docs) {
  if (group === 'root') {
    const priority = [
      'README.md',
      'product-degradation-census.md',
      'remediation-10-sprints.md',
      'annex-webos.md',
      'annex-agent-lab.md',
      'annex-claude.md',
      'annex-repo-governance.md',
      'backlog-remediation.md',
    ];

    return docs.sort((a, b) => {
      const left = priority.indexOf(a.relativePath);
      const right = priority.indexOf(b.relativePath);
      const leftRank = left === -1 ? Number.MAX_SAFE_INTEGER : left;
      const rightRank = right === -1 ? Number.MAX_SAFE_INTEGER : right;
      return leftRank - rightRank || a.relativePath.localeCompare(b.relativePath);
    });
  }

  return docs.sort((a, b) => a.relativePath.localeCompare(b.relativePath));
}

function buildContent(groups, generatedAt) {
  const orderedGroups = [
    ...sectionOrder.filter((group) => groups.has(group)),
    ...[...groups.keys()].filter((group) => !sectionOrder.includes(group)).sort(),
  ];

  const totalDocs = [...groups.values()].reduce((sum, docs) => sum + docs.length, 0);
  const quickLinks = groups.get('root') ?? [];

  const lines = [
    '# Indice Interactivo - Enterprise Audit Dossier',
    '',
    `Generado automaticamente: ${generatedAt}`,
    '',
    `Total de documentos indexados: ${totalDocs}`,
    '',
    'Regenerar:',
    '',
    '```bash',
    'node docs/audits/enterprise-repo/scripts/generate-index.mjs',
    '```',
    '',
    '## Navegacion Rapida',
    '',
  ];

  for (const doc of quickLinks) {
    lines.push(`- [${doc.title}](${doc.link})`);
  }

  lines.push('', '## Mapa Completo', '');

  for (const group of orderedGroups) {
    const docs = groups.get(group) ?? [];
    lines.push(`<details${group === 'root' ? ' open' : ''}>`);
    lines.push(`<summary><strong>${sectionLabel(group)}</strong> (${docs.length})</summary>`);
    lines.push('');

    for (const doc of docs) {
      lines.push(`- [${doc.title}](${doc.link})`);
      lines.push(`  Ruta: \`${doc.relativePath}\``);
      lines.push(`  Resumen: ${doc.summary}`);
    }

    lines.push('', '</details>', '');
  }

  return `${lines.join('\n').trim()}\n`;
}

async function main() {
  const markdownFiles = await walk(rootDir);
  const groups = new Map();

  for (const file of markdownFiles) {
    const relativePath = path.relative(rootDir, file).replaceAll(path.sep, '/');
    const link = relativePath;
    const markdown = await fs.readFile(file, 'utf8');
    const title = firstHeading(markdown) ?? path.basename(file, '.md');
    const summary = firstSummaryLine(markdown);
    const group = groupFor(relativePath);

    if (!groups.has(group)) {
      groups.set(group, []);
    }

    groups.get(group).push({
      title,
      summary,
      relativePath,
      link,
    });
  }

  for (const [group, docs] of groups.entries()) {
    groups.set(group, sortDocs(group, docs));
  }

  const content = buildContent(groups, new Date().toISOString());
  await fs.writeFile(outputPath, content, 'utf8');
  process.stdout.write(`Generated ${path.relative(process.cwd(), outputPath)}\n`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
