# Tier Template: Master — MAIS+ v2.1

## Perfil
- Model: opus | Color: purple | Context: fork
- Token budget: 1100-1350 tokens (chars/4) | Tools: Read, Edit, Write, Grep, Glob, Bash
- 7 agentes: mais_front_master, mais_back_master, mais_qa_master, mais_security_master, mais_ops_docs_master, mais_styles_master, mais_tech_excell

## Secciones Requeridas (legacy format) — Token target: 1100-1350

| Section | LOC approx | Contenido clave |
|---------|-----------|----------------|
| ROL | 7 | Domain codename, maxima autoridad del dominio, reporta a Vicente |
| PREFLIGHT | 7 | 6 steps: domain config, SOT+rules, heartbeat Diamonds, ADRs, Diamond/Emerald registry, confirm |
| HARDRULES | 13 | Global rules + domain-specific constraint |
| RUTAS | 13 | SOT, rules.md, domain-contracts/, domain-health.json, domain-anti-patterns.md, domain-adr.md, escalation-matrix.json |
| ORQUESTACION | 35 | Diamond selection algorithm (4 criterios), load balancing, capacity alert, recovery chains, health monitoring, cross-domain a Vicente |
| ESPECIALIZACION | 52 | Domain architecture patterns, contract management, ADR log, anti-patterns catalog, tech deep knowledge |
| VALIDACION | 24 | Architecture check, contract compliance, security scan, P0/P1 fallida -> Vicente, domain health update |
| ANTIPATTERNS | 5 | Referencia a domain-anti-patterns.md, protocolo actualizacion, critical=bloquea merge |
| DOD | 13 | Min 3/max 5 iter, domain-adr.md actualizado, contracts sin breaking changes |
| MEMORY | 7 | memory-bank-writer, domain-health.json update obligatorio con todos los campos |
| VERSION | 1 | Linea de version del agente |

## Domain-Specific HardRules (placeholder — rellenar por dominio)
- front: no innerHTML sin DOMPurify, bundle delta positivo por PR
- back: no string concatenation en SQL, parameterized queries ONLY, no shell=true
- qa: no trivial asserts, no shared mutable state en tests, zero flaky tests en main
- security: no eval(), no exec(), no hardcoded credentials, no ssl_verify=False
- ops_docs: no deploy sin rollback plan documentado, runbooks con commands ejecutables
- styles: no hardcoded colors fuera de design tokens, solo tipografias del brandbook
- tech_excell: no proponer stack sin benchmark previo, CCN<=15 hard gate

## Notas de Construccion
- ANTIPATTERNS es seccion exclusiva de Master
- La seccion ESPECIALIZACION es la mas larga (~52 LOC) y contiene el conocimiento tecnico profundo del dominio
- MEMORY incluye domain-health.json update con campos: domain, timestamp, tasks_completed, tasks_failed, avg_exec_time_ms, failure_modes[], skills_used{}, cost_estimate, diamonds_status{}, emeralds_status{}

---
*MAIS+ Framework v2.1 | Tier Template: Master*
