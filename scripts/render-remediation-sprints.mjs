import path from 'node:path';
import {
  DOSSIER_DIR,
  EVIDENCE_DIR,
  LATEST_FINDINGS_PATH,
  SEVERITY_ORDER,
  compareFindings,
  readJson,
  relativeToRepo,
  writeJson,
  writeText,
} from './product-census-lib.mjs';

const OUTPUT_MD = path.join(DOSSIER_DIR, 'remediation-10-sprints.md');
const OUTPUT_JSON = path.join(EVIDENCE_DIR, 'remediation-10-sprints.json');
const WEBOS_E2E_TRANCHE_A = new Set([
  'agent-studio-panel.spec.ts',
  'apps-exploration.spec.ts',
  'apps.spec.ts',
  'audit-full.spec.ts',
  'dashboard-full.spec.ts',
]);
const WEBOS_LINT_TRANCHE_A_MATCHERS = [
  'webos/src/api/',
  'webos/src/ipc/',
  'webos/src/middleware/',
  'webos/src/server/',
  'webos/src/tests/security/',
  'filesystem-read',
  'vite-',
];

const SPRINTS = [
  {
    number: 1,
    title: 'Verdad operativa y gates honestos',
    objective: 'Cerrar gaps de CI, verdad operativa, `.claude` y cobertura del propio censo antes del resto del programa.',
    exitCriteria: [
      'Root + `.claude` sin hallazgos abiertos o con delta explícito replanificado desde el SOT.',
      'CI ejecuta gates honestos para `webos lint`, `agent-lab playwright`, secret history scan y SBOM.',
      'El censo no colapsa gates rojos heterogéneos en findings genéricos.',
    ],
  },
  {
    number: 2,
    title: 'Agent Lab a verde total',
    objective: 'Cerrar el dominio `agent-lab` completo: audit, build, Playwright y compatibilidad post-migración `/api/v2`.',
    exitCriteria: [
      '`agent_lab_check`, `agent_lab_test`, `agent_lab_playwright`, `agent_lab_npm_audit` y `agent_lab_build` en verde.',
      'Dominio `agent-lab` sin findings abiertos en el siguiente censo.',
    ],
  },
  {
    number: 3,
    title: 'WebOS gate recovery I',
    objective: 'Recuperar compilación TypeScript y tests unitarios/integrados de `webos` como base del resto del burn-down.',
    exitCriteria: [
      '`webos_tsc`, `webos_tsc_node` y `webos_test_run` en verde.',
      'No quedan findings `typecheck`, `test` ni `build` abiertos de `webos`.',
    ],
  },
  {
    number: 4,
    title: 'WebOS E2E tranche A',
    objective: 'Estabilizar el primer bloque de specs E2E críticos de `webos` con selectors y fixtures deterministas.',
    exitCriteria: [
      'Verdes `agent-studio-panel`, `apps-exploration`, `apps`, `audit-full` y `dashboard-full` con `retries: 0`.',
      'Se eliminan dependencias frágiles de orden/tiempo en esos flujos.',
    ],
  },
  {
    number: 5,
    title: 'WebOS E2E tranche B y cierre del suite',
    objective: 'Cerrar el resto del suite Playwright de `webos` y convertirlo en gate blocking real.',
    exitCriteria: [
      '`webos_playwright` verde completo y sin `timed_out`.',
      'No quedan findings `e2e` abiertos en `webos`.',
    ],
  },
  {
    number: 6,
    title: 'WebOS lint tranche A: plataforma y seguridad',
    objective: 'Reducir lint de backend/core/platform en `webos` para desbloquear la parte más riesgosa del gate.',
    exitCriteria: [
      'Cero findings `lint` abiertos en `api`, `server`, `middleware`, `ipc`, `tests/security`, `filesystem-read` y `vite-*`.',
      'Las reglas de seguridad/async/typing asociadas quedan cubiertas con tests donde toque.',
    ],
  },
  {
    number: 7,
    title: 'WebOS lint tranche B: dominios y UI',
    objective: 'Cerrar el resto del lint funcional/UI de `webos` y dejar `webos_lint` definitivamente en verde.',
    exitCriteria: [
      '`webos_lint` verde completo.',
      'No quedan findings `lint` abiertos en `webos`.',
    ],
  },
  {
    number: 8,
    title: 'A11Y a cero',
    objective: 'Eliminar todos los findings de accesibilidad detectables automáticamente y dejar la navegación fiable.',
    exitCriteria: [
      'No quedan findings `a11y` abiertos.',
      'Labels, foco y roles quedan alineados con el censo y el gate.',
    ],
  },
  {
    number: 9,
    title: 'Svelte warnings, runtime y drift documental',
    objective: 'Eliminar warnings reactivos/Svelte, problemas de runtime y drift documental que erosionan la confianza del producto.',
    exitCriteria: [
      'No quedan findings `svelte`, `runtime` ni `docs-drift` abiertos.',
      'El dossier ejecutivo refleja el snapshot real de la evidencia fresca.',
    ],
  },
  {
    number: 10,
    title: 'Convergencia enterprise y sign-off',
    objective: 'Consumir cualquier residual del SOT y converger a `0` findings abiertos / `0` waivers activos.',
    exitCriteria: [
      '`pnpm run census:product` produce `0` findings abiertos.',
      'Todos los gates principales quedan en `PASS` sin timeouts ni quarantines ocultas.',
    ],
  },
];

function severitySummary(findings) {
  return Object.fromEntries(SEVERITY_ORDER.map((severity) => [
    severity,
    findings.filter((finding) => finding.severity === severity).length,
  ]));
}

function laneFor(finding) {
  if (finding.domain === '.claude' || finding.domain === 'root') {
    return finding.type === 'docs-drift' ? 'Lane C' : 'Lane A';
  }
  if (finding.domain === 'agent-lab') {
    if (finding.type === 'e2e' || finding.type === 'a11y' || finding.type === 'docs-drift') return 'Lane C';
    if (finding.type === 'security' || finding.type === 'ci' || finding.type === 'build') return 'Lane A';
    return 'Lane B';
  }
  if (finding.type === 'runtime') {
    return 'Lane B';
  }
  if (finding.type === 'a11y' || finding.type === 'e2e' || finding.type === 'svelte' || finding.type === 'docs-drift') {
    return 'Lane C';
  }
  if (finding.type === 'security' || finding.type === 'ci' || finding.type === 'build') {
    return 'Lane A';
  }
  return 'Lane B';
}

function isWebosLintTrancheA(finding) {
  return WEBOS_LINT_TRANCHE_A_MATCHERS.some((matcher) => finding.path.includes(matcher));
}

function sprintFor(finding) {
  if (finding.domain === 'root' && finding.type === 'docs-drift') return 9;
  if (finding.domain === '.claude' || finding.domain === 'root') return 1;
  if (finding.domain === 'agent-lab') return 2;
  if (finding.domain === 'webos' && ['typecheck', 'test', 'build'].includes(finding.type)) return 3;
  if (finding.domain === 'webos' && finding.type === 'e2e' && WEBOS_E2E_TRANCHE_A.has(path.basename(finding.path))) return 4;
  if (finding.domain === 'webos' && finding.type === 'e2e') return 5;
  if (finding.domain === 'webos' && finding.type === 'a11y') return 8;
  if (finding.domain === 'webos' && finding.type === 'lint' && isWebosLintTrancheA(finding)) return 6;
  if (finding.domain === 'webos' && finding.type === 'lint') return 7;
  if (finding.domain === 'webos' && ['svelte', 'runtime', 'docs-drift'].includes(finding.type)) return 9;
  return 10;
}

function renderFinding(finding) {
  const evidence = finding.evidence?.summary ?? 'Sin resumen de evidencia.';
  const quickFix = finding.quickFix ?? 'Sin fix rápido propuesto.';
  return [
    `- \`${finding.id}\` | \`${finding.severity}\` | \`${finding.type}\` | \`${finding.path}\` | ${finding.title}`,
    `  Evidencia: ${evidence}`,
    `  Fix rapido: ${quickFix}`,
    `  Cierre: \`${finding.closureTest ?? 'n/a'}\``,
  ].join('\n');
}

function renderSprintSection(sprint, assignments) {
  const findings = assignments.slice().sort(compareFindings);
  const severity = severitySummary(findings);
  const laneMap = new Map([
    ['Lane A', []],
    ['Lane B', []],
    ['Lane C', []],
  ]);

  for (const finding of findings) {
    laneMap.get(laneFor(finding)).push(finding);
  }

  const lines = [
    `## Sprint ${sprint.number} - ${sprint.title}`,
    '',
    `Objetivo: ${sprint.objective}`,
    '',
    `Carga actual del SOT: ${findings.length} findings (${`P0 ${severity.P0} | P1 ${severity.P1} | P2 ${severity.P2} | P3 ${severity.P3}`})`,
    '',
    'Criterios de salida:',
    ...sprint.exitCriteria.map((criterion) => `- ${criterion}`),
    '',
  ];

  for (const [lane, laneFindings] of laneMap.entries()) {
    lines.push(`### ${lane}`);
    lines.push('');
    lines.push(`Findings asignados: ${laneFindings.length}`);
    lines.push('');
    if (laneFindings.length === 0) {
      lines.push('- Sin findings asignados desde el SOT actual.');
      lines.push('');
      continue;
    }
    for (const finding of laneFindings) {
      lines.push(renderFinding(finding));
    }
    lines.push('');
  }

  return lines.join('\n');
}

async function main() {
  const census = await readJson(LATEST_FINDINGS_PATH);
  if (!census?.findings) {
    throw new Error('No latest findings found. Run `pnpm run census:product` first.');
  }

  const openFindings = census.findings.filter((finding) => finding.status !== 'accepted-risk');
  const assignments = SPRINTS.map((sprint) => ({
    ...sprint,
    findings: openFindings.filter((finding) => sprintFor(finding) === sprint.number),
  }));

  const payload = {
    kind: 'remediation-10-sprints',
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    sourceOfTruth: relativeToRepo(path.join(DOSSIER_DIR, 'product-degradation-census.md')),
    sourceRunAt: census.runAt,
    sourceSummary: census.severitySummary,
    totalFindings: openFindings.length,
    sprints: assignments.map((sprint) => ({
      number: sprint.number,
      title: sprint.title,
      objective: sprint.objective,
      exitCriteria: sprint.exitCriteria,
      totalFindings: sprint.findings.length,
      severitySummary: severitySummary(sprint.findings),
      findings: sprint.findings.map((finding) => ({
        id: finding.id,
        severity: finding.severity,
        domain: finding.domain,
        type: finding.type,
        path: finding.path,
        title: finding.title,
        lane: laneFor(finding),
        evidence: finding.evidence,
        quickFix: finding.quickFix,
        properFix: finding.properFix,
        closureTest: finding.closureTest,
      })),
    })),
  };

  const lines = [
    '# Plan Definitivo de Remediacion en 10 Sprints',
    '',
    `Generado automaticamente: ${payload.generatedAt}`,
    '',
    `Source of Truth: [product-degradation-census.md](/home/eco-user/projects/M.A.I.S/docs/audits/enterprise-repo/product-degradation-census.md)`,
    '',
    `Snapshot usado: \`${payload.totalFindings}\` findings abiertos desde la corrida \`${payload.sourceRunAt}\`.`,
    '',
    `Resumen del SOT: P0 ${payload.sourceSummary.P0} | P1 ${payload.sourceSummary.P1} | P2 ${payload.sourceSummary.P2} | P3 ${payload.sourceSummary.P3}`,
    '',
    '## Reglas de gobierno',
    '',
    '- Todo cierre se valida regenerando `pnpm run census:product`; no se marca nada como resuelto por criterio manual.',
    '- Ninguna sprint puede dar entrada a feature work nuevo si no cierra findings del SOT.',
    '- El orden de las sprints se rige por severidad, dependencia y honestidad de gates.',
    '- Los fixes rápidos desbloquean gates; los fixes correctos dejan el sistema listo para no-regresión.',
    '',
    '## Distribucion global por sprint',
    '',
    '| Sprint | Objetivo | Findings | P0 | P1 | P2 | P3 |',
    '|---|---|---:|---:|---:|---:|---:|',
  ];

  for (const sprint of assignments) {
    const summary = severitySummary(sprint.findings);
    lines.push(`| ${sprint.number} | ${sprint.title} | ${sprint.findings.length} | ${summary.P0} | ${summary.P1} | ${summary.P2} | ${summary.P3} |`);
  }

  lines.push('');

  for (const sprint of assignments) {
    lines.push(renderSprintSection(sprint, sprint.findings));
    lines.push('');
  }

  await writeJson(OUTPUT_JSON, payload);
  await writeText(OUTPUT_MD, `${lines.join('\n').trim()}\n`);
  process.stdout.write(`[remediation-plan] rendered ${relativeToRepo(OUTPUT_MD)}\n`);
  process.stdout.write(`[remediation-plan] evidence ${relativeToRepo(OUTPUT_JSON)}\n`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
