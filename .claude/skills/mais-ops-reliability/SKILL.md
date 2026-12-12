---
name: mais-ops-reliability
description: "Decision de fiabilidad OK, AT_RISK o CRITICAL para una release o un incidente: ejecuta las puertas del repo (release-gate, framework-health), exige evidencia de vuelta atras, clasifica la gravedad y elige el runbook. Usar antes de publicar o al gestionar un incidente."
argument-hint: "release | incident <descripcion>"
---

# Ops Reliability

Dos modos. Los dos terminan en una decision con evidencia de comandos. Se ejecuta en la conversacion principal.

## Contrato

| | |
|---|---|
| Entrada | `release` o `incident <descripcion>` |
| Salida | Decision `OK`, `AT_RISK` o `CRITICAL` en el chat, con el comando, el codigo de salida y las lineas utiles de cada comprobacion |
| No hace | Desplegar, revertir, tocar produccion. Eso lo decide y lo ejecuta una persona |

Regla: una cifra de disponibilidad, latencia o presupuesto de error solo aparece si sale de una medicion. Sin telemetria, se escribe `NOT MEASURED`. Este repositorio no tiene servicio desplegado ni metricas de produccion.

## release

1. Puertas del framework:

   ```bash
   node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict
   node .claude/core/scripts/hardening/release-gate.js --profile production --output json --strict --no-write
   ```

   Codigo de salida distinto de 0 en cualquiera de las dos = `CRITICAL`. `--no-write` evita sobrescribir la certificacion; quitalo solo en la release real.

2. Para el pipeline completo de calidad (lint, tipos, tests, e2e, dependencias, secretos), `/mais-prod-ready`. No lo repitas aqui: usa su veredicto.

3. Vuelta atras. Tiene que existir y haberse probado:
   - Que se revierte (commit, tag o version anterior) y con que comando.
   - Si hay cambios de datos o de formato de ficheros, como se deshacen.
   - Evidencia de que el paso se ha ejecutado alguna vez (salida de comando o enlace). Sin evidencia = `AT_RISK`.

4. Decision:

   | Condicion | Decision |
   |---|---|
   | Falla una puerta, o no hay forma de volver atras | `CRITICAL` |
   | Puertas en verde pero la vuelta atras no esta probada, o `/mais-prod-ready` devuelve `INCOMPLETE` | `AT_RISK` |
   | Puertas en verde, vuelta atras probada, `/mais-prod-ready` en `PROD_READY` | `OK` |

## incident

1. Gravedad, con el trio del repo (`rules.md`): prioridad P0-P3, severidad CRITICAL-LOW, horizonte NOW-LATER. P0 = perdida de datos, credencial expuesta o servicio caido.
2. Runbook: mira `docs/runbooks/RUNBOOK-INDEX.md` y sigue el que aplique (`test-failure-triage.md`, `security-incident.md`, `memory-leak-debug.md`). Las plantillas de `.claude/Framework/runbooks/` son genericas y no estan verificadas contra ningun entorno: sirven de guia, no de procedimiento probado.
3. Linea de tiempo: anota cada accion con hora, comando y resultado mientras ocurre. Sin valores de credenciales (SEC-TOKEN-001).
4. Contener antes que arreglar: primero lo que detiene el dano (revocar, revertir, desactivar), despues la causa raiz con `/mais_analyst_debug`.
5. Cierre: causa raiz, que lo habria detectado antes y la entrada de `CHANGELOG.md` si el arreglo cambia algo visible. Si no hay runbook para este caso, proponlo con la estructura de `rules/playbooks.md` (pasos STEP-NNN con verificacion y on_failure).

## SLO y presupuesto de error

Solo para proyectos con telemetria. Formulas:

- Presupuesto de error = 1 - objetivo de SLO (99.9 % deja 0.1 %: unos 43 minutos en 30 dias).
- Consumo = errores medidos / errores permitidos en la ventana.

Los datos salen del sistema de metricas del proyecto. Si no los hay, `NOT MEASURED` y la decision se toma con las puertas y la vuelta atras.
