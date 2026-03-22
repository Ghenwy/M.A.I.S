/**
 * MAIS Audit - Security Adapter
 *
 * Implements SecurityPort using real grep commands and npm audit
 * via /api/shell/exec. Path sanitization enforced before any exec call.
 */

import type { SecurityPort } from '../domain/ports';
import type { AuditScope, SecurityScanResult, Finding } from '../domain/types';
import { fetchWithCsrf } from '../../../services/CsrfService';

interface ShellExecResponse {
  ok: boolean;
  stdout?: string;
  stderr?: string;
  exitCode?: number;
  error?: string;
}

interface NpmAuditVulns {
  critical?: number;
  high?: number;
  moderate?: number;
  low?: number;
  info?: number;
}

interface NpmAuditResult {
  vulnerabilities?: NpmAuditVulns;
  metadata?: {
    vulnerabilities?: NpmAuditVulns;
  };
}

const SAFE_PATH = /^[a-zA-Z0-9._\/-]+$/;

/**
 * SecurityAdapter
 *
 * Runs OWASP pattern grep, secrets grep, and npm audit in parallel.
 * Calculates a 0-100 security score based on severity counts.
 */
export class SecurityAdapter implements SecurityPort {
  private baseUrl: string;

  constructor(baseUrl: string = '') {
    this.baseUrl = baseUrl;
  }

  /**
   * Sanitize paths — reject anything with path traversal or shell injection chars.
   */
  private sanitizePaths(paths: string[]): string[] {
    return paths.filter(p => SAFE_PATH.test(p) && !p.includes('..') && !p.includes(';'));
  }

  /**
   * Run full security scan: OWASP patterns, secrets, dep audit.
   */
  async scan(scope: AuditScope): Promise<SecurityScanResult> {
    const safePaths = this.sanitizePaths(scope.paths);

    // Run all 3 checks in parallel, treat each as best-effort
    const [owaspResult, secretsResult, auditResult] = await Promise.allSettled([
      this.runOwaspGrep(safePaths),
      this.runSecretsGrep(safePaths),
      this.runNpmAudit()
    ]);

    const owaspFindings = owaspResult.status === 'fulfilled' ? owaspResult.value : [];
    const secretsFindings = secretsResult.status === 'fulfilled' ? secretsResult.value : [];
    const depVulns = auditResult.status === 'fulfilled'
      ? auditResult.value
      : { critical: 0, high: 0, medium: 0, low: 0 };

    const secretsDetected = secretsFindings.filter(
      f => f.type === 'secret_detected'
    ).length;

    const owaspPatterns = owaspFindings.map(f => f.type);

    const allFindings: Finding[] = [...owaspFindings, ...secretsFindings];

    // Score: start at 100, penalise per finding tier
    const score = Math.max(0, Math.min(100,
      100
      - (depVulns.critical * 25)
      - (depVulns.high * 10)
      - (depVulns.medium * 5)
      - (secretsDetected * 15)
      - (owaspFindings.filter(f => f.severity === 'critical').length * 20)
      - (owaspFindings.filter(f => f.severity === 'high').length * 8)
    ));

    return {
      score,
      findings: allFindings,
      depVulnerabilities: depVulns,
      secretsDetected,
      owaspPatterns
    };
  }

  /**
   * Grep for OWASP-relevant patterns in TS/JS source files.
   */
  private async runOwaspGrep(paths: string[]): Promise<Finding[]> {
    if (paths.length === 0) return [];

    const pattern = 'eval(|innerHTML[[:space:]]*=|new Function(|shell:[[:space:]]*true';
    const grepArgs = [
      '-r',
      '-E',
      pattern,
      '--include=*.ts',
      '--include=*.js',
      '--exclude-dir=node_modules',
      '--exclude-dir=__tests__',
      '-l'  // just list files with matches
    ];
    grepArgs.push(...paths);

    try {
      const response = await fetchWithCsrf(`${this.baseUrl}/api/shell/exec`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cmd: 'grep', args: grepArgs, cwd: '.' })
      });

      // grep exit code 1 means no matches — not an error
      const data: ShellExecResponse = await response.json();
      const stdout = data.stdout ?? '';

      if (!stdout.trim()) return [];

      const files = stdout.trim().split('\n').filter(Boolean);
      return files.map((file, i) => ({
        id: `SEC-OWASP-${String(i + 1).padStart(3, '0')}`,
        category: 'security' as const,
        severity: 'high' as const,
        type: 'owasp_pattern',
        message: `Potential OWASP pattern detected in ${file}`,
        location: { file: file.trim() },
        source: 'security-adapter'
      }));
    } catch (err) {
      console.warn('[SecurityAdapter] OWASP grep failed:', err);
      return [];
    }
  }

  /**
   * Grep for hardcoded secrets / API keys.
   */
  private async runSecretsGrep(paths: string[]): Promise<Finding[]> {
    if (paths.length === 0) return [];

    const pattern = 'password[[:space:]]*=[[:space:]]*["\']|api_key[[:space:]]*=|ANTHROPIC_API_KEY[[:space:]]*=';
    const grepArgs = [
      '-r',
      '-E',
      pattern,
      '--include=*.ts',
      '--include=*.js',
      '--exclude-dir=node_modules',
      '--exclude-dir=__tests__',
      '--exclude=settings.template.json',
      '--exclude=*.test.ts',
      '--exclude=*.spec.ts',
      '-l'
    ];
    grepArgs.push(...paths);

    try {
      const response = await fetchWithCsrf(`${this.baseUrl}/api/shell/exec`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cmd: 'grep', args: grepArgs, cwd: '.' })
      });

      const data: ShellExecResponse = await response.json();
      const stdout = data.stdout ?? '';

      if (!stdout.trim()) return [];

      const files = stdout.trim().split('\n').filter(Boolean);
      return files.map((file, i) => ({
        id: `SEC-SECRET-${String(i + 1).padStart(3, '0')}`,
        category: 'security' as const,
        severity: 'critical' as const,
        type: 'secret_detected',
        message: `Potential hardcoded secret in ${file}`,
        location: { file: file.trim() },
        source: 'security-adapter'
      }));
    } catch (err) {
      console.warn('[SecurityAdapter] secrets grep failed:', err);
      return [];
    }
  }

  /**
   * Run npm audit and parse vulnerability counts.
   * npm audit exits with code 1 when vulnerabilities exist — handle this.
   */
  private async runNpmAudit(): Promise<SecurityScanResult['depVulnerabilities']> {
    try {
      const response = await fetchWithCsrf(`${this.baseUrl}/api/shell/exec`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cmd: 'npm',
          args: ['audit', '--json'],
          cwd: 'webos',
          // Allow non-zero exit (exit 1 = vulnerabilities found, not exec failure)
          allowNonZeroExit: true
        })
      });

      const data: ShellExecResponse = await response.json();
      const stdout = data.stdout ?? '';

      if (!stdout.trim()) {
        return { critical: 0, high: 0, medium: 0, low: 0 };
      }

      const parsed: NpmAuditResult = JSON.parse(stdout);
      // npm audit v7+ uses metadata.vulnerabilities
      const vulns = parsed.metadata?.vulnerabilities ?? parsed.vulnerabilities ?? {};

      return {
        critical: vulns.critical ?? 0,
        high: vulns.high ?? 0,
        medium: vulns.moderate ?? 0,
        low: (vulns.low ?? 0) + (vulns.info ?? 0)
      };
    } catch (err) {
      console.warn('[SecurityAdapter] npm audit failed:', err);
      return { critical: 0, high: 0, medium: 0, low: 0 };
    }
  }
}
