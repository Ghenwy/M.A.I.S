import path from 'node:path';
import { promises as fs, readFileSync } from 'node:fs';
import {
  COMMAND_SPECS,
  DOMAIN_ORDER,
  LATEST_FINDINGS_PATH,
  LATEST_RUN_PATH,
  LATEST_SUMMARY_PATH,
  REGISTRY_PATH,
  REPO_ROOT,
  RUNS_DIR,
  SEVERITY_ORDER,
  WAIVERS_PATH,
  compareFindings,
  ensureDir,
  extractJsonSnippet,
  readJson,
  readText,
  relativeToRepo,
  stableFingerprint,
  writeJson,
} from './product-census-lib.mjs';

function severityRank(severity) {
  return SEVERITY_ORDER.indexOf(severity);
}

function moreSevere(left, right) {
  return severityRank(left) <= severityRank(right) ? left : right;
}

function uniqueSorted(values) {
  return [...new Set(values.filter(Boolean))].sort((left, right) => left.localeCompare(right));
}

function lineRef(line, column) {
  if (!line) return null;
  return column ? `${line}:${column}` : String(line);
}

function summarizeLineRefs(values) {
  const refs = uniqueSorted(values);
  if (refs.length === 0) return '';
  if (refs.length <= 6) return refs.join(', ');
  return `${refs.slice(0, 6).join(', ')} (+${refs.length - 6} más)`;
}

function short(text, max = 180) {
  if (!text) return '';
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= max) return normalized;
  return `${normalized.slice(0, max - 1)}…`;
}

function safeParseJson(raw) {
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    try {
      const snippet = extractJsonSnippet(raw);
      return snippet ? JSON.parse(snippet) : null;
    } catch {
      return null;
    }
  }
}

function safeReadJsonFile(filePath) {
  try {
    return safeParseJson(readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function commandForDomain(domain, baseCommand) {
  if (domain === 'root' || domain === '.claude') return baseCommand;
  return `cd ${domain} && ${baseCommand}`;
}

function normalizeFindingPath(rawPath, domain) {
  if (!rawPath) return rawPath;
  const trimmed = rawPath.trim().replaceAll('\\', '/');

  if (trimmed.startsWith(REPO_ROOT.replaceAll('\\', '/'))) {
    return relativeToRepo(trimmed);
  }

  if (trimmed.startsWith('/')) {
    return relativeToRepo(trimmed);
  }

  if (trimmed.startsWith('./')) {
    return normalizeFindingPath(trimmed.slice(2), domain);
  }

  if (domain === 'root' || domain === '.claude') {
    return trimmed;
  }

  if (trimmed.startsWith(`${domain}/`)) {
    return trimmed;
  }

  return `${domain}/${trimmed}`.replace(/\/+/g, '/');
}

function classifySvelteIssue(level, code, message) {
  if (code?.startsWith('a11y_')) {
    return {
      type: 'a11y',
      severity: 'P1',
      impact: 'degrada accesibilidad WCAG, navegación por teclado o semántica ARIA en UI productiva',
      quickFix: 'Alinear el markup con el rol/atributo correcto y asegurar foco/label explícitos.',
      properFix: 'Corregir semántica, añadir test de a11y/teclado y volver a validar con `svelte-check`.',
    };
  }

  if (code === 'state_referenced_locally') {
    return {
      type: 'svelte',
      severity: level === 'Error' ? 'P1' : 'P2',
      impact: 'mantiene warnings de reactividad y puede ocultar capturas de estado no actualizadas.',
      quickFix: 'Mover la referencia a una closure reactiva, `onMount` o una derivación estable.',
      properFix: 'Reestructurar la creación del estado para que el ownership y el lifecycle queden explícitos.',
    };
  }

  if (code === 'css_unused_selector') {
    return {
      type: 'svelte',
      severity: 'P2',
      impact: 'añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.',
      quickFix: 'Eliminar el selector muerto o reconectar la clase al markup real.',
      properFix: 'Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.',
    };
  }

  return {
    type: 'svelte',
    severity: level === 'Error' ? 'P1' : 'P2',
    impact: 'degrada la confianza del gate de `svelte-check` y puede esconder regresiones funcionales.',
    quickFix: 'Corregir el warning/error señalado por el compilador en el componente afectado.',
    properFix: 'Alinear el componente con las reglas reactivas y de compilación de Svelte 5.',
  };
}

function lintFix(ruleId, message) {
  if (ruleId === '@typescript-eslint/no-explicit-any') {
    return {
      quickFix: 'Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.',
      properFix: 'Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.',
    };
  }
  if (ruleId === '@typescript-eslint/no-floating-promises') {
    return {
      quickFix: 'Añadir `await` o `void` con justificación explícita.',
      properFix: 'Revisar el flujo async para que errores y cancelaciones tengan ownership claro.',
    };
  }
  if (ruleId?.includes('a11y')) {
    return {
      quickFix: 'Corregir la semántica de accesibilidad indicada por la regla.',
      properFix: 'Añadir validación de a11y automática y cobertura de teclado/screen reader en ese flujo.',
    };
  }
  if (ruleId === 'no-console') {
    return {
      quickFix: 'Sustituir `console.*` por logger estructurado o eliminarlo.',
      properFix: 'Centralizar telemetría/logging por dominio y prohibir `console` en runtime productivo.',
    };
  }
  return {
    quickFix: `Resolver la violación de ESLint ${ruleId ?? 'sin ruleId'} en las líneas reportadas.`,
    properFix: 'Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.',
  };
}

function typeScriptFix(code, message) {
  if (/not assignable/i.test(message)) {
    return {
      quickFix: 'Alinear el tipo esperado con el valor real o normalizar el contrato antes de asignarlo.',
      properFix: 'Corregir el boundary tipado para que el dato se valide/normalize en el adapter y no aguas abajo.',
    };
  }
  if (/possibly 'undefined'|possibly 'null'|Object is possibly/i.test(message)) {
    return {
      quickFix: 'Añadir guard clause o narrowing explícito antes de acceder al valor.',
      properFix: 'Modelar nullability de forma explícita en interfaces y puertos para no depender de guards repetidos.',
    };
  }
  if (/Property .* does not exist/i.test(message)) {
    return {
      quickFix: 'Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.',
      properFix: 'Sincronizar el contrato entre productor y consumidor del dato.',
    };
  }
  if (code === 'TS2307') {
    return {
      quickFix: 'Corregir la ruta/import o instalar la dependencia faltante.',
      properFix: 'Revisar la topología de módulos y aliases para evitar drift entre runtime y typecheck.',
    };
  }
  return {
    quickFix: 'Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.',
    properFix: 'Ajustar contratos, adapters o tipos compartidos para que el compilador quede como fuente de verdad.',
  };
}

function auditSeverity(severity) {
  if (severity === 'critical' || severity === 'high') return 'P0';
  if (severity === 'moderate') return 'P1';
  return 'P2';
}

function statusForCommand(result) {
  if (!result) return 'missing';
  return result.status ?? (result.result?.code === 0 ? 'passed' : 'failed');
}

function formatScopeId(domain, value) {
  const scope = domain === '.claude'
    ? 'claude'
    : domain === 'root'
      ? 'root'
      : domain;
  return `PD-${scope}-${String(value).padStart(3, '0')}`;
}

async function walkFiles(rootDir, predicate) {
  const results = [];
  const entries = await fs.readdir(rootDir, { withFileTypes: true }).catch(() => []);

  for (const entry of entries) {
    const fullPath = path.join(rootDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...await walkFiles(fullPath, predicate));
      continue;
    }
    if (predicate(fullPath)) {
      results.push(fullPath);
    }
  }

  return results;
}

async function loadLatestManifest() {
  const pointer = await readJson(LATEST_RUN_PATH);
  if (!pointer?.manifestPath) {
    throw new Error('No latest product census run found. Run `node scripts/run-product-census.mjs` first.');
  }

  const manifestPath = path.join(REPO_ROOT, pointer.manifestPath);
  const manifest = await readJson(manifestPath);
  if (!manifest) {
    throw new Error(`Unable to read manifest at ${pointer.manifestPath}`);
  }

  return { pointer, manifest, manifestPath };
}

function buildCollector() {
  const findings = new Map();

  function addFinding(input) {
    const paths = uniqueSorted(input.paths ?? [input.path]);
    const fingerprint = input.fingerprint ?? stableFingerprint([
      input.domain,
      input.type,
      paths.join(';'),
      input.title,
      input.classification,
    ]);

    const lineRefs = uniqueSorted(input.lineRefs ?? []);
    const evidenceTraces = uniqueSorted(input.evidenceTraces ?? []);
    const sourceArtifacts = uniqueSorted(input.sourceArtifacts ?? []);
    const tags = uniqueSorted(input.tags ?? []);
    const occurrences = input.occurrences ?? 1;

    const record = {
      fingerprint,
      id: null,
      severity: input.severity,
      status: input.status ?? 'open',
      classification: input.classification,
      domain: input.domain,
      type: input.type,
      title: input.title,
      path: paths[0],
      paths,
      lineRefs,
      occurrences,
      evidence: input.evidence,
      evidenceTraces,
      sourceArtifacts,
      impact: input.impact,
      quickFix: input.quickFix,
      properFix: input.properFix,
      closureTest: input.closureTest,
      tags,
    };

    const existing = findings.get(fingerprint);
    if (!existing) {
      findings.set(fingerprint, record);
      return;
    }

    existing.severity = moreSevere(existing.severity, record.severity);
    existing.paths = uniqueSorted([...existing.paths, ...record.paths]);
    existing.path = existing.paths[0];
    existing.lineRefs = uniqueSorted([...existing.lineRefs, ...record.lineRefs]);
    existing.occurrences += record.occurrences;
    existing.evidenceTraces = uniqueSorted([...existing.evidenceTraces, ...record.evidenceTraces]);
    existing.sourceArtifacts = uniqueSorted([...existing.sourceArtifacts, ...record.sourceArtifacts]);
    existing.tags = uniqueSorted([...existing.tags, ...record.tags]);
  }

  return {
    addFinding,
    toArray() {
      return [...findings.values()];
    },
  };
}

function parseSvelteCheck(result, collector) {
  const combined = `${result.result.stdout}\n${result.result.stderr}`;
  const lines = combined.split('\n');
  const grouped = new Map();
  let currentLoc = null;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const headerMatch = line.match(/^(\/.+?):(\d+):(\d+)$/);
    if (headerMatch) {
      currentLoc = {
        path: normalizeFindingPath(headerMatch[1], result.domain),
        line: Number.parseInt(headerMatch[2], 10),
        column: Number.parseInt(headerMatch[3], 10),
      };
      continue;
    }

    const issueMatch = line.match(/^(Warn|Error):\s+(.+)$/);
    if (!issueMatch || !currentLoc) continue;

    const level = issueMatch[1];
    const message = issueMatch[2].trim();
    const nextLine = lines[index + 1]?.trim() ?? '';
    const codeMatch = nextLine.match(/https:\/\/svelte\.dev\/e\/([a-z0-9_]+)/i);
    const code = codeMatch?.[1] ?? null;
    const groupKey = `${currentLoc.path}|${level}|${code ?? 'unknown'}|${message}`;

    if (!grouped.has(groupKey)) {
      grouped.set(groupKey, {
        path: currentLoc.path,
        level,
        code,
        message,
        lineRefs: [],
      });
    }

    grouped.get(groupKey).lineRefs.push(lineRef(currentLoc.line, currentLoc.column));
  }

  for (const issue of grouped.values()) {
    const classification = classifySvelteIssue(issue.level, issue.code, issue.message);
    const label = issue.code ? `${issue.code}: ${issue.message}` : issue.message;

    collector.addFinding({
      domain: result.domain,
      type: classification.type,
      severity: classification.severity,
      classification: 'validated-live',
      path: issue.path,
      title: label,
      lineRefs: issue.lineRefs,
      evidence: {
        command: commandForDomain(result.domain, 'pnpm run check'),
        summary: `${issue.level} en ${summarizeLineRefs(issue.lineRefs)} -> ${short(issue.message)}`,
      },
      evidenceTraces: [relativeToRepo(path.join(REPO_ROOT, result.stdoutPath))],
      sourceArtifacts: [relativeToRepo(path.join(REPO_ROOT, result.resultPath))],
      impact: classification.impact,
      quickFix: classification.quickFix,
      properFix: classification.properFix,
      closureTest: commandForDomain(result.domain, 'pnpm run check'),
      tags: [issue.code].filter(Boolean),
    });
  }
}

function parseEslint(result, collector) {
  const snippet = extractJsonSnippet(`${result.result.stdout}\n${result.result.stderr}`);
  if (!snippet) return;

  let payload;
  try {
    payload = JSON.parse(snippet);
  } catch {
    return;
  }

  for (const fileEntry of payload) {
    const filePath = normalizeFindingPath(fileEntry.filePath, 'webos');
    const grouped = new Map();

    for (const message of fileEntry.messages ?? []) {
      const key = `${message.ruleId ?? 'no-rule'}|${message.severity}|${message.message}`;
      if (!grouped.has(key)) {
        grouped.set(key, {
          ruleId: message.ruleId ?? 'no-rule',
          severity: message.severity,
          message: message.message,
          lineRefs: [],
        });
      }
      grouped.get(key).lineRefs.push(lineRef(message.line, message.column));
    }

    for (const issue of grouped.values()) {
      const ruleFix = lintFix(issue.ruleId, issue.message);
      const isA11y = issue.ruleId.includes('a11y');
      collector.addFinding({
        domain: 'webos',
        type: isA11y ? 'a11y' : 'lint',
        severity: issue.severity === 2 ? (isA11y ? 'P1' : 'P1') : 'P2',
        classification: 'validated-live',
        path: filePath,
        title: `${issue.ruleId}: ${issue.message}`,
        lineRefs: issue.lineRefs,
        evidence: {
          command: 'cd webos && pnpm run lint -- --format json',
          summary: `${issue.ruleId} en ${summarizeLineRefs(issue.lineRefs)} (${issue.lineRefs.length} ocurrencia(s))`,
        },
        evidenceTraces: [relativeToRepo(path.join(REPO_ROOT, result.stdoutPath))],
        sourceArtifacts: [relativeToRepo(path.join(REPO_ROOT, result.resultPath))],
        impact: isA11y
          ? 'degrada accesibilidad detectable automáticamente y reduce confianza en la calidad de interacción.'
          : 'mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.',
        quickFix: ruleFix.quickFix,
        properFix: ruleFix.properFix,
        closureTest: 'cd webos && pnpm run lint -- --format json',
        tags: [issue.ruleId],
      });
    }
  }
}

function parseTypeScript(result, collector) {
  const combined = `${result.result.stdout}\n${result.result.stderr}`;
  const regex = /^(.+?)\((\d+),(\d+)\): error (TS\d+): (.+)$/gm;
  const filelessRegex = /^error (TS\d+): (.+)$/gm;
  const grouped = new Map();

  for (const match of combined.matchAll(regex)) {
    const filePath = normalizeFindingPath(match[1], result.domain);
    const line = Number.parseInt(match[2], 10);
    const column = Number.parseInt(match[3], 10);
    const code = match[4];
    const message = match[5].trim();
    const key = `${filePath}|${code}|${message}`;

    if (!grouped.has(key)) {
      grouped.set(key, {
        filePath,
        code,
        message,
        lineRefs: [],
      });
    }

    grouped.get(key).lineRefs.push(lineRef(line, column));
  }

  for (const match of combined.matchAll(filelessRegex)) {
    const code = match[1];
    const message = match[2].trim();

    const sourceFileMatch = message.match(/source file '([^']+)'/);
    const outputFileMatch = message.match(/Output file '([^']+)'/);
    const inferredPath = normalizeFindingPath(
      sourceFileMatch?.[1] ?? outputFileMatch?.[1] ?? `${result.domain}/tsconfig.json`,
      result.domain,
    );
    const key = `${inferredPath}|${code}|${message}`;

    if (!grouped.has(key)) {
      grouped.set(key, {
        filePath: inferredPath,
        code,
        message,
        lineRefs: [],
      });
    }
  }

  for (const issue of grouped.values()) {
    const suggestion = typeScriptFix(issue.code, issue.message);
    collector.addFinding({
      domain: result.domain,
      type: 'typecheck',
      severity: 'P1',
      classification: 'validated-live',
      path: issue.filePath,
      title: `${issue.code}: ${issue.message}`,
      lineRefs: issue.lineRefs,
      evidence: {
        command: result.id === 'webos_tsc_node'
          ? 'cd webos && pnpm exec tsc -p tsconfig.node.json --noEmit --pretty false'
          : `cd ${result.domain} && pnpm exec tsc --noEmit --pretty false`,
        summary: `${issue.code} en ${summarizeLineRefs(issue.lineRefs)} -> ${short(issue.message)}`,
      },
      evidenceTraces: [relativeToRepo(path.join(REPO_ROOT, result.stdoutPath))],
      sourceArtifacts: [relativeToRepo(path.join(REPO_ROOT, result.resultPath))],
      impact: 'rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.',
      quickFix: suggestion.quickFix,
      properFix: suggestion.properFix,
      closureTest: result.id === 'webos_tsc_node'
        ? 'cd webos && pnpm exec tsc -p tsconfig.node.json --noEmit --pretty false'
        : `cd ${result.domain} && pnpm exec tsc --noEmit --pretty false`,
      tags: [issue.code],
    });
  }
}

function parseNpmAudit(result, collector) {
  const snippet = extractJsonSnippet(`${result.result.stdout}\n${result.result.stderr}`);
  if (!snippet) return;

  let audit;
  try {
    audit = JSON.parse(snippet);
  } catch {
    return;
  }

  const vulnerabilities = audit.vulnerabilities ?? {};
  const packagePath = result.domain === 'root' ? 'package-lock.json' : `${result.domain}/package-lock.json`;

  for (const [dependency, vulnerability] of Object.entries(vulnerabilities)) {
    const via = (vulnerability.via ?? [])
      .map((item) => (typeof item === 'string' ? item : item.title ?? item.name ?? dependency))
      .slice(0, 3);

    collector.addFinding({
      domain: result.domain,
      type: 'security',
      severity: auditSeverity(vulnerability.severity ?? 'moderate'),
      classification: 'validated-live',
      path: packagePath,
      title: `${dependency}: ${vulnerability.severity} vulnerability`,
      evidence: {
        command: commandForDomain(result.domain, 'pnpm audit --audit-level=high --json'),
        summary: `${dependency} -> ${vulnerability.severity}; fixAvailable=${String(Boolean(vulnerability.fixAvailable))}; via=${via.join(', ') || 'n/a'}`,
      },
      evidenceTraces: [relativeToRepo(path.join(REPO_ROOT, result.stdoutPath))],
      sourceArtifacts: [relativeToRepo(path.join(REPO_ROOT, result.resultPath))],
      impact: 'mantiene exposición supply-chain y bloquea sign-off enterprise mientras el gate de seguridad siga rojo.',
      quickFix: `Actualizar ${dependency} o la cadena transitiva hasta una versión parchada y regenerar lockfile.`,
      properFix: 'Cerrar la CVE con actualización compatible, validar regresión y mantener el audit en verde en CI.',
      closureTest: commandForDomain(result.domain, 'pnpm audit --audit-level=high --json'),
      tags: [dependency, vulnerability.severity],
    });
  }
}

function parseClaudeFrameworkHealth(result, collector) {
  if (result.id !== 'claude_framework_health' || statusForCommand(result) === 'passed') {
    return false;
  }

  const reportPath = path.join(
    REPO_ROOT,
    '.claude',
    'Framework',
    'reports',
    'hardening',
    'latest',
    'framework_health_report.json',
  );
  const report = safeParseJson(`${result.result.stdout}\n${result.result.stderr}`)
    ?? safeReadJsonFile(reportPath);
  if (!report?.findings) return false;

  const blockingFindings = (report.findings ?? []).filter((finding) => (
    finding.priority === 'P0' || finding.priority === 'P1'
  ));

  if (blockingFindings.length === 0) {
    return false;
  }

  const evidenceTraces = [
    relativeToRepo(path.join(REPO_ROOT, result.stdoutPath)),
    relativeToRepo(path.join(REPO_ROOT, result.stderrPath)),
  ];
  const sourceArtifacts = [
    relativeToRepo(path.join(REPO_ROOT, result.resultPath)),
    relativeToRepo(reportPath),
  ];

  for (const finding of blockingFindings) {
    if (finding.source === 'tests') {
      collector.addFinding({
        domain: '.claude',
        type: 'test',
        severity: 'P0',
        classification: 'validated-live',
        path: '.claude/core/test/runner.js',
        title: 'El test runner del framework bloquea framework-health',
        evidence: {
          command: 'node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict',
          summary: finding.message,
        },
        evidenceTraces,
        sourceArtifacts,
        impact: 'mantiene el gate de salud del framework en rojo y deja sin confianza la base de validación operativa de `.claude`.',
        quickFix: 'Aislar el primer grupo o suite fallida del runner y corregir la causa raíz del test roto.',
        properFix: 'Descomponer el runner por causa raíz, cubrir la regresión con tests estables y mantener framework-health verde.',
        closureTest: 'node .claude/core/test/runner.js --group=framework-health',
        tags: [finding.code],
      });
      continue;
    }

    if (finding.source === 'cleancode') {
      collector.addFinding({
        domain: '.claude',
        type: 'ci',
        severity: 'P1',
        classification: 'validated-live',
        path: '.claude/core/scripts/rules/cleancode-gate.js',
        title: 'CleanCode gate bloquea framework-health',
        evidence: {
          command: 'node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict',
          summary: finding.message,
        },
        evidenceTraces,
        sourceArtifacts,
        impact: 'mantiene deuda estructural severa dentro del framework y convierte el gate de salud en un bloqueo sostenido.',
        quickFix: 'Atacar primero las funciones y módulos con más violaciones para bajar el conteo del gate.',
        properFix: 'Reducir complejidad/tamaño por dominio y dejar `cleancode-gate` como barrera estable de no-regresión.',
        closureTest: 'node .claude/core/scripts/rules/cleancode-gate.js --all --output json',
        tags: [finding.code],
      });
      continue;
    }

    if (String(finding.source).includes('agent-eval')) {
      collector.addFinding({
        domain: '.claude',
        type: 'ci',
        severity: 'P1',
        classification: 'validated-live',
        path: '.claude/core/scripts/hardening/agent-eval-autopilot.js',
        title: 'Agent eval bloquea framework-health',
        evidence: {
          command: 'node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict',
          summary: finding.message,
        },
        evidenceTraces,
        sourceArtifacts,
        impact: 'mantiene issues críticos de calidad de agentes sin cerrar y deja el gate del framework en estado no certificable.',
        quickFix: 'Revisar el reporte de agent-eval, identificar los 4 issues críticos y corregir los agentes afectados.',
        properFix: 'Convertir agent-eval en una mejora continua trazable por agente con umbral sostenido en verde.',
        closureTest: 'node .claude/core/scripts/hardening/agent-eval-autopilot.js --output json',
        tags: [finding.code],
      });
      continue;
    }

    collector.addFinding({
      domain: '.claude',
      type: 'ci',
      severity: finding.priority === 'P0' ? 'P0' : 'P1',
      classification: 'validated-live',
      path: '.claude/core/scripts/hardening/framework-health.js',
      title: `Framework health bloquea por ${finding.source ?? 'causa no clasificada'}`,
      evidence: {
        command: 'node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict',
        summary: finding.message,
      },
      evidenceTraces,
      sourceArtifacts,
      impact: 'mantiene framework-health en rojo y evita que `.claude` pueda considerarse superficie operativa certificable.',
      quickFix: 'Aislar el gate específico que dispara el hallazgo y cerrar primero la causa raíz de mayor severidad.',
      properFix: 'Desagregar el hallazgo en su gate real, añadir trazabilidad estable y mantener el framework-health libre de bloqueos P0/P1.',
      closureTest: 'node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict',
      tags: [finding.code, String(finding.source)].filter(Boolean),
    });
  }

  return true;
}

function parseGenericFailingGate(result, collector) {
  if (statusForCommand(result) === 'passed') return;

  if (parseClaudeFrameworkHealth(result, collector)) {
    return;
  }

  const gatePathMap = {
    claude_test_runner: '.claude/core/test/runner.js',
    claude_framework_health: '.claude/core/scripts/hardening/framework-health.js',
    claude_policy_engine: '.claude/core/scripts/hardening/policy-engine.js',
    claude_policy_portfolio_sync: '.claude/core/scripts/hardening/policy-portfolio-sync.js',
    claude_policy_claims_sync: '.claude/core/scripts/hardening/policy-claims-sync.js',
    webos_build: 'webos',
    agent_lab_build: 'agent-lab',
  };

  const pathHint = gatePathMap[result.id];
  if (!pathHint) return;

  const severity = result.domain === '.claude'
    ? (result.id === 'claude_test_runner' ? 'P1' : 'P0')
    : 'P1';

  collector.addFinding({
    domain: result.domain,
    type: result.kind === 'build' ? 'build' : 'ci',
    severity,
    classification: 'validated-live',
    path: pathHint,
    title: `${result.label} no está verde`,
    evidence: {
      command: result.command.includes('node ') ? result.command : commandForDomain(result.domain, result.command),
      summary: `${result.status} (exit=${result.result.code}, signal=${result.result.signal ?? 'none'})`,
    },
    evidenceTraces: [
      relativeToRepo(path.join(REPO_ROOT, result.stdoutPath)),
      relativeToRepo(path.join(REPO_ROOT, result.stderrPath)),
    ],
    sourceArtifacts: [relativeToRepo(path.join(REPO_ROOT, result.resultPath))],
    impact: 'deja un gate operativo en rojo y reduce la confianza de release o de salud del framework.',
    quickFix: 'Inspeccionar el log, corregir la causa raíz y volver a ejecutar el gate completo.',
    properFix: 'Mantener el gate como fuente de verdad y cubrir la causa raíz con test/contrato para que no reaparezca.',
    closureTest: result.command.includes('node ') ? result.command : commandForDomain(result.domain, result.command),
  });
}

function parsePlaywright(result, collector) {
  if (statusForCommand(result) === 'passed') return;

  const combined = `${result.result.stdout}\n${result.result.stderr}`;
  const specs = uniqueSorted(
    [...combined.matchAll(/([A-Za-z0-9_./-]+\.spec\.[jt]s)/g)]
      .map((match) => normalizeFindingPath(match[1], result.domain)),
  );

  if (specs.length === 0) {
    collector.addFinding({
      domain: result.domain,
      type: 'e2e',
      severity: 'P0',
      classification: 'validated-live',
      path: `${result.domain}/e2e`,
      title: `${result.label} falla sin spec claramente identificable`,
      evidence: {
        command: commandForDomain(result.domain, 'pnpm exec playwright test --reporter=line'),
        summary: `status=${result.status}; revisar stdout/stderr capturados`,
      },
      evidenceTraces: [
        relativeToRepo(path.join(REPO_ROOT, result.stdoutPath)),
        relativeToRepo(path.join(REPO_ROOT, result.stderrPath)),
      ],
      sourceArtifacts: [relativeToRepo(path.join(REPO_ROOT, result.resultPath))],
      impact: 'bloquea release readiness de extremo a extremo y deja flujos críticos sin validación automatizada fiable.',
      quickFix: 'Revisar el primer fallo real, estabilizar selector/orden/expectativa y rerun con retries 0.',
      properFix: 'Rehacer los asserts para que midan comportamiento observable estable y no detalles frágiles del DOM.',
      closureTest: commandForDomain(result.domain, 'pnpm exec playwright test --reporter=line'),
    });
    return;
  }

  for (const spec of specs) {
    collector.addFinding({
      domain: result.domain,
      type: 'e2e',
      severity: 'P0',
      classification: 'validated-live',
      path: spec,
      title: `E2E roto en ${path.basename(spec)}`,
      evidence: {
        command: commandForDomain(result.domain, 'pnpm exec playwright test --reporter=line'),
        summary: `${spec} aparece en la salida de fallo de Playwright`,
      },
      evidenceTraces: [
        relativeToRepo(path.join(REPO_ROOT, result.stdoutPath)),
        relativeToRepo(path.join(REPO_ROOT, result.stderrPath)),
      ],
      sourceArtifacts: [relativeToRepo(path.join(REPO_ROOT, result.resultPath))],
      impact: 'rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.',
      quickFix: 'Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.',
      properFix: 'Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.',
      closureTest: commandForDomain(result.domain, 'pnpm exec playwright test --reporter=line'),
    });
  }
}

function parseVitestFailures(result, collector) {
  if (statusForCommand(result) === 'passed') return;

  const combined = `${result.result.stdout}\n${result.result.stderr}`;
  const testFiles = uniqueSorted(
    [...combined.matchAll(/((?:src|test)\/[A-Za-z0-9_./-]+\.(?:test|spec)\.[jt]s)/g)]
      .map((match) => normalizeFindingPath(match[1], result.domain)),
  );

  if (testFiles.length === 0) {
    collector.addFinding({
      domain: result.domain,
      type: 'test',
      severity: 'P1',
      classification: 'validated-live',
      path: `${result.domain}/tests`,
      title: `${result.label} falla`,
      evidence: {
        command: result.domain === 'webos'
          ? 'cd webos && pnpm run test:run -- --reporter=dot'
          : 'cd agent-lab && pnpm test -- --reporter=dot',
        summary: `status=${result.status}; revisar artefactos de salida`,
      },
      evidenceTraces: [
        relativeToRepo(path.join(REPO_ROOT, result.stdoutPath)),
        relativeToRepo(path.join(REPO_ROOT, result.stderrPath)),
      ],
      sourceArtifacts: [relativeToRepo(path.join(REPO_ROOT, result.resultPath))],
      impact: 'deja fallos unitarios/integrados abiertos y reduce la confianza de refactor o hardening.',
      quickFix: 'Aislar el primer test roto y corregir el contrato o fixture que falla.',
      properFix: 'Cubrir la causa raíz con characterization test y eliminar el flake o drift de contrato.',
      closureTest: result.domain === 'webos'
        ? 'cd webos && pnpm run test:run -- --reporter=dot'
        : 'cd agent-lab && pnpm test -- --reporter=dot',
    });
    return;
  }

  for (const filePath of testFiles) {
    collector.addFinding({
      domain: result.domain,
      type: 'test',
      severity: 'P1',
      classification: 'validated-live',
      path: filePath,
      title: `Test roto en ${path.basename(filePath)}`,
      evidence: {
        command: result.domain === 'webos'
          ? 'cd webos && pnpm run test:run -- --reporter=dot'
          : 'cd agent-lab && pnpm test -- --reporter=dot',
        summary: `${filePath} aparece en la salida de fallo de Vitest`,
      },
      evidenceTraces: [
        relativeToRepo(path.join(REPO_ROOT, result.stdoutPath)),
        relativeToRepo(path.join(REPO_ROOT, result.stderrPath)),
      ],
      sourceArtifacts: [relativeToRepo(path.join(REPO_ROOT, result.resultPath))],
      impact: 'mantiene regresiones abiertas en la suite automatizada del dominio.',
      quickFix: 'Corregir el primer assertion roto y volver a ejecutar el archivo afectado.',
      properFix: 'Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.',
      closureTest: result.domain === 'webos'
        ? 'cd webos && pnpm run test:run -- --reporter=dot'
        : 'cd agent-lab && pnpm test -- --reporter=dot',
    });
  }
}

function parseCheckSummary(result) {
  const combined = `${result.result.stdout}\n${result.result.stderr}`;
  const match = combined.match(/svelte-check found (\d+) errors? and (\d+) warnings?/i);
  return match
    ? {
        errors: Number.parseInt(match[1], 10),
        warnings: Number.parseInt(match[2], 10),
      }
    : null;
}

async function scanWorkflowGaps(collector) {
  const testWorkflowPath = path.join(REPO_ROOT, '.github', 'workflows', 'test.yml');
  const strategyWorkflowPath = path.join(REPO_ROOT, '.github', 'workflows', 'test-strategy.yml');
  const testWorkflow = await readText(testWorkflowPath);
  const strategyWorkflow = await readText(strategyWorkflowPath);
  const combined = `${testWorkflow}\n${strategyWorkflow}`;
  const workflowPaths = [
    '.github/workflows/test.yml',
    '.github/workflows/test-strategy.yml',
  ];

  if (!/pnpm run lint\b/.test(combined)) {
    collector.addFinding({
      domain: 'root',
      type: 'ci',
      severity: 'P1',
      classification: 'validated-static',
      paths: workflowPaths,
      title: 'WebOS lint no está enforced en CI',
      evidence: {
        command: 'static workflow scan',
        summary: 'No existe ningún paso que ejecute `cd webos && pnpm run lint` en los workflows principales.',
      },
      sourceArtifacts: workflowPaths,
      impact: 'permite que la deuda real de lint siga creciendo sin gate automático y reduce honestidad de calidad.',
      quickFix: 'Añadir un job o step explícito para `webos pnpm run lint` y hacerlo bloquear el gate principal.',
      properFix: 'Integrar lint como gate canónico en CI y alinear documentación, backlog y umbral de tolerancia a cero.',
      closureTest: 'GitHub Actions ejecuta y aprueba `cd webos && pnpm run lint`',
    });
  }

  if (!/agent-lab[\s\S]{0,300}playwright test/i.test(combined)) {
    collector.addFinding({
      domain: 'root',
      type: 'ci',
      severity: 'P0',
      classification: 'validated-static',
      paths: workflowPaths,
      title: 'Agent Lab E2E no está cubierto por CI principal',
      evidence: {
        command: 'static workflow scan',
        summary: 'Los workflows revisados no ejecutan `agent-lab` Playwright aunque el producto tiene suite E2E propia.',
      },
      sourceArtifacts: workflowPaths,
      impact: 'deja un release blocker fuera de la verdad de CI y permite regresiones de extremo a extremo sin señal automática.',
      quickFix: 'Añadir job dedicado de `cd agent-lab && pnpm exec playwright test` al gate principal.',
      properFix: 'Mantener `agent-lab` E2E como gate blocking con reportes, retries 0 y quarantine separada si hiciera falta.',
      closureTest: 'GitHub Actions ejecuta y aprueba `cd agent-lab && pnpm exec playwright test`',
    });
  }

  if (!/gitleaks|trufflehog/i.test(combined)) {
    collector.addFinding({
      domain: 'root',
      type: 'security',
      severity: 'P1',
      classification: 'validated-static',
      paths: workflowPaths,
      title: 'CI no ejecuta secret scan histórico',
      evidence: {
        command: 'static workflow scan',
        summary: 'No hay integración de `gitleaks --source git` ni `trufflehog` en los workflows revisados.',
      },
      sourceArtifacts: workflowPaths,
      impact: 'mantiene una zona ciega de supply-chain y exposición histórica de secretos fuera del pipeline.',
      quickFix: 'Añadir un job de secret history scan al workflow de seguridad.',
      properFix: 'Hacer obligatorio el escaneo histórico con rotación y playbook de respuesta ante leaks detectados.',
      closureTest: 'GitHub Actions ejecuta secret scan histórico y queda verde',
    });
  }

  if (!/sbom|syft|cdxgen/i.test(combined)) {
    collector.addFinding({
      domain: 'root',
      type: 'ci',
      severity: 'P1',
      classification: 'validated-static',
      paths: workflowPaths,
      title: 'CI no genera SBOM',
      evidence: {
        command: 'static workflow scan',
        summary: 'No hay paso de generación/publicación de SBOM en los workflows principales.',
      },
      sourceArtifacts: workflowPaths,
      impact: 'reduce trazabilidad de dependencias y dificulta responder rápido a CVEs o compliance.',
      quickFix: 'Añadir generación de SBOM con `syft` o `cdxgen` y subir el artefacto.',
      properFix: 'Integrar SBOM como parte del release gate y de la respuesta a incidentes de supply-chain.',
      closureTest: 'GitHub Actions genera SBOM y publica el artefacto',
    });
  }
}

async function scanDocsDrift(collector, commandResults) {
  const playbookPath = '.claude/core/playBooks/quality-pipeline-complete.md';
  const playbook = await readText(path.join(REPO_ROOT, playbookPath));
  const combinedWorkflow = [
    await readText(path.join(REPO_ROOT, '.github/workflows/test.yml')),
    await readText(path.join(REPO_ROOT, '.github/workflows/test-strategy.yml')),
  ].join('\n');

  if (
    playbook.includes('LINT+BUILD+SMOKE+UNIT+UNIT critical modules+E2E+VISUAL+CONTRACT+A11Y+LOG+SMOKE-POST+SBOM')
    && (!/pnpm run lint\b/.test(combinedWorkflow) || !/sbom|syft|cdxgen/i.test(combinedWorkflow))
  ) {
    collector.addFinding({
      domain: '.claude',
      type: 'docs-drift',
      severity: 'P1',
      classification: 'validated-static',
      paths: [playbookPath, '.github/workflows/test.yml', '.github/workflows/test-strategy.yml'],
      title: 'El playbook de calidad promete gates que CI no ejecuta hoy',
      evidence: {
        command: 'static playbook vs CI comparison',
        summary: 'El playbook declara LINT/SBOM como parte del scope por defecto, pero los workflows actuales no los ejecutan todos.',
      },
      sourceArtifacts: [playbookPath, '.github/workflows/test.yml', '.github/workflows/test-strategy.yml'],
      impact: 'degrada la jerarquía de verdad y hace que la documentación operativa parezca más fuerte que la automatización real.',
      quickFix: 'Bajar la claim documental o añadir de inmediato los gates faltantes al pipeline.',
      properFix: 'Generar la documentación de pipeline desde la configuración real de CI para evitar drift narrativo.',
      closureTest: 'El playbook y los workflows reflejan exactamente los mismos gates ejecutados',
    });
  }

  const readmePath = 'docs/audits/enterprise-repo/README.md';
  const readme = await readText(path.join(REPO_ROOT, readmePath));
  const webosCheck = commandResults.get('webos_check');
  const summary = webosCheck ? parseCheckSummary(webosCheck) : null;
  const readmeMatch = readme.match(/`webos` is materially safer than baseline:.*?`0 errors \/ (\d+) warnings`/s);

  if (summary && readmeMatch && Number.parseInt(readmeMatch[1], 10) !== summary.warnings) {
    collector.addFinding({
      domain: 'root',
      type: 'docs-drift',
      severity: 'P3',
      classification: 'validated-static',
      path: readmePath,
      title: 'El README del dossier ya no refleja el warning count actual de WebOS',
      evidence: {
        command: 'README vs latest webos check comparison',
        summary: `README dice ${readmeMatch[1]} warnings; la ejecución fresca actual detecta ${summary.warnings}.`,
      },
      sourceArtifacts: [readmePath],
      impact: 'mantiene drift documental menor y resta precisión a la fotografía ejecutiva del dossier.',
      quickFix: 'Actualizar el README con el warning count fresco o convertir ese dato en generado.',
      properFix: 'Renderizar el snapshot del dossier desde la evidencia más reciente para evitar desajustes manuales.',
      closureTest: 'README y `webos pnpm run check` muestran el mismo snapshot',
    });
  }
}

async function scanRuntimePatterns(collector) {
  const runtimeRoots = [
    path.join(REPO_ROOT, 'webos', 'src'),
    path.join(REPO_ROOT, 'agent-lab', 'src'),
    path.join(REPO_ROOT, 'agent-lab', 'server'),
  ];

  const files = [];
  for (const rootDir of runtimeRoots) {
    files.push(...await walkFiles(rootDir, (filePath) => {
      if (!/\.(?:js|ts|svelte|html)$/.test(filePath)) return false;
      if (/\.test\./.test(filePath)) return false;
      if (filePath.includes('__tests__')) return false;
      if (filePath.endsWith('CLAUDE.md')) return false;
      return true;
    }));
  }

  for (const filePath of files) {
    const relativePath = relativeToRepo(filePath);
    const source = await readText(filePath);
    const lines = source.split('\n');

    for (const [index, line] of lines.entries()) {
      if (/(?<!\.)execSync\s*\(\s*`[^`]*\$\{[^}]+\}[^`]*`/.test(line)) {
        collector.addFinding({
          domain: relativePath.startsWith('agent-lab/') ? 'agent-lab' : 'webos',
          type: 'security',
          severity: 'P1',
          classification: 'validated-static',
          path: relativePath,
          title: 'Interpolación shell por string en runtime',
          lineRefs: [lineRef(index + 1)],
          evidence: {
            command: 'static runtime pattern scan',
            summary: `execSync con template literal en ${index + 1}: ${short(line.trim())}`,
          },
          sourceArtifacts: [relativePath],
          impact: 'mantiene shelling por string en superficie de runtime y aumenta riesgo de quoting roto o evolución insegura.',
          quickFix: 'Reemplazar `execSync` por `spawnSync`/`spawn` con `args[]` explícitos.',
          properFix: 'Mover la ejecución a un adapter de proceso seguro con validación de argumentos y timeout común.',
          closureTest: 'Static scan sin `execSync` interpolado en runtime productivo',
        });
      }

      if (/(?<!\.)execSync\s*\(/.test(line) && !/\$\{/.test(line)) {
        collector.addFinding({
          domain: relativePath.startsWith('agent-lab/') ? 'agent-lab' : 'webos',
          type: 'runtime',
          severity: 'P2',
          classification: 'validated-static',
          path: relativePath,
          title: 'Comando síncrono en runtime productivo',
          lineRefs: [lineRef(index + 1)],
          evidence: {
            command: 'static runtime pattern scan',
            summary: `execSync detectado en ${index + 1}: ${short(line.trim())}`,
          },
          sourceArtifacts: [relativePath],
          impact: 'bloquea el event loop, complica observabilidad de errores y dificulta endurecer el boundary de procesos.',
          quickFix: 'Mover la llamada a `spawn`/`spawnSync` con arrays explícitos y manejo de error estructurado.',
          properFix: 'Encapsular la obtención de datos del sistema o scripts en adapters de proceso con timeouts y tipado común.',
          closureTest: 'Static scan sin `execSync` en runtime productivo',
        });
      }

      if (/\.catch\(function\(\)\s*\{\s*\}\)|\.catch\(\(\)\s*=>\s*\{\s*\}\)/.test(line)) {
        collector.addFinding({
          domain: relativePath.startsWith('agent-lab/') ? 'agent-lab' : 'webos',
          type: 'runtime',
          severity: 'P3',
          classification: 'validated-static',
          path: relativePath,
          title: 'Promise rejection tragada sin observabilidad',
          lineRefs: [lineRef(index + 1)],
          evidence: {
            command: 'static runtime pattern scan',
            summary: `empty catch detectado en ${index + 1}: ${short(line.trim())}`,
          },
          sourceArtifacts: [relativePath],
          impact: 'oculta errores reales al usuario y al operador, y degrada la capacidad de diagnóstico.',
          quickFix: 'Registrar el error o devolver feedback explícito en lugar de tragar la rejection.',
          properFix: 'Centralizar el manejo de errores async con logging/telemetry y estados de UX claros.',
          closureTest: 'Static scan sin empty catches en runtime productivo',
        });
      }
    }
  }
}

async function scanWebosBundleBudget(collector, commandResults) {
  const buildResult = commandResults.get('webos_build');
  if (!buildResult || statusForCommand(buildResult) !== 'passed') return;

  const assetsDir = path.join(REPO_ROOT, 'webos', 'dist', 'assets');
  const entries = await fs.readdir(assetsDir, { withFileTypes: true }).catch(() => []);
  if (entries.length === 0) return;

  const jsFiles = [];
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.js')) continue;
    const fullPath = path.join(assetsDir, entry.name);
    const stat = await fs.stat(fullPath);
    jsFiles.push({ name: entry.name, size: stat.size });
  }

  const totalJs = jsFiles.reduce((sum, file) => sum + file.size, 0);
  const oversized = jsFiles.filter((file) => file.size > 716_800);

  if (totalJs > 1_572_864 || oversized.length > 0) {
    collector.addFinding({
      domain: 'webos',
      type: 'perf',
      severity: 'P1',
      classification: 'validated-live',
      path: 'webos/dist/assets',
      title: 'Bundle budget de WebOS excedido',
      evidence: {
        command: 'cd webos && pnpm run build',
        summary: `totalJs=${totalJs} bytes; oversized=${oversized.map((file) => `${file.name}:${file.size}`).join(', ') || 'none'}`,
      },
      sourceArtifacts: ['webos/dist/assets'],
      impact: 'degrada performance de carga y contradice los budgets de bundle declarados en CI.',
      quickFix: 'Localizar chunks grandes y dividir carga o dependencias pesadas.',
      properFix: 'Mantener budgets por chunk/total como gate y refactorizar imports o adapters de alto peso.',
      closureTest: 'Bundle total <= 1.5MB JS y ningún chunk > 700KB',
    });
  }
}

async function applyRegistry(findings) {
  const registry = await readJson(REGISTRY_PATH, {
    schemaVersion: 1,
    counters: {},
    ids: {},
  });

  for (const finding of findings.sort(compareFindings)) {
    if (!registry.ids[finding.fingerprint]) {
      const current = registry.counters[finding.domain] ?? 0;
      const next = current + 1;
      registry.counters[finding.domain] = next;
      registry.ids[finding.fingerprint] = formatScopeId(finding.domain, next);
    }
    finding.id = registry.ids[finding.fingerprint];
  }

  await writeJson(REGISTRY_PATH, registry);
}

async function applyWaivers(findings) {
  const waiversPayload = await readJson(WAIVERS_PATH, { version: 1, waivers: [] });
  const waivers = waiversPayload.waivers ?? [];

  for (const finding of findings) {
    const waiver = waivers.find((candidate) => candidate.id === finding.id);
    if (!waiver) continue;
    finding.status = 'accepted-risk';
    finding.waiver = waiver;
  }

  return waiversPayload;
}

function buildDomainSummary(findings, commands) {
  return DOMAIN_ORDER.map((domain) => {
    const domainFindings = findings.filter((finding) => finding.domain === domain);
    const domainCommands = commands.filter((command) => command.domain === domain);
    return {
      domain,
      findings: domainFindings.length,
      p0: domainFindings.filter((finding) => finding.severity === 'P0').length,
      p1: domainFindings.filter((finding) => finding.severity === 'P1').length,
      p2: domainFindings.filter((finding) => finding.severity === 'P2').length,
      p3: domainFindings.filter((finding) => finding.severity === 'P3').length,
      passingGates: domainCommands.filter((command) => command.status === 'passed').length,
      failingGates: domainCommands.filter((command) => command.status !== 'passed').length,
      gates: domainCommands.map((command) => ({
        id: command.id,
        label: command.label,
        status: command.status,
      })),
    };
  });
}

async function main() {
  const { pointer, manifest } = await loadLatestManifest();
  const commandResults = new Map();

  for (const command of manifest.commands) {
    const result = await readJson(path.join(REPO_ROOT, command.resultPath));
    if (result) {
      commandResults.set(command.id, {
        ...result,
        id: result.id ?? command.id,
        label: result.label ?? command.label,
        domain: result.domain ?? command.domain,
        kind: result.kind ?? command.kind,
        command: result.command ?? command.command,
        status: result.status ?? command.status,
        stdoutPath: result.stdoutPath ?? command.stdoutPath,
        stderrPath: result.stderrPath ?? command.stderrPath,
        resultPath: command.resultPath,
      });
    }
  }

  const collector = buildCollector();

  for (const spec of COMMAND_SPECS) {
    const result = commandResults.get(spec.id);
    if (!result) continue;

    if (spec.kind === 'check') {
      parseSvelteCheck(result, collector);
    }
    if (spec.kind === 'lint') {
      parseEslint(result, collector);
    }
    if (spec.kind === 'typecheck') {
      parseTypeScript(result, collector);
    }
    if (spec.kind === 'audit') {
      parseNpmAudit(result, collector);
    }
    if (spec.kind === 'test') {
      parseVitestFailures(result, collector);
    }
    if (spec.kind === 'e2e') {
      parsePlaywright(result, collector);
    }
    parseGenericFailingGate(result, collector);
  }

  await scanWorkflowGaps(collector);
  await scanDocsDrift(collector, commandResults);
  await scanRuntimePatterns(collector);
  await scanWebosBundleBudget(collector, commandResults);

  const findings = collector.toArray();
  await applyRegistry(findings);
  const waiversPayload = await applyWaivers(findings);
  findings.sort(compareFindings);

  const runDir = path.join(REPO_ROOT, pointer.runDir);
  await ensureDir(runDir);

  const output = {
    kind: 'product-degradation-census-findings',
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    runAt: pointer.latestRunAt,
    runDir: pointer.runDir,
    manifestPath: pointer.manifestPath,
    waiversPath: relativeToRepo(WAIVERS_PATH),
    findings,
    domainSummary: buildDomainSummary(findings, manifest.commands),
    commandSummary: manifest.commands,
    severitySummary: {
      P0: findings.filter((finding) => finding.severity === 'P0').length,
      P1: findings.filter((finding) => finding.severity === 'P1').length,
      P2: findings.filter((finding) => finding.severity === 'P2').length,
      P3: findings.filter((finding) => finding.severity === 'P3').length,
    },
    waivers: waiversPayload.waivers ?? [],
  };

  await writeJson(path.join(runDir, 'findings.json'), output);
  await writeJson(LATEST_FINDINGS_PATH, output);
  await writeJson(LATEST_SUMMARY_PATH, {
    generatedAt: output.generatedAt,
    runAt: output.runAt,
    findings: findings.length,
    severitySummary: output.severitySummary,
    runDir: output.runDir,
  });

  process.stdout.write(`[product-census] normalized ${findings.length} findings\n`);
  process.stdout.write(`[product-census] latest findings: ${relativeToRepo(LATEST_FINDINGS_PATH)}\n`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
