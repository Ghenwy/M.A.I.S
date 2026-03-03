# Project Context Tree Bootstrap v3

**Modo**: Plan + Edit
**Aplicacion**: Cualquier proyecto con o sin sistema de contexto IA previo

Analiza un proyecto completo, aplica IGNORE_PATTERNS, detecta sistemas IA
existentes (EXTEND, no replace), y genera cascade CLAUDE.md multinivel +
Context Tree JSON + scripts de generacion cross-platform (Bash + PowerShell).
Variante lightweight: sin RAG infrastructure ni test suite runner.
Para version completa con RAG y tests, usar prompt 27B.

**Output**: cascade completo implementado, Context Tree JSON validado,
scripts cross-platform, 6 passes de validacion con EVIDENCE RULE +
CORRECTION PROTOCOL. 10 navigation queries con evidencia.

**Diferencia vs 27B**: sin 5 componentes RAG, sin test suite ejecutable.
Ideal para proyectos pequenos-medianos o setup rapido. Mismo rigor de
validacion y anti-hallucinacion que 27B y 27C.
