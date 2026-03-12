export type HealthFindingSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface HealthFinding {
  source?: string;
  code?: string;
  severity?: string;
  message?: string;
  details?: unknown;
}

export interface HealthReportLike {
  findings?: HealthFinding[];
}

export interface RemediationIssue {
  id: string;
  severity: HealthFindingSeverity;
  type: string;
  description: string;
  file?: string;
  status: 'open' | 'in_progress' | 'resolved';
}

const VALID_SEVERITIES = new Set<HealthFindingSeverity>(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']);
const FILE_DETAIL_KEYS = ['file', 'copy_file', 'runtime_script', 'path', 'reference', 'resolved_path'] as const;

function normalizeSeverity(raw: string | undefined): HealthFindingSeverity {
  if (!raw) return 'LOW';
  const normalized = raw.toUpperCase();
  return VALID_SEVERITIES.has(normalized as HealthFindingSeverity)
    ? normalized as HealthFindingSeverity
    : 'LOW';
}

function extractFileFromDetails(details: unknown): string | undefined {
  if (!details || typeof details !== 'object' || Array.isArray(details)) {
    return undefined;
  }

  const typedDetails = details as Record<string, unknown>;
  for (const key of FILE_DETAIL_KEYS) {
    const value = typedDetails[key];
    if (typeof value === 'string' && value.trim().length > 0) {
      return value;
    }
  }

  return undefined;
}

export function mapHealthFindingsToRemediationIssues(report: HealthReportLike): RemediationIssue[] {
  return (report.findings ?? []).map((finding, index) => ({
    id: finding.code || `${finding.source || 'health-finding'}-${index + 1}`,
    severity: normalizeSeverity(finding.severity),
    type: finding.source || finding.code || 'framework-health',
    description: finding.message || 'No description available',
    file: extractFileFromDetails(finding.details),
    status: 'open'
  }));
}
