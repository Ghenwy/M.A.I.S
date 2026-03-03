# Research Anti-Patterns — MAIS+ v2.1

## AP-RES-001: Fuente > 18 meses sin fecha explicita
**Severity**: critical
**Description**: En tecnologia, una fuente de 2023 puede ser obsoleta en 2026. Citar sin fecha explicita hace imposible evaluar la vigencia de la informacion. Metodologias, versiones, y mejores practicas cambian rapidamente.
**Bad example**:
```
"According to the React documentation, useLayoutEffect should be used for..."
# Sin fecha, sin version de React, podria ser React 16 guidance
```
**Good example**:
```
"According to React 18 documentation (2024-09): useLayoutEffect should be used for..."
# O con nota: "Fuente de 2022, verificar si aplica a React 18+"
```
**Detection**: cualquier cita sin fecha en la referencia cuando el topico es tecnologico
**Action**: critical — marcar hallazgo con OUTDATED_RISK y buscar fuente mas reciente

## AP-RES-002: Afirmacion sin fuente citada
**Severity**: critical
**Description**: Afirmaciones sin fuente son opinion o memoria, no investigacion. En decision-making tecnico, afirmaciones no verificables pueden llevar a decisiones incorrectas.
**Bad example**:
```
"PostgreSQL is generally faster than MySQL for complex queries."
# Sin fuente, sin contexto, sin benchmark
```
**Good example**:
```
"In Percona's benchmark (2024, link: [url]) PostgreSQL outperformed MySQL by 23%
in complex JOIN scenarios with >1M rows. Note: results may vary by workload."
```
**Detection**: revision de research outputs buscando afirmaciones comparativas sin fuente
**Action**: critical — solicitar fuente o reclasificar como ASSUMPTION (con impacto explicito)

## AP-RES-003: URL generada/inventada no verificada
**Severity**: critical
**Description**: LLMs pueden generar URLs plausibles que no existen. Citar una URL que da 404 o que lleva a contenido diferente al citado destruye la credibilidad del research y puede llevar a conclusiones falsas.
**Bad example**:
```
Source: https://react.dev/learn/hooks-overview#useeffect-explained
# URL inventada que no existe en la documentacion real
```
**Good example**:
```
# Verificar con WebFetch antes de citar:
Source: https://react.dev/reference/react/useEffect
# Verificado: 200 OK, contiene informacion sobre useEffect
```
**Detection**: fetch de toda URL citada y verificar: 200 OK + contenido relevante presente
**Action**: critical — no citar URL sin verificar. Si la URL da 404, buscar alternativa o no citar.

## AP-RES-004: Solo una fuente para conclusion critica
**Severity**: major
**Description**: Una sola fuente puede estar equivocada, desactualizada, o tener sesgo. Para decisiones criticas (adoptar tecnologia, cambiar arquitectura), la evidencia requiere corroboracion.
**Bad example**:
```
Conclusion: "Use Redis for session storage"
Source: [1 blog post from 2022]
```
**Good example**:
```
Conclusion: "Use Redis for session storage"
Sources:
  [1] Redis documentation (2025): [url]
  [2] AWS session management guide (2024): [url]
  [3] Performance comparison Redis vs Memcached (2024): [url]
Confidence: HIGH (3 independent sources, consistent recommendation)
```
**Detection**: conclusions marcadas con solo 1 source_url
**Action**: major — buscar al menos 1 fuente adicional o reducir confidence a LOW

## AP-RES-005: Resumen sin citar contradicciones detectadas
**Severity**: major
**Description**: Omitir contradicciones entre fuentes da una imagen incorrectamente uniforme del estado del conocimiento. El que toma la decision necesita saber donde hay incertidumbre o debate.
**Bad example**:
```
Research Summary: "GraphQL is always better than REST for APIs"
# Hay fuentes que recomiendan REST para casos de uso simples, omitidas intencionalmente
```
**Good example**:
```
Research Summary: "GraphQL vs REST for APIs"
Consensus: GraphQL preferred for complex, multi-client scenarios (5/6 sources)
Contradiction detected: 2 sources recommend REST for simple CRUD APIs due to lower complexity
Conclusion: Depends on use case. Complex/multi-client -> GraphQL. Simple CRUD -> REST acceptable.
Confidence: MEDIUM (contradiction present, context-dependent)
```
**Detection**: revision de research outputs buscando palabras como "always", "never", "always better" sin mencionar contradicciones
**Action**: major — agregar seccion "Contradictions/Caveats" al research output

---
*MAIS+ Framework v2.1 | Research Anti-Patterns*
