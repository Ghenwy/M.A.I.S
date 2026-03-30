const DEFAULT_STALENESS_HOURS = 72;

export function isStaleDomain(lastVerified: string, now: Date): boolean {
  const lastVerifiedDate = new Date(lastVerified);
  const diffMs = now.getTime() - lastVerifiedDate.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);
  return diffHours > DEFAULT_STALENESS_HOURS;
}

export function isStaleDomainWithThreshold(
  lastVerified: string,
  now: Date,
  stalenessHours: number,
): boolean {
  const lastVerifiedDate = new Date(lastVerified);
  const diffMs = now.getTime() - lastVerifiedDate.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);
  return diffHours > stalenessHours;
}

export function getEffectiveStalenessHours(
  domainStalenessHours: number | undefined,
  defaultHours: number = DEFAULT_STALENESS_HOURS,
): number {
  return domainStalenessHours ?? defaultHours;
}

export { DEFAULT_STALENESS_HOURS };
