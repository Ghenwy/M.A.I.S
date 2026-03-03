# Project Context Tree Bootstrap v2 -- Full Project (27B)

**Modo**: Plan + Edit
**Aplicacion**: Cualquier proyecto con o sin sistema de contexto previo

Analiza el proyecto COMPLETO desde la raiz (no solo un subdirectorio),
aplica IGNORE_PATTERNS explicitos, detecta tipo de proyecto y sistema
existente, genera cascade + Context Tree JSON + 5 scripts de infraestructura
RAG + suite de tests >= 15 validados en entorno real.

**Output**: cascade completo implementado, Context Tree JSON validado,
scripts cross-platform, infraestructura RAG (module registry + bridge +
keyword router + scenario detector + validator), tests pasando,
cascade-validator.js con exit 0 como prueba final.

**Diferencia clave vs 27**: scope full-project (no solo framework),
IGNORE_PATTERNS, deteccion proyecto existente, 5 componentes RAG,
suite de tests obligatoria, 6 passes de validacion.
