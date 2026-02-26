# Test Suite — Creacion desde cero

**Modo**: Plan Mode
**Aplicacion**: Proyectos sin cobertura de tests

Disena una suite completa partiendo de cero. Infiere stack, framework y convenciones
desde el codigo existente sin asumir tecnologias previas.

Aplica Three Ways por boundary funcional: happy / crappy / rainy path.
Un test por boundary, no por elemento UI. Cero tests sin assertion relevante.

**Output**: mapa de boundaries funcionales, suite propuesta con agrupaciones
y path de implementacion justificado con confidence score 1-10.