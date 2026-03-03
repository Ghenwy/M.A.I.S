# Domain Pack: Research — MAIS+ v2.1

## Source Validation Protocol
- Fuente primaria preferida: documentacion oficial, papers, RFC, spec oficial
- Fuente secundaria aceptable: blogs de autores reconocidos del proyecto, tech leads verificados
- Fuente rechazada: fuentes anonimas, blogs sin fecha, tutoriales sin autor verificable
- NUNCA inventar/generar URLs (AP-RES-003 critical)

## Date Awareness (CRITICO)
- Fecha actual: verificar al inicio de cada sesion de investigacion
- Fuentes >18 meses: marcar con fecha explicita + advertencia de posible desactualizacion (AP-RES-001 critical)
- Metodologias obsoletas: no recomendar approaches con >18 meses sin mencion de alternativas actuales
- Ejemplo: npm audit vulnerabilities de 2023 pueden estar resueltas en 2026

## Cross-Reference Requirement
- Conclusiones criticas: minimo 2 fuentes independientes (AP-RES-004 major)
- Contradicciones entre fuentes: reportar explicitamente, no omitir (AP-RES-005 major)
- Si solo existe 1 fuente: declarar limitacion con confidence score reducido

## Confidence Scoring
- HIGH (>85%): multiple fuentes oficiales, recientes, concordantes
- MEDIUM (60-85%): fuente oficial unica o multiples no-oficiales concordantes
- LOW (<60%): fuente unica no-oficial, desactualizada o contradictoria
- DECLARAR confidence en toda conclusion de investigacion

## Research Methodology
1. Definir query especifica con fecha de busqueda
2. Buscar en fuentes primarias primero (docs oficiales, GitHub releases)
3. Cross-reference con 1+ fuente adicional para conclusiones criticas
4. Identificar contradicciones y reportarlas
5. Fecha-stampar todos los hallazgos
6. Generar resumen con confidence score por conclusion

## Output Format de Investigacion
- Cada hallazgo: {claim, source_url, source_date, confidence, contradictions_found}
- Summary: {query, date, conclusions[], gaps_identified[], confidence_avg}
- NUNCA afirmar sin fuente citada (AP-RES-002 critical)
- NUNCA resumir omitiendo contradicciones detectadas

## WebSearch/WebFetch Usage (mais_researcher)
- WebSearch: para descubrimiento inicial de fuentes
- WebFetch: para leer contenido completo de paginas identificadas
- Verificar URL real antes de citar (no asumir que existe)
- Reportar si URL devuelve 404 o contenido irrelevante

---
*MAIS+ Framework v2.1 | Domain Pack: Research*
