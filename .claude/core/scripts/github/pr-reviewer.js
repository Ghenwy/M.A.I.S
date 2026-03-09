'use strict';
// @owner mais_back_master
// @module pr-reviewer
// @domain github
/**
 * pr-reviewer.js -- MAIS+ PR Code Review Agent.
 *
 * Domain logic for analysing PR diffs and routing review
 * to the appropriate MAIS+ agent tier.
 *
 * Kill switch: MAIS_GITHUB_AGENTS_DISABLED env var blocks all actions.
 * SEC-TOKEN-001: no token values logged.
 * AP-BACK-002: timeout delegated to githubRequest (15s).
 */

const { githubRequest } = require('./github-client');
const { addComment } = require('./github-issues');
const safetyGuard = require('./safety-guard');

// ============================================================
// DOMAIN CONSTANTS
// ============================================================

const SECURITY_SENSITIVE_PATHS = [
  'auth', 'oauth', 'jwt', 'secret', 'credential', 'token',
  'password', 'key', 'cert', 'ssl', 'tls', 'crypto'
];

const SECURITY_SENSITIVE_THRESHOLD = 2;
const CONFIDENCE_SINGLE_DOMAIN = 80;
const CONFIDENCE_MULTI_DOMAIN = 70;

// ============================================================
// PURE DOMAIN FUNCTIONS
// ============================================================

/**
 * Detect code domains from a list of PR file objects.
 *
 * @param {Array<{filename: string}>} files - GitHub compare API file list
 * @returns {string[]} Detected domain labels (unique, sorted)
 */
function detectDomains(files) {
  if (!Array.isArray(files) || files.length === 0) return [];

  const found = new Set();

  files.forEach(function (f) {
    const name = (f && f.filename) ? f.filename : '';

    // frontend: Svelte, TSX, CSS
    if (/\.(svelte|tsx|css)$/.test(name)) {
      found.add('frontend');
    }

    // backend: .js or .ts under server/ or api/ or services/ or controllers/
    if (/\.(js|ts)$/.test(name) && /\/(server|api|services|controllers)\//.test(name)) {
      found.add('backend');
    }

    // tests
    if (/\.(test|spec)\.[jt]sx?$/.test(name)) {
      found.add('tests');
    }

    // docs
    if (/\.md$/.test(name)) {
      found.add('docs');
    }

    // infra: YAML, Dockerfile, JSON config files
    if (/\.(yml|yaml)$/.test(name) || /Dockerfile/.test(name) || /\.(json)$/.test(name)) {
      found.add('infra');
    }
  });

  return Array.from(found).sort();
}

/**
 * Count files touching security-sensitive paths.
 *
 * @param {Array<{filename: string}>} files
 * @returns {number}
 */
function countSecuritySensitiveFiles(files) {
  if (!Array.isArray(files)) return 0;
  return files.filter(function (f) {
    const lower = (f && f.filename) ? f.filename.toLowerCase() : '';
    return SECURITY_SENSITIVE_PATHS.some(function (p) {
      return lower.indexOf(p) !== -1;
    });
  }).length;
}

/**
 * Select the appropriate MAIS+ agent based on detected domains.
 *
 * Rules:
 *   1 domain                              -> mais_${domain}_one
 *   2 domains                             -> mais_back_master or mais_front_master
 *   3+ domains OR security-sensitive >2   -> mais_cto
 *   default                               -> mais_back_one
 *
 * @param {string[]} domains
 * @param {number} [securityFileCount=0]
 * @returns {string}
 */
function selectAgent(domains, securityFileCount) {
  if (!Array.isArray(domains)) return 'mais_back_one';

  const secCount = (typeof securityFileCount === 'number') ? securityFileCount : 0;

  if (domains.length === 0) return 'mais_back_one';

  if (domains.length >= 3 || secCount > SECURITY_SENSITIVE_THRESHOLD) {
    return 'mais_cto';
  }

  if (domains.length === 1) {
    return 'mais_' + domains[0] + '_one';
  }

  // 2 domains: pick the more specific master
  if (domains.indexOf('backend') !== -1) return 'mais_back_master';
  if (domains.indexOf('frontend') !== -1) return 'mais_front_master';

  return 'mais_back_master';
}

/**
 * Build the markdown review comment string.
 *
 * @param {string[]} domains
 * @param {string} agent
 * @param {number} confidence
 * @param {boolean} dryRun
 * @returns {string}
 */
function formatReviewComment(domains, agent, confidence, dryRun) {
  const domainStr = Array.isArray(domains) ? domains.join(', ') : String(domains);
  const dryTag = dryRun ? ' [DRY-RUN]' : '';
  return '[MAIS+ Code Review] Domains: ' + domainStr
    + ' | Agent: ' + agent
    + ' | Confidence: ' + confidence + '%'
    + dryTag;
}

// ============================================================
// ORCHESTRATION
// ============================================================

/**
 * Review a PR: fetch files, detect domains, select agent,
 * post comment (unless dryRun), audit log.
 *
 * KILL SWITCH: returns { blocked: true } when MAIS_GITHUB_AGENTS_DISABLED is set.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {number|string} prNumber
 * @param {object} [opts]
 * @param {boolean} [opts.dryRun=false]
 * @returns {Promise<{prNumber, domains, agent, confidence, safetyCheck, commented}>}
 */
async function reviewPR(owner, repo, prNumber, opts) {
  if (!opts) opts = {};
  const dryRun = opts.dryRun === true;

  // Kill switch check
  if (safetyGuard.isKillSwitchActive()) {
    return { blocked: true };
  }

  // Fetch PR file list from GitHub REST API
  const filesResp = await githubRequest(
    '/repos/' + owner + '/' + repo + '/pulls/' + prNumber + '/files'
  );
  const files = Array.isArray(filesResp.data) ? filesResp.data : [];

  const domains = detectDomains(files);
  const secCount = countSecuritySensitiveFiles(files);
  const agent = selectAgent(domains, secCount);
  const confidence = domains.length <= 1 ? CONFIDENCE_SINGLE_DOMAIN : CONFIDENCE_MULTI_DOMAIN;

  // Safety check
  const safetyCheck = safetyGuard.checkAllSafety({
    action: 'pr-review',
    owner: owner,
    repo: repo,
    prNumber: prNumber,
    agent: agent,
    domains: domains
  });

  let commented = false;

  if (safetyCheck.allowed && !dryRun) {
    const commentBody = formatReviewComment(domains, agent, confidence, false);
    await addComment(owner, repo, prNumber, commentBody);
    commented = true;
  }

  // Audit log
  safetyGuard.auditLog({
    event: 'pr-review',
    owner: owner,
    repo: repo,
    prNumber: prNumber,
    domains: domains,
    agent: agent,
    confidence: confidence,
    commented: commented,
    dryRun: dryRun,
    safetyAllowed: safetyCheck.allowed
  });

  return {
    prNumber: prNumber,
    domains: domains,
    agent: agent,
    confidence: confidence,
    safetyCheck: safetyCheck,
    commented: commented
  };
}

// ============================================================
// PR CHECKLIST (MR-08)
// ============================================================

/**
 * Build a dynamic markdown PR checklist based on detected domains and PR metadata.
 * Pure function -- no I/O.
 *
 * @param {string[]} domains - From detectDomains()
 * @param {{ title?: string, body?: string }} prMeta - PR title/body for type detection
 * @param {number} securityFileCount - From countSecuritySensitiveFiles()
 * @returns {string} Markdown checklist
 */
function buildPRChecklist(domains, prMeta, securityFileCount) {
  const title = ((prMeta && prMeta.title) || '').toLowerCase();
  const body  = ((prMeta && prMeta.body)  || '').toLowerCase();

  const isBugFix   = /^fix:|bug\b|hotfix/.test(title);
  const isFeature  = /^feat:|feature/.test(title);
  const isBreaking = /breaking.change|!:/.test(title) || /breaking.change/.test(body);
  const isTest     = /^test:/.test(title) || (domains.length === 1 && domains[0] === 'tests');
  const isDocs     = /^docs:/.test(title) || (domains.length === 1 && domains[0] === 'docs');

  const lines = ['## MAIS+ PR Checklist\n'];

  lines.push('### Obligatorio');
  lines.push('- [ ] Descripcion clara del cambio');
  lines.push('- [ ] Issue vinculado (`Closes #N` o `Relates to #N`)');
  lines.push('');

  lines.push('### CleanCode Gates');
  lines.push('- [ ] CCN <= 15 por funcion');
  lines.push('- [ ] Funcion <= 125 LOC non-blank');
  lines.push('- [ ] Modulo <= 650 LOC non-blank');
  lines.push('- [ ] Nesting <= 5 niveles');
  lines.push('');

  if (domains.indexOf('frontend') !== -1) {
    lines.push('### Frontend');
    lines.push('- [ ] No `innerHTML=` directo (JS-DOMXSS-001)');
    lines.push('- [ ] `useEffect` con dependencias completas');
    lines.push('- [ ] Cleanup de event listeners en unmount');
    lines.push('- [ ] Estado inmutable -- sin mutacion directa');
    lines.push('- [ ] Elementos interactivos accesibles por teclado');
    lines.push('');
  }

  if (domains.indexOf('backend') !== -1) {
    lines.push('### Backend');
    lines.push('- [ ] Timeout explicito en llamadas HTTP externas');
    lines.push('- [ ] Queries parametrizadas (sin concatenacion SQL)');
    lines.push('- [ ] No `catch(e){}` silenciosos (GEN-ERRORS-001)');
    lines.push('- [ ] Health check no afectado');
    lines.push('');
  }

  if (isTest || domains.indexOf('tests') !== -1) {
    lines.push('### Tests');
    lines.push('- [ ] Min 1 assertion real por test (TST-TRIV-001)');
    lines.push('- [ ] Sin tests flaky -- causa raiz resuelta');
    lines.push('- [ ] Path de error/timeout cubierto en criticos');
    lines.push('');
  }

  if (securityFileCount > 0) {
    lines.push('### Seguridad (archivos sensibles detectados)');
    lines.push('- [ ] SEC-TOKEN-001: ningun token/PAT en logs ni output');
    lines.push('- [ ] Sin credenciales hardcoded');
    lines.push('- [ ] `npm audit` ejecutado sin CVE CRITICAL');
    lines.push('');
  }

  if (isBugFix) {
    lines.push('### Bug Fix');
    lines.push('- [ ] Root cause identificado y documentado');
    lines.push('- [ ] Test de regresion anadido');
    lines.push('- [ ] Workaround anterior eliminado (si aplica)');
    lines.push('');
  }

  if (isFeature) {
    lines.push('### Feature');
    lines.push('- [ ] Contratos de API documentados');
    lines.push('- [ ] Rollback path o feature flag definido');
    lines.push('- [ ] Tests cubren happy path + error path');
    lines.push('');
  }

  if (isBreaking) {
    lines.push('### Breaking Change');
    lines.push('- [ ] Migration guide en CHANGELOG.md');
    lines.push('- [ ] Consumers identificados y notificados');
    lines.push('- [ ] Version bump incluido');
    lines.push('');
  }

  if (isDocs) {
    lines.push('### Documentacion');
    lines.push('- [ ] Links internos verificados');
    lines.push('- [ ] ASCII 7-bit en reglas y specs operacionales');
    lines.push('');
  }

  lines.push('### Release Gate');
  lines.push('- [ ] `framework-health.js --check all` pasa');
  lines.push('- [ ] 37/37 suites test pass');
  lines.push('');
  lines.push('---');
  lines.push('*Generado por MAIS+ MR-08 | Dominios: '
    + (domains.length ? domains.join(', ') : 'general')
    + ' | ' + new Date().toISOString().split('T')[0] + '*');

  return lines.join('\n');
}

/**
 * Fetch PR metadata + files, build checklist, post as comment.
 *
 * KILL SWITCH: returns { blocked: true } when MAIS_GITHUB_AGENTS_DISABLED is set.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {number|string} prNumber
 * @param {object} [opts]
 * @param {boolean} [opts.dryRun=false]
 * @returns {Promise<{ prNumber, domains, checklist, commented, dryRun }>}
 */
async function postPRChecklist(owner, repo, prNumber, opts) {
  if (!opts) opts = {};
  const dryRun = opts.dryRun === true;

  if (safetyGuard.isKillSwitchActive()) return { blocked: true };

  const [prResp, filesResp] = await Promise.all([
    githubRequest('/repos/' + owner + '/' + repo + '/pulls/' + prNumber),
    githubRequest('/repos/' + owner + '/' + repo + '/pulls/' + prNumber + '/files')
  ]);

  const prMeta = prResp.data || {};
  const files  = Array.isArray(filesResp.data) ? filesResp.data : [];

  const domains   = detectDomains(files);
  const secCount  = countSecuritySensitiveFiles(files);
  const checklist = buildPRChecklist(domains, prMeta, secCount);

  let commented = false;
  if (!dryRun) {
    await addComment(owner, repo, prNumber, checklist);
    commented = true;
  }

  safetyGuard.auditLog({
    event: 'pr-checklist', owner, repo, prNumber,
    domains, dryRun, commented
  });

  return { prNumber, domains, checklist, commented, dryRun };
}

// ============================================================
// EXPORTS
// ============================================================

module.exports = {
  detectDomains,
  selectAgent,
  formatReviewComment,
  buildPRChecklist,
  reviewPR,
  postPRChecklist
};
