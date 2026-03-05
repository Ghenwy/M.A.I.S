---
name: remote-sync
description: Sincroniza el framework MAIS+ local con el servidor develop2. Triggers: "/remote-sync" o "actualiza remoto"
---

# remote-sync - Sincronización con Servidor Remoto

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | Optional: --dry-run, --verify, --help |
| **Outputs** | Sync status, file count, remote path confirmation |
| **Quality Gates** | SSH connection verified, rsync exit code 0 |
| **Error Codes** | RSYNC-001 (connection failed), RSYNC-002 (permission denied), RSYNC-003 (partial transfer) |

Sincroniza el framework MAIS+ local con el servidor develop2.

## Triggers
- `/remote-sync`
- "actualiza remoto"

## Qué hace

Copia todos los archivos del framework local al servidor remoto develop2, excluyendo:
- node_modules
- .git
- Directorios temporales de .claude/Framework

## Configuración

El script lee automáticamente la configuración desde `.claude/settings.local.json`:
- Host: develop_2_server
- Ruta remota: ~/projects/MAIS+

## Ejecución

```bash
node .claude/core/scripts/remote-sync.js
```

## Opciones

- `--dry-run`: Vista previa sin copiar
- `--verify`: Verificar estado remoto actual
- `--help`: Mostrar ayuda

## Flujo

1. Verifica conexión SSH
2. Copia archivos excluyendo temporales
3. Confirma tamaño y número de archivos
4. Valida Node.js en servidor

---

*MAIS+ Framework v10.3.2*
