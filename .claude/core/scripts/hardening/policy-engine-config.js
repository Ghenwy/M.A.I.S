'use strict';

const REGISTRY_PATH = '.claude/core/contracts/script-registry.json';
const DEPRECATIONS_PATH = '.claude/core/contracts/deprecations.json';
const POLICY_CATALOG_PATH = '.claude/core/contracts/policy-catalog.json';
const POLICY_WAIVERS_PATH = '.claude/core/contracts/policy-waivers.json';
const DRIFT_REPORT_PATH = '.claude/Framework/reports/hardening/latest/drift_report.json';
const HEALTH_REPORT_PATH = '.claude/Framework/reports/hardening/latest/framework_health_report.json';
const SCRIPT_AUDIT_PATH = '.claude/Framework/reports/hardening/latest/script_usage_audit.json';
const POLICY_REPORT_PATH = '.claude/Framework/reports/policy/latest/policy_report.json';
const LIFECYCLE_REPORT_PATH = '.claude/Framework/reports/policy/latest/lifecycle_report.json';
const CLAIMS_JSON_PATH = '.claude/Framework/reports/policy/latest/claims.json';
const CLAIMS_MD_PATH = '.claude/Framework/reports/policy/latest/claims.md';
const README_PATH = 'README.md';

const README_MARKER_START = '<!-- POLICY_STATUS_START -->';
const README_MARKER_END = '<!-- POLICY_STATUS_END -->';
const README_MANAGED_BLOCK = `${README_MARKER_START}
  <a href=".claude/Framework/reports/policy/latest/claims.md"><img src="https://img.shields.io/badge/STATUS-POLICY%20GOVERNED-0E76BC?style=for-the-badge&labelColor=0B0B45" alt="Policy Governed"></a>
${README_MARKER_END}`;

const PROFILE_ENFORCEMENT = {
  local: new Set(),
  ci: new Set([
    'missing_runtime_reference',
    'gate_without_evidence',
    'deprecated_but_still_referenced'
  ]),
  production: new Set([
    'missing_runtime_reference',
    'gate_without_evidence',
    'deprecated_but_still_referenced'
  ])
};

const DEFAULT_TTL_HOURS = {
  preflight: 72,
  'framework-health': 24,
  'release-ready': 24,
  'production-ready': 24 * 7
};

const DEFAULT_OWNERS_BY_PREFIX = {
  '.claude/core/scripts/assets/': 'mais_front_one',
  '.claude/core/scripts/forensic/': 'mais_tech_excell',
  '.claude/core/scripts/gitlab/': 'mais_ops_docs_one',
  '.claude/core/scripts/maintenance/': 'mais_ops_docs_one',
  '.claude/core/scripts/monitoring/': 'mais_ops_docs_one',
  '.claude/core/scripts/notifications/': 'mais_ops_docs_one',
  '.claude/core/scripts/provider/': 'mais_tech_excell',
  '.claude/core/scripts/remote-sync.js': 'mais_ops_docs_one',
  '.claude/core/scripts/rules/': 'mais_qa_one',
  '.claude/core/scripts/skills/': 'mais_tech_excell',
  '.claude/core/scripts/token-audit/': 'mais_qa_one'
};

const CRITICAL_PUBLIC_PREFIXES = [
  '.claude/core/scripts/setup/',
  '.claude/core/scripts/preflight/',
  '.claude/core/scripts/script_',
  '.claude/core/scripts/hardening/'
];

const STUB_SIGNATURES = [
  /TODO[: ]+implement/i,
  /throw new Error\(['"`]not implemented/i,
  /throw new Error\(['"`]todo/i,
  /notImplemented/i,
  /placeholder/i
];

const POLICY_MESSAGES = {
  missing_runtime_reference: 'Runtime reference declared in commands/specs does not exist',
  gate_without_evidence: 'Required gate output is missing schema/version/evidence metadata',
  deprecated_but_still_referenced: 'Deprecated artifact still has active consumers',
  unknown_owner: 'Artifact owner is unknown',
  orphan_script_age: 'Orphan script exceeded lifecycle threshold',
  stub_on_operational_surface: 'Operational/public artifact is still a stub',
  certification_expired: 'Certification is expired or no longer matches current state',
  public_contract_without_tests: 'Public/operational artifact has no explicit test trace'
};

module.exports = {
  REGISTRY_PATH,
  DEPRECATIONS_PATH,
  POLICY_CATALOG_PATH,
  POLICY_WAIVERS_PATH,
  DRIFT_REPORT_PATH,
  HEALTH_REPORT_PATH,
  SCRIPT_AUDIT_PATH,
  POLICY_REPORT_PATH,
  LIFECYCLE_REPORT_PATH,
  CLAIMS_JSON_PATH,
  CLAIMS_MD_PATH,
  README_PATH,
  README_MARKER_START,
  README_MARKER_END,
  README_MANAGED_BLOCK,
  PROFILE_ENFORCEMENT,
  DEFAULT_TTL_HOURS,
  DEFAULT_OWNERS_BY_PREFIX,
  CRITICAL_PUBLIC_PREFIXES,
  STUB_SIGNATURES,
  POLICY_MESSAGES
};
