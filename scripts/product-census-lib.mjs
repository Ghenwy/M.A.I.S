import crypto from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const REPO_ROOT = path.resolve(__dirname, '..');
export const DOSSIER_DIR = path.join(REPO_ROOT, 'docs', 'audits', 'enterprise-repo');
export const EVIDENCE_DIR = path.join(DOSSIER_DIR, 'evidence');
export const RUNS_DIR = path.join(EVIDENCE_DIR, 'product-census-runs');
export const CENSUS_PATH = path.join(DOSSIER_DIR, 'product-degradation-census.md');
export const WAIVERS_PATH = path.join(DOSSIER_DIR, 'product-degradation-waivers.json');
export const REGISTRY_PATH = path.join(EVIDENCE_DIR, 'product-census-id-registry.json');
export const LATEST_RUN_PATH = path.join(EVIDENCE_DIR, 'product-census-latest-run.json');
export const LATEST_FINDINGS_PATH = path.join(EVIDENCE_DIR, 'product-census-latest-findings.json');
export const LATEST_SUMMARY_PATH = path.join(EVIDENCE_DIR, 'product-census-latest-summary.json');

export const DOMAIN_ORDER = ['root', 'webos', 'agent-lab', '.claude'];
export const SEVERITY_ORDER = ['P0', 'P1', 'P2', 'P3'];
export const TYPE_ORDER = [
  'security',
  'ci',
  'build',
  'typecheck',
  'svelte',
  'lint',
  'a11y',
  'test',
  'e2e',
  'contract',
  'perf',
  'runtime',
  'docs-drift',
];

export const COMMAND_SPECS = [
  {
    id: 'root_npm_audit',
    label: 'Root pnpm audit',
    domain: 'root',
    kind: 'audit',
    cwd: REPO_ROOT,
    command: 'pnpm audit --audit-level=high --json',
    timeoutMs: 120_000,
  },
  {
    id: 'claude_test_runner',
    label: '.claude master test runner',
    domain: '.claude',
    kind: 'test',
    cwd: REPO_ROOT,
    command: 'node .claude/core/test/runner.js --all',
    timeoutMs: 600_000,
  },
  {
    id: 'claude_framework_health',
    label: '.claude framework health',
    domain: '.claude',
    kind: 'ci',
    cwd: REPO_ROOT,
    command: 'node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict',
    timeoutMs: 180_000,
  },
  {
    id: 'claude_policy_engine',
    label: '.claude policy engine',
    domain: '.claude',
    kind: 'ci',
    cwd: REPO_ROOT,
    command: 'node .claude/core/scripts/hardening/policy-engine.js --profile ci --output json --strict',
    timeoutMs: 180_000,
  },
  {
    id: 'claude_policy_portfolio_sync',
    label: '.claude policy portfolio sync',
    domain: '.claude',
    kind: 'ci',
    cwd: REPO_ROOT,
    command: 'node .claude/core/scripts/hardening/policy-portfolio-sync.js --check --output json',
    timeoutMs: 120_000,
  },
  {
    id: 'claude_policy_claims_sync',
    label: '.claude policy claims sync',
    domain: '.claude',
    kind: 'ci',
    cwd: REPO_ROOT,
    command: 'node .claude/core/scripts/hardening/policy-claims-sync.js --check --output json',
    timeoutMs: 120_000,
  },
  {
    id: 'webos_check',
    label: 'WebOS svelte-check',
    domain: 'webos',
    kind: 'check',
    cwd: path.join(REPO_ROOT, 'webos'),
    command: 'pnpm run check',
    timeoutMs: 180_000,
  },
  {
    id: 'webos_lint',
    label: 'WebOS lint JSON',
    domain: 'webos',
    kind: 'lint',
    cwd: path.join(REPO_ROOT, 'webos'),
    command: 'pnpm run lint -- --format json',
    timeoutMs: 180_000,
  },
  {
    id: 'webos_test_run',
    label: 'WebOS unit tests',
    domain: 'webos',
    kind: 'test',
    cwd: path.join(REPO_ROOT, 'webos'),
    command: 'pnpm run test:run -- --reporter=dot',
    timeoutMs: 300_000,
  },
  {
    id: 'webos_playwright',
    label: 'WebOS Playwright',
    domain: 'webos',
    kind: 'e2e',
    cwd: path.join(REPO_ROOT, 'webos'),
    command: 'pnpm exec playwright test --reporter=line',
    timeoutMs: 1_500_000,
  },
  {
    id: 'webos_npm_audit',
    label: 'WebOS pnpm audit',
    domain: 'webos',
    kind: 'audit',
    cwd: path.join(REPO_ROOT, 'webos'),
    command: 'pnpm audit --audit-level=high --json',
    timeoutMs: 120_000,
  },
  {
    id: 'webos_tsc',
    label: 'WebOS TypeScript app compile',
    domain: 'webos',
    kind: 'typecheck',
    cwd: path.join(REPO_ROOT, 'webos'),
    command: 'pnpm exec tsc --noEmit --pretty false',
    timeoutMs: 180_000,
  },
  {
    id: 'webos_tsc_node',
    label: 'WebOS TypeScript node compile',
    domain: 'webos',
    kind: 'typecheck',
    cwd: path.join(REPO_ROOT, 'webos'),
    command: 'pnpm exec tsc -p tsconfig.node.json --noEmit --pretty false',
    timeoutMs: 180_000,
  },
  {
    id: 'webos_build',
    label: 'WebOS build',
    domain: 'webos',
    kind: 'build',
    cwd: path.join(REPO_ROOT, 'webos'),
    command: 'pnpm run build',
    timeoutMs: 300_000,
  },
  {
    id: 'agent_lab_check',
    label: 'Agent Lab check',
    domain: 'agent-lab',
    kind: 'check',
    cwd: path.join(REPO_ROOT, 'agent-lab'),
    command: 'pnpm run check',
    timeoutMs: 180_000,
  },
  {
    id: 'agent_lab_test',
    label: 'Agent Lab tests',
    domain: 'agent-lab',
    kind: 'test',
    cwd: path.join(REPO_ROOT, 'agent-lab'),
    command: 'pnpm test -- --reporter=dot',
    timeoutMs: 300_000,
  },
  {
    id: 'agent_lab_playwright',
    label: 'Agent Lab Playwright',
    domain: 'agent-lab',
    kind: 'e2e',
    cwd: path.join(REPO_ROOT, 'agent-lab'),
    command: 'pnpm exec playwright test --reporter=line',
    timeoutMs: 300_000,
  },
  {
    id: 'agent_lab_npm_audit',
    label: 'Agent Lab pnpm audit',
    domain: 'agent-lab',
    kind: 'audit',
    cwd: path.join(REPO_ROOT, 'agent-lab'),
    command: 'pnpm audit --audit-level=high --json',
    timeoutMs: 120_000,
  },
  {
    id: 'agent_lab_build',
    label: 'Agent Lab build',
    domain: 'agent-lab',
    kind: 'build',
    cwd: path.join(REPO_ROOT, 'agent-lab'),
    command: 'pnpm run build',
    timeoutMs: 300_000,
  },
];

export function relativeToRepo(targetPath) {
  return path.relative(REPO_ROOT, targetPath).replaceAll(path.sep, '/');
}

export function relativeToDossier(targetPath) {
  return path.relative(DOSSIER_DIR, targetPath).replaceAll(path.sep, '/');
}

export function makeTimestamp(date = new Date()) {
  return date.toISOString().replaceAll(':', '-').replaceAll('.', '-');
}

export function sha1(value) {
  return crypto.createHash('sha1').update(value).digest('hex');
}

export function stableFingerprint(parts) {
  return sha1(parts.join('|'));
}

export function formatDuration(ms) {
  if (ms < 1_000) return `${ms}ms`;
  if (ms < 60_000) return `${(ms / 1_000).toFixed(1)}s`;
  return `${(ms / 60_000).toFixed(1)}m`;
}

export function slugify(value) {
  return value.replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase();
}

export async function ensureDir(dirPath) {
  await fs.mkdir(dirPath, { recursive: true });
}

export async function readJson(filePath, fallback = null) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export async function readText(filePath, fallback = '') {
  try {
    return await fs.readFile(filePath, 'utf8');
  } catch {
    return fallback;
  }
}

export async function writeJson(filePath, value) {
  await ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

export async function writeText(filePath, value) {
  await ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, value, 'utf8');
}

export async function listRunDirectories() {
  const entries = await fs.readdir(RUNS_DIR, { withFileTypes: true }).catch(() => []);
  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(RUNS_DIR, entry.name))
    .sort((left, right) => left.localeCompare(right));
}

export function extractJsonSnippet(raw) {
  if (!raw) return null;
  const objectStart = raw.indexOf('{');
  const arrayStart = raw.indexOf('[');
  const start = objectStart === -1
    ? arrayStart
    : arrayStart === -1
      ? objectStart
      : Math.min(objectStart, arrayStart);

  if (start === -1) return null;

  const objectEnd = raw.lastIndexOf('}');
  const arrayEnd = raw.lastIndexOf(']');
  const end = Math.max(objectEnd, arrayEnd);

  if (end === -1 || end < start) return null;
  return raw.slice(start, end + 1);
}

export function firstNonEmptyLine(raw) {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .find(Boolean) ?? '';
}

export function compareFindings(left, right) {
  const severityDelta = SEVERITY_ORDER.indexOf(left.severity) - SEVERITY_ORDER.indexOf(right.severity);
  if (severityDelta !== 0) return severityDelta;

  const domainDelta = DOMAIN_ORDER.indexOf(left.domain) - DOMAIN_ORDER.indexOf(right.domain);
  if (domainDelta !== 0) return domainDelta;

  const typeDelta = TYPE_ORDER.indexOf(left.type) - TYPE_ORDER.indexOf(right.type);
  if (typeDelta !== 0) return typeDelta;

  return `${left.path}|${left.id}`.localeCompare(`${right.path}|${right.id}`);
}
