---
name: mais_start
description: "Inicializa o comprueba la instalacion del framework MAIS+ (dependencias, directorios, memoria, settings, hooks). Solo manual: /mais_start [--check|--fix|--repair <componente>|--rag]."
argument-hint: "[--check | --fix | --repair <componente> | --rag]"
disable-model-invocation: true
---

# /mais_start

Ejecuta el inicializador con los argumentos recibidos y presenta su resultado. No hagas a mano nada de lo que el script ya hace.

```bash
node .claude/core/scripts/setup/mais-start.js $ARGUMENTS
```

Excepcion: `--wizard` y `--rag` sin `--rag-output` hacen preguntas por terminal. No los lances tu: da el comando al usuario para que lo ejecute en su terminal.

## Argumentos

| Argumento | Efecto |
|---|---|
| (ninguno) | Instalacion completa: repara lo que pueda, instala dependencias, crea directorios, memoria y settings, reconcilia hooks, valida |
| `--check` | Solo lectura: informa de lo que falta o esta roto. No instala, no crea, no notifica |
| `--fix` | Igual que la instalacion completa |
| `--repair <componente>` | Repara solo `npm`, `dirs`, `memory`, `settings`, `webos`, `cascade`, `hooks`, `root-files` o `all` |
| `--rag --rag-output <dir> --source <rutas>` | Solo la comprobacion o instalacion de MaisRag, sin preguntas |

## Resultado

El codigo de salida es el veredicto. Un codigo distinto de 0 no es un fallo de la herramienta: es el estado.

| Salida | Estado | Significa |
|---|---|---|
| 0 | READY | Sin errores ni avisos |
| 1 | DEGRADED | Solo avisos: el framework funciona |
| 2 | BLOCKED | Hay errores (salud >= 50) |
| 3 | FAILED | Hay errores (salud < 50), o falta Node >= 18 o npm |

Devuelve al usuario: estado, puntuacion, y cada linea `[ERROR]` y `[WARN]` tal cual, con el arreglo que el propio script propone. Si el estado es BLOCKED o FAILED tras una instalacion completa, no lo des por inicializado.

Referencia (pasos, componentes, codigos `START-*`, problemas frecuentes): `.claude/core/scripts/setup/README.md`.
