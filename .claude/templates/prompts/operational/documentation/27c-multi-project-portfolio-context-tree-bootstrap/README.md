# Multi-Project Portfolio Context Tree Bootstrap (27C)

**Modo**: Plan + Edit
**Aplicacion**: Directorio padre conteniendo N proyectos con o sin contexto individual

Descubre todos los proyectos en un directorio padre, detecta sistemas de contexto
IA existentes (27B, MAIS+, Cursor, Windsurf, Aider, Continue.dev, Cline),
y genera una capa de orquestacion portfolio que los conecta todos.
Modelo de tres capas: L0 (global config) -> L1 (portfolio) -> L2 (proyecto).
Tres reads llevan de cero contexto a cualquier archivo en cualquier proyecto.

**Output**: portfolio CLAUDE.md + portfolio_context_tree.json + 5 componentes
RAG en .portfolio-context/ (registry, bridge, router, detector, validator) +
sync script con staleness detection + 12+ tests + 6 passes de validacion +
actualizacion global config (~/.claude/CLAUDE.md).

**Diferencia clave vs 27B**: scope multi-proyecto (no single-project),
nodos = proyectos (no archivos), analisis inter-proyecto, deteccion 7+ sistemas
IA, sync protocol con staleness, namespace separado (.portfolio-context/).
El portfolio es ROUTER: nunca duplica contenido de proyectos individuales.
