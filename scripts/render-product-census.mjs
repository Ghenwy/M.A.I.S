import path from 'node:path';
import {
  CENSUS_PATH,
  LATEST_FINDINGS_PATH,
  REPO_ROOT,
  SEVERITY_ORDER,
  TYPE_ORDER,
  compareFindings,
  listRunDirectories,
  readJson,
  relativeToRepo,
  writeText,
} from './product-census-lib.mjs';

function anchorFor(id) {
  return id.toLowerCase().replace(/[^a-z0-9-]+/g, '-');
}

function statusBadge(status) {
  if (status === 'passed') return 'PASS';
  if (status === 'timed_out') return 'TIMEOUT';
  return 'FAIL';
}

function findingBlock(finding) {
  const lines = [
    `<a id="${anchorFor(finding.id)}"></a>`,
    `- \`${finding.id}\` | \`${finding.severity}\` | \`${finding.status}\` | \`${finding.classification}\` | \`${finding.type}\``,
    `  Ruta: \`${finding.paths.join(' ; ')}\``,
  ];

  if (finding.lineRefs.length > 0) {
    lines.push(`  Lineas: ${finding.lineRefs.join(', ')}`);
  }

  lines.push(`  Evidencia: \`${finding.evidence.command}\` -> ${finding.evidence.summary}`);

  if (finding.evidenceTraces.length > 0) {
    lines.push(`  Artefactos: ${finding.evidenceTraces.map((trace) => `\`${trace}\``).join(', ')}`);
  }

  lines.push(`  Impacto: ${finding.impact}`);
  lines.push(`  Fix rapido: ${finding.quickFix}`);
  lines.push(`  Fix correcto: ${finding.properFix}`);
  lines.push(`  Prueba de cierre: ${finding.closureTest}`);

  if (finding.waiver) {
    lines.push(`  Waiver: owner=\`${finding.waiver.owner}\`, expira=\`${finding.waiver.expiresAt}\`, motivo=${finding.waiver.reason}`);
  }

  return lines.join('\n');
}

function simpleFindingRef(finding) {
  return `- [\`${finding.id}\`](#${anchorFor(finding.id)}) | \`${finding.severity}\` | \`${finding.type}\` | \`${finding.path}\` | ${finding.title}`;
}

async function buildHistory() {
  const runs = await listRunDirectories();
  const recentRuns = runs.slice(-10).reverse();
  const history = [];

  for (const runDir of recentRuns) {
    const findingsPath = path.join(runDir, 'findings.json');
    const manifestPath = path.join(runDir, 'manifest.json');
    const findings = await readJson(findingsPath);
    const manifest = await readJson(manifestPath);

    history.push({
      runDir: relativeToRepo(runDir),
      generatedAt: findings?.generatedAt ?? manifest?.generatedAt ?? 'unknown',
      findings: findings?.findings?.length ?? 0,
      p0: findings?.severitySummary?.P0 ?? 0,
      p1: findings?.severitySummary?.P1 ?? 0,
      p2: findings?.severitySummary?.P2 ?? 0,
      p3: findings?.severitySummary?.P3 ?? 0,
    });
  }

  return history;
}

async function main() {
  const payload = await readJson(LATEST_FINDINGS_PATH);
  if (!payload) {
    throw new Error('No normalized findings found. Run `node scripts/normalize-findings.mjs` first.');
  }

  const findings = [...payload.findings].sort(compareFindings);
  const history = await buildHistory();
  const blockers = findings.filter((finding) => finding.severity === 'P0' || (finding.severity === 'P1' && ['security', 'ci', 'build', 'e2e'].includes(finding.type)));
  const quickWins = findings.filter((finding) => ['P1', 'P2'].includes(finding.severity) && !['security', 'e2e', 'build'].includes(finding.type)).slice(0, 20);

  const lines = [
    '# Product Degradation Census',
    '',
    `Generado: ${payload.generatedAt}`,
    `Run base: ${payload.runAt}`,
    `Fuente normalizada: \`${relativeToRepo(LATEST_FINDINGS_PATH)}\``,
    '',
    'Regenerar:',
    '',
    '```bash',
    'pnpm run census:product',
    '```',
    '',
    '## Resumen Ejecutivo',
    '',
    `- Hallazgos abiertos totales: ${findings.length}`,
    `- Severidades: P0=${payload.severitySummary.P0}, P1=${payload.severitySummary.P1}, P2=${payload.severitySummary.P2}, P3=${payload.severitySummary.P3}`,
    `- Waivers activos: ${payload.waivers.length}`,
    `- Bloqueadores de sign-off detectados: ${blockers.length}`,
    '',
    '## Estado Global Por Dominio',
    '',
    '| Dominio | Hallazgos | P0 | P1 | P2 | P3 | Gates OK | Gates KO |',
    '|---|---:|---:|---:|---:|---:|---:|---:|',
  ];

  for (const summary of payload.domainSummary) {
    lines.push(`| ${summary.domain} | ${summary.findings} | ${summary.p0} | ${summary.p1} | ${summary.p2} | ${summary.p3} | ${summary.passingGates} | ${summary.failingGates} |`);
  }

  lines.push('', '## Snapshot De Gates', '');

  for (const summary of payload.domainSummary) {
    lines.push(`### ${summary.domain}`, '');
    if (summary.gates.length === 0) {
      lines.push('- Sin gates ejecutados en esta pasada.', '');
      continue;
    }
    for (const gate of summary.gates) {
      lines.push(`- \`${gate.id}\` | ${statusBadge(gate.status)} | ${gate.label}`);
    }
    lines.push('');
  }

  lines.push('## Hallazgos Abiertos Por Severidad', '');

  for (const severity of SEVERITY_ORDER) {
    const scoped = findings.filter((finding) => finding.severity === severity);
    lines.push(`### ${severity}`, '');
    if (scoped.length === 0) {
      lines.push('- Sin hallazgos en esta severidad.', '');
      continue;
    }
    for (const finding of scoped) {
      lines.push(findingBlock(finding), '');
    }
  }

  lines.push('## Hallazgos Abiertos Por Tipo', '');

  for (const type of TYPE_ORDER) {
    const typed = findings.filter((finding) => finding.type === type);
    lines.push(`### ${type}`, '');
    if (typed.length === 0) {
      lines.push('- Sin hallazgos en este tipo.', '');
      continue;
    }
    for (const finding of typed) {
      lines.push(simpleFindingRef(finding));
    }
    lines.push('');
  }

  lines.push('## Quick Wins', '');
  if (quickWins.length === 0) {
    lines.push('- No hay quick wins identificados; revisar backlog estructural.', '');
  } else {
    for (const finding of quickWins) {
      lines.push(`- [\`${finding.id}\`](#${anchorFor(finding.id)}) | \`${finding.path}\` | ${finding.quickFix}`);
    }
    lines.push('');
  }

  lines.push('## Bloqueadores De Sign-Off', '');
  if (blockers.length === 0) {
    lines.push('- No hay bloqueadores explícitos en esta pasada.', '');
  } else {
    for (const finding of blockers) {
      lines.push(`- [\`${finding.id}\`](#${anchorFor(finding.id)}) | \`${finding.severity}\` | \`${finding.path}\` | ${finding.title}`);
    }
    lines.push('');
  }

  lines.push('## Waivers Justificados', '');
  if (payload.waivers.length === 0) {
    lines.push('- No hay waivers activos.', '');
  } else {
    for (const finding of findings.filter((item) => item.status === 'accepted-risk')) {
      lines.push(`- [\`${finding.id}\`](#${anchorFor(finding.id)}) | owner=\`${finding.waiver.owner}\` | expira=\`${finding.waiver.expiresAt}\` | ${finding.waiver.reason}`);
    }
    lines.push('');
  }

  lines.push('## Historial De Regeneracion', '');
  lines.push('| Run | Generado | Hallazgos | P0 | P1 | P2 | P3 |');
  lines.push('|---|---|---:|---:|---:|---:|---:|');
  for (const entry of history) {
    lines.push(`| \`${entry.runDir}\` | ${entry.generatedAt} | ${entry.findings} | ${entry.p0} | ${entry.p1} | ${entry.p2} | ${entry.p3} |`);
  }
  lines.push('');

  await writeText(CENSUS_PATH, `${lines.join('\n').trim()}\n`);
  process.stdout.write(`[product-census] rendered ${relativeToRepo(CENSUS_PATH)}\n`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
