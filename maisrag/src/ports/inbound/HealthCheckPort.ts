export type IssueType = 'ORPHAN' | 'STALE' | 'LINE_DRIFT' | 'INVALID_YAML';

export interface HealthIssue {
  readonly type: IssueType;
  readonly yamlPath: string;
  readonly entryKey: string;
  readonly location: string;
  readonly evidence: string;
}

export interface HealthCheckInput {
  readonly ragName?: string;
}

export interface HealthCheckOutput {
  readonly issues: readonly HealthIssue[];
  readonly healed: number;
  readonly orphans: number;
  readonly exitCode: 0 | 1 | 2;
  readonly report: string;
}

export interface HealthCheckPort {
  check(input: HealthCheckInput): Promise<HealthCheckOutput>;
}
