import fs from 'fs';
import path from 'path';

const repoRoot = process.cwd();
const outputDir = path.join(
  repoRoot,
  '.claude/Framework/temp/enterprise-remediation/test-hygiene'
);

const TEST_ROOTS = [
  'webos/src',
  'webos/e2e',
  'maisrag/tests',
  '.claude/core/software/MaisMcp/test',
  '.claude/core/test',
  'agent-lab/test',
  'agent-lab/e2e',
];

const IGNORE_SEGMENTS = new Set([
  'node_modules',
  '.git',
  'coverage',
  'dist',
  'test-results',
]);

const ARTIFACT_EXTENSIONS = new Set(['.md', '.log', '.txt', '.json', '.toon']);
const TEST_EXTENSIONS = new Set(['.js', '.ts']);
const MANUAL_NOTES = {
  'agent-lab/test/routes/users.integration.report.md': {
    verdict: 'move',
    severity: 'high',
    reason:
      'Reporte versionado dentro del árbol de tests. No es ejecutable y contamina inventario/descubrimiento.',
  },
  'agent-lab/test/users-create.integration.test.md': {
    verdict: 'move',
    severity: 'high',
    reason:
      'Documento descriptivo dentro del árbol de tests. Debe vivir en docs/evidence, no en el runner tree.',
  },
  'agent-lab/test/routes/users.integration.testcontainers.template.js': {
    verdict: 'move',
    severity: 'medium',
    reason:
      'Template productivo, no suite runnable. Mantenerlo en test/ induce deuda y ruido de clasificación.',
  },
  '.claude/core/test/integration/test-full-pipeline.js': {
    verdict: 'manual',
    severity: 'medium',
    reason:
      'Prueba manual útil y referenciada por playbooks, pero fuera del runner maestro.',
  },
  '.claude/core/test/integration/test-plan-mode-suite.js': {
    verdict: 'manual',
    severity: 'medium',
    reason:
      'Suite manual referenciada por documentación, no runner-discovered.',
  },
  '.claude/core/test/integration/test-plan-to-executor.js': {
    verdict: 'manual',
    severity: 'medium',
    reason:
      'Suite manual útil para transición plan->executor, pero no integrada al runner.',
  },
  '.claude/core/test/integration/test-prd-to-plan.js': {
    verdict: 'manual',
    severity: 'medium',
    reason:
      'Suite manual útil para transición PRD->plan, pero no integrada al runner.',
  },
  '.claude/core/test/cleancode/test-cleancode-suite.js': {
    verdict: 'manual',
    severity: 'medium',
    reason:
      'Suite runnable fuera del runner maestro. Conviene decidir si se integra o se mueve a manual/.',
  },
  '.claude/core/test/cascade/.claude/Framework/cache/cascade-cache.json': {
    verdict: 'delete',
    severity: 'high',
    reason:
      'Artefacto de cache dentro del árbol de test; no es fixture ni input del runner.',
  },
  '.claude/core/test/cascade/.claude/Framework/cache/cascade-cache.toon': {
    verdict: 'delete',
    severity: 'high',
    reason:
      'Artefacto de cache dentro del árbol de test; no es fixture ni input del runner.',
  },
  '.claude/core/test/cascade/.claude/Framework/temp/logs/cascade.log': {
    verdict: 'delete',
    severity: 'high',
    reason:
      'Log generado dentro del árbol de test; debe salir del repo o moverse a evidencia temporal.',
  },
  '.claude/core/test/integration/.claude/Framework/temp/logs/cascade.log': {
    verdict: 'delete',
    severity: 'high',
    reason:
      'Log generado dentro del árbol de test; no forma parte de ninguna suite runnable.',
  },
};

function toPosix(filePath) {
  return filePath.split(path.sep).join('/');
}

function walk(dir) {
  const results = [];
  if (!fs.existsSync(dir)) {
    return results;
  }

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_SEGMENTS.has(entry.name)) {
      continue;
    }

    const fullPath = path.join(dir, entry.name);
    const relPath = toPosix(path.relative(repoRoot, fullPath));

    if (relPath.startsWith('.claude/Framework/temp/')) {
      continue;
    }

    if (
      relPath.includes('/.claude/Framework/cache/') ||
      relPath.includes('/.claude/Framework/temp/logs/')
    ) {
      continue;
    }

    if (entry.isDirectory()) {
      results.push(...walk(fullPath));
      continue;
    }

    results.push(relPath);
  }

  return results;
}

function count(pattern, source) {
  return (source.match(pattern) || []).length;
}

function readText(relPath) {
  return fs.readFileSync(path.join(repoRoot, relPath), 'utf8');
}

function ext(relPath) {
  return path.extname(relPath).toLowerCase();
}

function basename(relPath) {
  return path.basename(relPath);
}

function classifyWorkspace(relPath) {
  if (relPath.startsWith('webos/e2e/')) return 'webos:playwright';
  if (relPath.startsWith('webos/src/')) return 'webos:vitest';
  if (relPath.startsWith('maisrag/tests/')) return 'maisrag:vitest';
  if (relPath.startsWith('.claude/core/software/MaisMcp/test/')) return 'MaisMcp:node';
  if (relPath.startsWith('.claude/core/test/')) return 'core:runner';
  if (relPath.startsWith('agent-lab/e2e/')) return 'agent-lab:playwright';
  if (relPath.startsWith('agent-lab/test/')) return 'agent-lab:vitest';
  return 'unknown';
}

function belongsToTestInventory(relPath) {
  if (relPath.startsWith('webos/e2e/')) {
    return true;
  }

  if (relPath.startsWith('webos/src/')) {
    return (
      relPath.includes('/__tests__/') ||
      relPath.includes('/tests/') ||
      /\.test\.ts$/.test(relPath)
    );
  }

  return (
    relPath.startsWith('maisrag/tests/') ||
    relPath.startsWith('.claude/core/software/MaisMcp/test/') ||
    relPath.startsWith('.claude/core/test/') ||
    relPath.startsWith('agent-lab/test/') ||
    relPath.startsWith('agent-lab/e2e/')
  );
}

function parseCoreRunnerPaths() {
  const source = readText('.claude/core/test/runner.js');
  return new Set(
    [...source.matchAll(/path:\s*'([^']+)'/g)].map((match) => `.claude/core/test/${match[1]}`)
  );
}

function parseMcpDiscoveredPaths() {
  const pkg = JSON.parse(readText('.claude/core/software/MaisMcp/package.json'));
  const discovered = new Set();
  const scripts = Object.values(pkg.scripts || {});

  for (const script of scripts) {
    const matches = script.match(/test\/[^\s"']+/g) || [];
    for (const match of matches) {
      if (match.includes('*')) {
        const prefix = match.replace(/\*.*$/, '');
        const dir = path.join(repoRoot, '.claude/core/software/MaisMcp', prefix);
        if (!fs.existsSync(dir)) {
          continue;
        }
        for (const file of fs.readdirSync(dir)) {
          const relPath = toPosix(path.join('.claude/core/software/MaisMcp', prefix, file));
          if (/\.test\.js$/.test(relPath)) {
            discovered.add(relPath);
          }
        }
        continue;
      }

      discovered.add(toPosix(path.join('.claude/core/software/MaisMcp', match)));
    }
  }

  return discovered;
}

function parseRootScriptDiscoveredPaths() {
  const pkg = JSON.parse(readText('package.json'));
  const discovered = new Set();

  for (const script of Object.values(pkg.scripts || {})) {
    const matches = script.match(/\.claude\/core\/test\/[^\s"']+/g) || [];
    for (const match of matches) {
      discovered.add(match);
    }
  }

  return discovered;
}

function isRunnable(relPath, discovered) {
  if (discovered.core.has(relPath)) return true;
  if (discovered.mcp.has(relPath)) return true;
  if (discovered.rootScripts.has(relPath)) return true;
  if (relPath.startsWith('webos/e2e/') && /\.spec\.ts$/.test(relPath)) return true;
  if (relPath.startsWith('webos/src/') && /\.test\.ts$/.test(relPath)) return true;
  if (relPath.startsWith('maisrag/tests/') && /\.test\.ts$/.test(relPath)) return true;
  if (relPath.startsWith('agent-lab/e2e/') && /\.spec\.ts$/.test(relPath)) return true;
  if (relPath.startsWith('agent-lab/test/') && /\.test\.(js|ts)$/.test(relPath)) return true;
  return false;
}

function isSupportFile(relPath) {
  return (
    relPath.includes('/fixtures/') ||
    relPath.includes('/helpers/') ||
    relPath.includes('/setup/') ||
    relPath.endsWith('/test-helpers.js') ||
    relPath.endsWith('/test-utils.js') ||
    relPath.endsWith('/report-generator.js') ||
    relPath.endsWith('/README.md')
  );
}

function isArtifact(relPath) {
  if (relPath.includes('/fixtures/')) {
    return false;
  }

  if (ARTIFACT_EXTENSIONS.has(ext(relPath))) {
    return true;
  }

  return false;
}

function isTemplate(relPath) {
  return basename(relPath).includes('template');
}

function looksLikeTest(relPath) {
  return (
    /\.test\.(js|ts)$/.test(relPath) ||
    /\.spec\.ts$/.test(relPath) ||
    /\/test-[^/]+\.js$/.test(relPath) ||
    /test-cleancode-suite\.js$/.test(relPath) ||
    /project-root-safety\.js$/.test(relPath)
  );
}

function normalizeDuplicateStem(relPath) {
  const file = basename(relPath)
    .replace(/\.(test|spec)\.(js|ts)$/, '')
    .replace(/\.(unit|integration|acceptance|smoke)$/, '')
    .replace(/(?<!-)\d+$/, '');
  return `${path.dirname(relPath)}::${file}`;
}

function classify(relPath, discovered) {
  if (isRunnable(relPath, discovered)) {
    return 'runnable';
  }
  if (isSupportFile(relPath)) {
    return 'support';
  }
  if (isTemplate(relPath)) {
    return 'template';
  }
  if (isArtifact(relPath)) {
    return 'artifact';
  }
  if (looksLikeTest(relPath)) {
    return 'orphan';
  }
  return 'support';
}

function metrics(relPath) {
  if (!TEST_EXTENSIONS.has(ext(relPath))) {
    return null;
  }

  const text = readText(relPath);
  return {
    lines: text.split('\n').length,
    describeCount: count(/\bdescribe\s*\(/g, text),
    itCount: count(/\bit\s*\(/g, text),
    assertCount: count(/\bexpect\s*\(|\bassert\./g, text),
    mockCount: count(/\bvi\.mock\b|\bmock[A-Z_]|Mock[A-Z_]/g, text),
    skipCount: count(/\bdescribe\.skip\b|\bit\.skip\b/g, text),
    todoCount: count(/\bTODO\b|\bFIXME\b|\bXXX\b/g, text),
  };
}

function heuristicFlags(relPath, primaryClass, fileMetrics) {
  const flags = [];
  const fileName = basename(relPath);

  if (primaryClass === 'artifact' && relPath.includes('/test')) {
    flags.push('artifact_in_test_tree');
  }

  if (primaryClass === 'template') {
    flags.push('template_in_test_tree');
  }

  if (primaryClass === 'orphan') {
    flags.push('runner_gap');
  }

  if (
    fileMetrics &&
    /integration/.test(fileName) &&
    fileMetrics.mockCount >= 4 &&
    fileMetrics.assertCount > 0
  ) {
    flags.push('integration_named_but_mock_heavy');
  }

  if (
    fileMetrics &&
    fileMetrics.itCount > 0 &&
    fileMetrics.assertCount > 0 &&
    fileMetrics.assertCount < fileMetrics.itCount
  ) {
    flags.push('low_assertion_density');
  }

  if (fileMetrics && fileMetrics.skipCount > 0) {
    flags.push('contains_skipped_tests');
  }

  return flags;
}

function buildInventory() {
  const discovered = {
    core: parseCoreRunnerPaths(),
    mcp: parseMcpDiscoveredPaths(),
    rootScripts: parseRootScriptDiscoveredPaths(),
  };

  const files = TEST_ROOTS.flatMap((root) => walk(path.join(repoRoot, root)))
    .filter((relPath) => belongsToTestInventory(relPath))
    .sort();
  const records = files.map((relPath) => {
    const primaryClass = classify(relPath, discovered);
    const fileMetrics = metrics(relPath);
    return {
      path: relPath,
      workspace: classifyWorkspace(relPath),
      primaryClass,
      flags: heuristicFlags(relPath, primaryClass, fileMetrics),
      metrics: fileMetrics,
      note: MANUAL_NOTES[relPath] || null,
    };
  });

  const duplicateGroups = new Map();
  for (const record of records) {
    if (!looksLikeTest(record.path) || record.primaryClass === 'artifact') {
      continue;
    }

    const key = normalizeDuplicateStem(record.path);
    if (!duplicateGroups.has(key)) {
      duplicateGroups.set(key, []);
    }
    duplicateGroups.get(key).push(record.path);
  }

  const duplicates = [...duplicateGroups.values()]
    .filter((group) => group.length > 1)
    .map((group) => group.sort());

  const duplicateIndex = new Map();
  for (const group of duplicates) {
    const key = group.join('|');
    for (const relPath of group) {
      duplicateIndex.set(relPath, key);
    }
  }

  for (const record of records) {
    const groupKey = duplicateIndex.get(record.path);
    if (groupKey) {
      record.flags.push('duplicate_name_group');
      record.duplicateGroup = groupKey.split('|');
    }
  }

  const byClass = records.reduce((acc, record) => {
    acc[record.primaryClass] = (acc[record.primaryClass] || 0) + 1;
    return acc;
  }, {});

  const byWorkspace = records.reduce((acc, record) => {
    if (!acc[record.workspace]) {
      acc[record.workspace] = { total: 0, runnable: 0, orphan: 0, artifact: 0, template: 0 };
    }
    const slot = acc[record.workspace];
    slot.total += 1;
    if (record.primaryClass in slot) {
      slot[record.primaryClass] += 1;
    }
    return acc;
  }, {});

  return {
    generatedAt: new Date().toISOString(),
    summary: {
      totalFiles: records.length,
      byClass,
      byWorkspace,
      duplicateGroups: duplicates.length,
    },
    duplicates,
    records,
  };
}

function renderMarkdown(inventory) {
  const lines = [];
  lines.push('# Framework Test Hygiene');
  lines.push('');
  lines.push(`Generated: ${inventory.generatedAt}`);
  lines.push('');
  lines.push('## Summary');
  lines.push('');
  lines.push(`- Total files scanned: ${inventory.summary.totalFiles}`);
  lines.push(`- Runnable suites: ${inventory.summary.byClass.runnable || 0}`);
  lines.push(`- Support files: ${inventory.summary.byClass.support || 0}`);
  lines.push(`- Artifacts in test trees: ${inventory.summary.byClass.artifact || 0}`);
  lines.push(`- Templates in test trees: ${inventory.summary.byClass.template || 0}`);
  lines.push(`- Orphan/manual runner gaps: ${inventory.summary.byClass.orphan || 0}`);
  lines.push(`- Duplicate name groups: ${inventory.summary.duplicateGroups}`);
  lines.push('');
  lines.push('## Workspace Breakdown');
  lines.push('');

  for (const [workspace, stats] of Object.entries(inventory.summary.byWorkspace)) {
    lines.push(
      `- ${workspace}: total=${stats.total}, runnable=${stats.runnable}, orphan=${stats.orphan}, artifact=${stats.artifact}, template=${stats.template}`
    );
  }

  lines.push('');
  lines.push('## Recommended Actions');
  lines.push('');

  const noted = inventory.records.filter((record) => record.note);
  for (const record of noted) {
    lines.push(
      `- \`${record.note.verdict}\` ${record.path} (${record.note.severity}): ${record.note.reason}`
    );
  }

  lines.push('');
  lines.push('## Duplicate Candidates');
  lines.push('');

  if (inventory.duplicates.length === 0) {
    lines.push('- None');
  } else {
    for (const group of inventory.duplicates) {
      lines.push(`- ${group.join(' | ')}`);
    }
  }

  lines.push('');
  lines.push('## Runner Gaps');
  lines.push('');

  const runnerGaps = inventory.records.filter((record) => record.primaryClass === 'orphan');
  if (runnerGaps.length === 0) {
    lines.push('- None');
  } else {
    for (const record of runnerGaps) {
      const hint = record.note?.reason || record.flags.join(', ') || 'not runner-discovered';
      lines.push(`- ${record.path}: ${hint}`);
    }
  }

  lines.push('');
  lines.push('## Artifact/Test-Tree Pollution');
  lines.push('');

  const pollution = inventory.records.filter(
    (record) => record.primaryClass === 'artifact' || record.primaryClass === 'template'
  );
  if (pollution.length === 0) {
    lines.push('- None');
  } else {
    for (const record of pollution) {
      const hint = record.note?.reason || record.primaryClass;
      lines.push(`- ${record.path}: ${hint}`);
    }
  }

  return `${lines.join('\n')}\n`;
}

fs.mkdirSync(outputDir, { recursive: true });

const inventory = buildInventory();
const jsonPath = path.join(outputDir, 'framework-test-hygiene.json');
const mdPath = path.join(outputDir, 'framework-test-hygiene.md');

fs.writeFileSync(jsonPath, `${JSON.stringify(inventory, null, 2)}\n`);
fs.writeFileSync(mdPath, renderMarkdown(inventory));

console.log(`Wrote ${toPosix(path.relative(repoRoot, jsonPath))}`);
console.log(`Wrote ${toPosix(path.relative(repoRoot, mdPath))}`);
