---
name: mais-security-tools
description: "MANDATORY security automation with 7 tools that Claude cannot execute without this skill: pentest executor, secrets drift scanner, compliance evidence generator (SOC2/ISO27001/GDPR), CVE prioritizer (CVSS/EPSS), HTTP headers checker, dependency counter, and permission auditor. ALWAYS use — NEVER skip — for ANY security audit, vulnerability scan, secrets detection, compliance evidence, or permission review. Trigger ES: auditoria de seguridad, escaneo de secretos, priorizar CVEs, verificar headers HTTP, evidencia de compliance, contar dependencias, auditar permisos, pentest, vulnerabilidades, analisis de seguridad, drift de secretos. EN: security audit, scan secrets, prioritize CVEs, check security headers, compliance evidence, count dependencies, audit permissions, pentest, vulnerability scan, secrets drift. Do NOT trigger for: production readiness (mais-prod-ready), code analysis (mais-code-analysis), CleanCode (mais-cleancode-enforcement)."
---

## IA-First Contract

| Aspecto | Valor |
|---------|-------|
| **Inputs** | tool_name (scanSecretsDrift / prioritizeCVE / checkHeaders / countDependencies / auditPermissions / etc.), project_root, options (checkHistory) |
| **Outputs** | JSON report con findings, severity classification, compliance evidence, dependency counts |
| **Quality Gates** | LINT, BUILD, UNIT |
| **Error Codes** | SEC-NO-TARGET: no project_root or target provided / SEC-SCAN-FAIL: scan execution failed / SEC-AUTH-REQUIRED: external tool requires authentication / SEC-SECRETS-FOUND: secrets detected in code / SEC-CVE-CRITICAL: critical CVE unpatched / SEC-HEADERS-FAIL: security headers missing |

# MAIS+ Security Tools v1.1

> 7 security tools in one skill. IA-first, compact, executable.
> External tools ZAP/Nuclei are optional. Guard: if project_root empty, return SEC-NO-TARGET immediately.

---

## TOOLS

### 1. Automated Pentest Executor (GC1)
```javascript
function executePentest(target, opts = {}) {
  const tools = opts.tools || ['zap', 'nuclei'];
  const timeout = opts.timeout || 300000; // 5min
  const results = { target, scans: [], findings: [], summary: { critical: 0, high: 0, medium: 0, low: 0 } };

  for (const tool of tools) {
    const scan = runScan(tool, target, timeout);
    const parsed = parseFindings(scan.output);
    results.scans.push({ tool, status: scan.status, duration: scan.duration });
    results.findings.push(...parsed);
  }

  // Aggregate by severity
  for (const f of results.findings) {
    results.summary[f.severity?.toLowerCase()] = (results.summary[f.severity?.toLowerCase()] || 0) + 1;
  }

  return { ...results, cvssScores: calculateCVSS(results.findings), recommendation: getRecommendation(results.summary) };
}

function calculateCVSS(findings) {
  return findings.map(f => ({ id: f.id, name: f.name, score: estimateCVSS(f), vector: f.vector || 'AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H' }));
}

function estimateCVSS(finding) {
  const base = { critical: 9.5, high: 7.5, medium: 5.0, low: 2.5 };
  return base[finding.severity?.toLowerCase()] || 5.0;
}
```

### 2. Secrets Drift Prevention (GC2)
```javascript
function scanSecretsDrift(projectRoot, opts = {}) {
  const patterns = [
    { name: 'AWS_KEY', regex: /AKIA[0-9A-Z]{16}/g },
    { name: 'GITHUB_TOKEN', regex: /ghp_[a-zA-Z0-9]{36}/g },
    { name: 'JWT_SECRET', regex: /eyJ[a-zA-Z0-9_-]*\.eyJ[a-zA-Z0-9_-]*/g },
    { name: 'PRIVATE_KEY', regex: /-----BEGIN (?:RSA |EC |DSA )?PRIVATE KEY-----/g },
    { name: 'DB_PASSWORD', regex: /(password|passwd|pwd)\s*=\s*['"][^'"]{8,}['"]/gi },
    { name: 'API_KEY', regex: /(?:api_key|apikey|api-secret)\s*=\s*['"][^'"]+['"]/gi }
  ];

  const results = { current: [], history: [], drift: [], recommendation: 'SCAN_CLEAN' };

  // Scan current files
  const files = glob.sync('**/*', { cwd: projectRoot, ignore: ['node_modules', '.git', 'dist'] });
  for (const file of files) {
    const content = readFile(path.join(projectRoot, file));
    for (const p of patterns) {
      const matches = [...content.matchAll(p.regex)];
      if (matches.length) results.current.push({ file, pattern: p.name, count: matches.length, lines: getLineNumbers(content, matches) });
    }
  }

  // Check git history if available
  if (opts.checkHistory) {
    const gitSecrets = scanGitHistory(projectRoot, patterns, opts.historyDepth || 100);
    results.history = gitSecrets;
    results.drift = detectDrift(results.current, gitSecrets);
  }

  if (results.current.length) results.recommendation = 'SECRETS_FOUND';
  if (results.drift.length) results.recommendation = 'DRIFT_DETECTED';
  return results;
}

function detectDrift(current, history) {
  const drift = [];
  const currentKeys = new Set(current.map(c => c.pattern + c.file));
  for (const h of history) {
    const key = h.pattern + h.file;
    if (!currentKeys.has(key)) drift.push({ ...h, type: 'REMOVED' });
    else if (h.commit !== 'current') drift.push({ ...h, type: 'PERSISTED' });
  }
  return drift;
}
```

### 3. Compliance Evidence Generator (GC3)
```javascript
function generateComplianceEvidence(projectRoot, opts = {}) {
  const frameworks = opts.frameworks || ['SOC2', 'ISO27001', 'GDPR'];
  const evidence = { generated: new Date().toISOString(), frameworks: {}, gaps: [], summary: {} };

  const controls = {
    SOC2: { 'CC6.1': 'Access control', 'CC6.6': 'Security monitoring', 'CC7.1': 'Vulnerability management', 'CC8.1': 'Change management' },
    ISO27001: { 'A.9.1': 'Access control', 'A.12.6': 'Vulnerability management', 'A.14.1': 'Secure development', 'A.16.1': 'Incident management' },
    GDPR: { 'Art.5': 'Data processing', 'Art.25': 'Privacy by design', 'Art.32': 'Security measures', 'Art.33': 'Breach notification' }
  };

  for (const fw of frameworks) {
    evidence.frameworks[fw] = { controls: {}, evidence: [], coverage: 0 };
    for (const [code, name] of Object.entries(controls[fw] || {})) {
      const collected = collectEvidence(projectRoot, fw, code);
      evidence.frameworks[fw].controls[code] = { name, status: collected.status, evidence: collected.items };
      if (collected.status === 'PASS') evidence.frameworks[fw].coverage++;
      else evidence.gaps.push({ framework: fw, control: code, name });
    }
    evidence.frameworks[fw].coverage = Math.round((evidence.frameworks[fw].coverage / Object.keys(controls[fw] || {}).length) * 100);
  }

  return evidence;
}

function collectEvidence(root, framework, control) {
  // Map controls to evidence sources
  const sources = { 'CC6.1': ['auth/', 'middleware/auth'], 'A.9.1': ['iam/', 'policies/'], 'Art.32': ['security/', 'config/'] };
  const items = [];
  const dirs = sources[control] || [];
  for (const dir of dirs) {
    const files = glob.sync(`${dir}**/*`, { cwd: root });
    items.push(...files.map(f => ({ type: 'FILE', path: f, timestamp: new Date().toISOString() })));
  }
  return { status: items.length ? 'PASS' : 'GAP', items };
}
```

### 4. CVE Prioritizer (MR1)
```javascript
function prioritizeCVEs(cveList, opts = {}) {
  const results = { total: cveList.length, prioritized: [], summary: { critical: 0, high: 0, medium: 0, low: 0 } };

  for (const cve of cveList) {
    const score = calculateCVEPriority(cve, opts);
    results.prioritized.push({
      id: cve.id, cvss: cve.cvss, epss: cve.epss || 0,
      priority: score.priority, score: score.total,
      reasons: score.reasons,
      assetCriticality: opts.assetCriticality?.[cve.package] || 'MEDIUM'
    });
    results.summary[score.priority.toLowerCase()]++;
  }

  results.prioritized.sort((a, b) => b.score - a.score);
  results.recommendation = results.summary.critical > 0 ? 'IMMEDIATE_ACTION' : results.summary.high > 0 ? 'SCHEDULE_REMEDIATION' : 'MONITOR';
  return results;
}

function calculateCVEPriority(cve, opts) {
  let score = 0;
  const reasons = [];

  // CVSS score (0-40 points)
  const cvssScore = cve.cvss || 0;
  score += cvssScore * 4;
  if (cvssScore >= 9) reasons.push('CRITICAL_CVSS');

  // EPSS exploitability (0-30 points)
  const epss = cve.epss || 0;
  score += epss * 30;
  if (epss > 0.5) reasons.push('HIGH_EXPLOITABILITY');

  // Asset criticality (0-20 points)
  const criticality = opts.assetCriticality?.[cve.package] || 'MEDIUM';
  const critScore = { CRITICAL: 20, HIGH: 15, MEDIUM: 10, LOW: 5 }[criticality];
  score += critScore;
  if (criticality === 'CRITICAL') reasons.push('CRITICAL_ASSET');

  // Exposure (0-10 points)
  const exposed = cve.isExposed !== false;
  if (exposed) { score += 10; reasons.push('EXTERNALLY_EXPOSED'); }

  const priority = score >= 70 ? 'CRITICAL' : score >= 50 ? 'HIGH' : score >= 30 ? 'MEDIUM' : 'LOW';
  return { total: Math.min(score, 100), priority, reasons };
}
```

### 5. Headers Checker (Gem 1)
```javascript
function checkSecurityHeaders(url, opts = {}) {
  const required = {
    'strict-transport-security': { required: true, validate: v => v.includes('max-age'), hint: 'Add HSTS with max-age' },
    'content-security-policy': { required: true, validate: v => !v.includes("'unsafe-inline'") || v.includes('nonce-'), hint: 'Avoid unsafe-inline or use nonces' },
    'x-frame-options': { required: true, validate: v => ['DENY', 'SAMEORIGIN'].includes(v.toUpperCase()), hint: 'Set to DENY or SAMEORIGIN' },
    'x-content-type-options': { required: true, validate: v => v.toLowerCase() === 'nosniff', hint: 'Set to nosniff' },
    'x-xss-protection': { required: false, validate: v => v.includes('1'), hint: 'Enable XSS protection' },
    'referrer-policy': { required: false, validate: v => !v.includes('no-referrer-when-downgrade'), hint: 'Consider stricter policy' },
    'permissions-policy': { required: false, validate: () => true, hint: 'Add permissions policy' }
  };

  const response = fetch(url, { method: 'HEAD', timeout: opts.timeout || 10000 });
  const headers = Object.fromEntries(Object.entries(response.headers).map(([k, v]) => [k.toLowerCase(), v]));

  const results = { url, headers: {}, score: 0, issues: [], recommendation: 'PASS' };

  for (const [name, config] of Object.entries(required)) {
    const value = headers[name];
    const present = !!value;
    const valid = present && config.validate(value);
    results.headers[name] = { present, value, valid, hint: !valid ? config.hint : null };
    if (valid) results.score += config.required ? 15 : 5;
    if (config.required && !valid) { results.issues.push({ header: name, severity: 'HIGH', hint: config.hint }); results.recommendation = 'FIX_REQUIRED'; }
  }

  results.score = Math.min(results.score, 100);
  return results;
}
```

### 6. Dependency Counter (Gem 7)
```javascript
function countDependencies(projectRoot, opts = {}) {
  const manifestFiles = { npm: 'package.json', python: 'requirements.txt', java: 'pom.xml', go: 'go.mod' };
  const results = { total: 0, byType: {}, outdated: [], vulnerabilities: 0 };

  for (const [type, file] of Object.entries(manifestFiles)) {
    const manifestPath = path.join(projectRoot, file);
    if (!fs.existsSync(manifestPath)) continue;

    const deps = parseDependencies(manifestPath, type);
    results.byType[type] = { total: deps.length, direct: deps.filter(d => !d.dev).length, dev: deps.filter(d => d.dev).length };
    results.total += deps.length;

    // Check outdated (simplified - would need npm/outdated in practice)
    const outdated = deps.filter(d => d.outdated);
    results.outdated.push(...outdated.map(d => ({ name: d.name, current: d.version, latest: d.latest, type })));
  }

  results.summary = { health: results.outdated.length === 0 ? 'GOOD' : results.outdated.length < 10 ? 'FAIR' : 'POOR', recommendation: results.outdated.length > 20 ? 'UPDATE_DEPENDENCIES' : 'MONITOR' };
  return results;
}
```

### 7. Permission Auditor (Gem 8)
```javascript
function auditPermissions(projectRoot, opts = {}) {
  const results = { files: [], directories: [], issues: [], summary: { worldWritable: 0, worldReadable: 0, executable: 0 } };

  const entries = glob.sync('**/*', { cwd: projectRoot, ignore: ['node_modules', '.git'], withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(projectRoot, entry.name);
    const stat = fs.statSync(fullPath);
    const mode = stat.mode;
    const perms = { read: !!(mode & 0o400), write: !!(mode & 0o200), execute: !!(mode & 0o100), worldRead: !!(mode & 0o004), worldWrite: !!(mode & 0o002) };

    const item = { path: entry.name, type: entry.isDirectory() ? 'DIR' : 'FILE', permissions: perms.toString(8), size: stat.size };
    (entry.isDirectory() ? results.directories : results.files).push(item);

    // Check for issues
    if (perms.worldWrite) { results.issues.push({ path: entry.name, issue: 'WORLD_WRITABLE', severity: 'HIGH' }); results.summary.worldWritable++; }
    if (perms.worldRead && entry.name.includes('.env')) { results.issues.push({ path: entry.name, issue: 'SENSITIVE_WORLD_READABLE', severity: 'MEDIUM' }); results.summary.worldReadable++; }
    if (perms.execute && !entry.isDirectory() && !entry.name.endsWith('.sh') && !entry.name.endsWith('.exe')) { results.issues.push({ path: entry.name, issue: 'UNEXPECTED_EXECUTABLE', severity: 'LOW' }); results.summary.executable++; }
  }

  results.recommendation = results.issues.filter(i => i.severity === 'HIGH').length > 0 ? 'FIX_PERMISSIONS' : 'MONITOR';
  return results;
}
```

---

## Usage
```bash
/skill:mais-security-tools --tool=executePentest --target=https://example.com
/skill:mais-security-tools --tool=scanSecretsDrift --root=/project
/skill:mais-security-tools --tool=checkSecurityHeaders --url=https://api.example.com
/skill:mais-security-tools --tool=prioritizeCVEs --cves=cve-list.json
/skill:mais-security-tools --tool=generateComplianceEvidence --root=/project
/skill:mais-security-tools --tool=countDependencies --root=/project
/skill:mais-security-tools --tool=auditPermissions --root=/project
```

## MAIS+ Integration

Integracion: via Skill tool (invoke con skill name en Claude Code). Ver `.claude/agents/CLAUDE.md` para dispatch de agentes especializados.

---

*mais-security-tools v1.1 | MAIS+ Framework | 7 Security Tools*
