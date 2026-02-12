# Codex Playbook - MAISDeepResearchMicro

Goal: Comando maisDeepResearchMicro para research web rapido para planificadores.

Inputs:
- topic/prompt
- research_slug (opcional)

Workflow:
1. Leer `.claude/commands/maisDeepResearchMicro.md`.
2. Ejecutar pasos numerados del spec.
3. Generar outputs y validar segun DoD.

Commands (examples):
- `rg -n "F0|F1|F2" .claude/commands/maisDeepResearchMicro.md`
- `rg -n "DoD|Outputs|Ruta" .claude/commands/maisDeepResearchMicro.md`

Outputs:
- .claude/Framework/DocContratos/DeepResearchMicro/<research_slug>/
- .claude/Framework/DocContratos/DeepResearchMicro/run-artifacts/deepresearchmicro-<research_slug>.json
- .claude/Framework/DocContratos/DeepResearchMicro/run-meta/deepresearchmicro-<research_slug>.json
- .claude/MEMORY/memory-bank/

Quality gates:
- Cumplir DoD y validaciones del spec.

Stop conditions:
- Falta input critico o artefactos requeridos.
- La spec indica STOP o error A*.
