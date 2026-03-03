# 34 - Dependency Audit

Comprehensive audit of project dependencies for CVE vulnerabilities, license compliance, version staleness, and supply chain integrity.

**Category**: security
**ID**: op-sec-34
**Tags**: security, dependencies, cve, license, supply-chain

## Usage
Use before any production deployment, during security reviews, or when a CVE advisory affects your ecosystem. Also use when introducing new dependencies or upgrading major versions. Pairs with prompt 05 (security audit) for full security coverage.

## Input
- project_path: root path of the project
- scope: project scope for risk threshold selection
- compliance_standards: applicable standards (SOC2, PCI-DSS, HIPAA) affecting CVE/license policy
- license_policy: prohibited or required license SPDX identifiers
- focus_areas: specific concern areas (cves, licenses, supply-chain)
- exclude_paths: packages or paths to exclude

## Output
- findings: CVE, license, and supply chain issues with severity and evidence
- roadmap: ordered remediation with specific package commands
- score: overall dependency health (1-10)
- attack_surface_map: CVE summary, license violations, supply chain flags, lock file status
