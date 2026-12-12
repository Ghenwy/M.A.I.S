# Plantilla del informe

Guardar en `.claude/Framework/reports/quality-pipeline/<YYYYMMDD-HHmm>-PROD-READY-REPORT.md`.
Rellena solo con salidas reales. Una celda sin dato medido se deja como `NOT_RUN`.

```markdown
# PROD-READY REPORT

| Campo | Valor |
|-------|-------|
| Proyecto | <nombre> |
| Objetivo | <ruta> |
| Commit | <git rev-parse --short HEAD> |
| Fecha | <ISO 8601> |
| Alcance | <PoC, MVP, MVP+, Production o Enterprise> |

## Veredicto

<PROD_READY, NOT_READY o INCOMPLETE> : <motivo en una frase>

## Fases

| Fase | Comando | Directorio | Salida | Resultado |
|------|---------|-----------|--------|-----------|
| F1 Lint | <comando> | <cwd> | <codigo de salida y linea util> | PASS, FAIL o NOT_RUN |

## Fallos

Por cada fase FAIL: comando, 5 a 20 lineas de la salida y fichero:linea si lo hay.

## No ejecutado

Por cada fase NOT_RUN o PARTIAL: que puerta la exigia y por que no se pudo ejecutar.

## Siguiente paso

<por ejemplo: /mais_analyst_debug <ruta>>
```
