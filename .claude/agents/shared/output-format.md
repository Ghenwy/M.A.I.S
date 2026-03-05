# Shared Output Format — MAIS+ Agent Hierarchy v2.1

## Estructura Universal (todos los tiers)
header: {agent_id, tier, domain, task_id, timestamp}
body: resultado del task
evidence: {commands: [{cmd, cwd, output}]}
status: ok | warn | fail | escalate
next_action: proximo paso recomendado

## CHALLENGER — Reporte Estrategico
header: session_id, timestamp, tasks_dispatched, domains_involved, priority_max
body: decisions_made[]{decision, rationale}, agents_coordinated[], cross_domain_impacts[]
evidence: audit_trail_ref, recovery_events[], cost_actual vs cost_estimate
status: ok | blockers_pending | human_required
next: pending_tasks[], open_blockers[], recommended_actions[]

## MASTER — Reporte de Dominio
header: domain, session_id, timestamp, diamonds_used[], emeralds_used[]
body: task_results[]{task, status}, architecture_decisions[], contract_changes[]
evidence: domain_health_delta, validations_performed[], P0P1_findings[]
status: ok | domain_warn | escalated_to_vicente
next: pending_items[], health_alerts[], adr_entries_created[]

## DIAMOND — Field Report
header: agent_id, domain, task_id, timestamp, emeralds_used[]
body: implementation_summary, files_changed[], tests_results{pass, fail, coverage_delta}
evidence: lint_output, test_output, diff_summary, gate_results{pre, post, pre_report}
status: ok | partial | failed | escalated
next: blockers[], suggestions[], peer_review_status

## EMERALD — Task Output
header: agent_id, domain, task_id, timestamp, peer_reviewed_by?
body: change_summary (max 5 lineas), files_modified[], plan_ejecutado (3-5 lineas)
evidence: lint_command+lint_output, test_command+test_output, diff (acotado al scope)
status: ok | warn | fail | escalate
error?: {error_type: SYNTAX|LOGIC|SCOPE|AMBIGUITY|UNKNOWN, file, line, message, attempted_fix, escalate}

---
*MAIS+ Framework v2.1 | Shared Output Format*
