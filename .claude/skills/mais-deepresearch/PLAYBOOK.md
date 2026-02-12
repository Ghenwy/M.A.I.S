# Codex Playbook - maisdeepresearch

Goal: Comando maisDeepResearch para investigacion web profunda con evidencia.

Inputs:
- topic/prompt
- research_slug (opcional)
- sources (si aplica)

Workflow:
1. Leer `.claude/commands/maisDeepResearch.md`.
2. Ejecutar pasos numerados del spec.
3. Generar outputs y validar segun DoD.

Commands (examples):
- `rg -n "F0|F1|F2" .claude/commands/maisDeepResearch.md`
- `rg -n "DoD|Outputs|Ruta" .claude/commands/maisDeepResearch.md`

Outputs:
- .claude/Framework/DocContratos/DeepResearch/<research_slug>/research-bible.md
- .claude/Framework/DocContratos/DeepResearch/<research_slug>/research-bible.html
- .claude/Framework/DocContratos/DeepResearch/<research_slug>/research-meta.json
- .claude/Framework/DocContratos/DeepResearch/run-artifacts/deepresearch-<research_slug>.json
- .claude/Framework/DocContratos/DeepResearch/run-meta/deepresearch-<research_slug>.json
- .claude/Framework/DocContratos/DeepResearch/logs/
- .claude/MEMORY/memory-bank/

Quality gates:
- Cumplir DoD y validaciones del spec.

Stop conditions:
- Falta input critico o artefactos requeridos.
- La spec indica STOP o error A*.
