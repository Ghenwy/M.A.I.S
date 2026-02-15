# PREFLIGHT MANDATTORY ACTIONS FOR ALL AGENTS AND COMMANDS

## cleanCode Rules
Read, apply and follow the cleanCode Rules from @.claude/core/cleanCode/general.yaml

## Memory Rules
Full read of , `.claude/Memory/frameworkMemory.json`
`.claude/Memory/maisMemory.json`

## Non-negotiable rules
- ASCII only in all outputs
- Temp files MUST go to `.claude/Framework/temp/agents/` - never in root or scattered
- Do not claim runs you did not execute. If not run, emit RUNNABILITY_GAP
- Do not modify .claude/agents/* or .claude/commands/* unless user asks
- When using Bash for search, prefer rg over grep

## PROJECT_CONTEXT & EXECUTION_SEED
Calcular (foreground):
- project_name: package.json.name -> pom.xml artifactId/name -> carpeta raiz
Imprimir bloque: project_name

When all steps done, print:
"`Validations Completed`
**Mais+ Agent Starting...**"