# Test Suite — Auditoria existente

**Modo**: Plan Mode
**Aplicacion**: Proyectos con tests heredados

Audita una suite de tests existente para detectar redundancias, duplicaciones de cobertura,
tests sin assertions significativas y over-atomizacion de sub-comportamientos.

Produccion: mapa before/after de tests originales vs propuesta reestructurada,
agrupando sub-comportamientos por boundary funcional con Three Ways coverage.

No escribe codigo. Genera plan quirurgico con accion explicita por cada test.

**Output**: lista de issues + estructura nueva + tests a eliminar/merge/reescribir.