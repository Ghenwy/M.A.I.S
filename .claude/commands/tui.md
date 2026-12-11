---
name: tui
description: "Abre el panel TUI que sigue en vivo el avance de /mais_executor (progress_executor.json). Solo manual: /tui [project_id]."
argument-hint: "[project_id]"
disable-model-invocation: true
---

# /tui

Abre el panel en una ventana de terminal nueva. El panel lee `.claude/Framework/commands/mais_executor/progress_executor.json` (o el de `<project_id>` si se indica) cada 500 ms; sin ese fichero no hay nada que mostrar.

1. Comprueba que hay progreso que seguir:

```bash
node .claude/core/scripts/script_executor/progress-init.js --status --output json
```

Si no existe, dilo y para: el panel se abre cuando `/mais_executor` ha empezado.

2. Lanza el panel segun el sistema:

```bash
# Linux, macOS, WSL
bash .claude/core/scripts/executor/launch-tui.sh
```

```powershell
# Windows
powershell -File .claude\core\scripts\executor\launch-tui.ps1
```

3. Si el lanzador termina con `No suitable terminal emulator found` (sesion remota, contenedor, sin escritorio), no hay ventana que abrir y el panel no puede dibujarse dentro de esta conversacion. Da al usuario el comando para su propia terminal:

```bash
node .claude/core/scripts/executor/tui-dashboard.js --inline
```

Con `<project_id>`: anade `--project=<project_id>` a ese comando. Teclas dentro del panel: `q` salir, `p` pausar, `h` ayuda.

Di que has hecho: ventana abierta, o comando entregado y por que.
