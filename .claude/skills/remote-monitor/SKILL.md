---
name: remote-monitor
description: Monitoriza el servidor develop2 en tiempo real. Triggers: "/remote-monitor", "remote monitor", "monitor remoto"
---

## IA-First Contract

| Aspecto | Valor |
|---------|-------|
| **Inputs** | target server (develop2), mode (watch / snapshot), interval (default: 30s) |
| **Outputs** | Real-time metrics (CPU, RAM, Disk, Swap, Load Average), HTML dashboard with auto-refresh |
| **Quality Gates** | SMOKE |
| **Error Codes** | RM-SSH-FAIL: SSH connection failed / RM-METRICS-TIMEOUT: metrics collection timed out / RM-SERVER-UNREACHABLE: target server not reachable |

# remote-monitor - Monitorización de Servidor Remoto

Monitoriza el servidor develop2 con métricas en tiempo real: CPU, RAM, Disk, Swap, Load Average.

## Triggers
- `/remote-monitor`
- "remote monitor"
- "monitor remoto"
- "monitorización remota"

## Qué hace

Inicia el monitor en modo watch (comportamiento por defecto):
- Métricas cada 30 segundos
- HTML dashboard con auto-refresh
- Historial de max/min values
- Alertas visuales para umbrales críticos

## Métricas Monitorizadas

- **CPU**: Uso de procesador (%)
- **Memory**: RAM usada/total/available
- **Swap**: Memoria swap usada/total
- **Disk**: Espacio en disco (/)
- **Load Average**: Carga a 1, 5, 15 min
- **Uptime**: Tiempo de actividad del servidor

## Ejecución

```bash
node .claude/core/scripts/monitoring/remote-monitor.js --watch
```

## Opciones

- `--watch [segundos]`: Modo watch con auto-refresh (default: 30s)
- `--html`: Genera HTML estático (una sola vez)
- `--json`: Output en JSON format
- `--once`: Reporte único en terminal
- `--help`: Muestra ayuda

## Ubicaciones

- **Script**: `.claude/core/scripts/monitoring/remote-monitor.js`
- **HTML output**: `.claude/Framework/monitoring/remote-monitor.html`
- **Historial**: `.claude/core/scripts/monitoring/dataBase/remote-monitor-history.json`

## Configuración

El script lee desde `settings.local.json` (gitignored):
- Host: {{secrets.remote_server.host}} (configurado en settings.local.json)
- Usuario: {{secrets.remote_server.user}} (configurado en settings.local.json)
- SSH Key: {{secrets.remote_server.ssh_key}} (configurado en settings.local.json)
- Umbrales: CPU > 80%, Memory > 85%, Disk > 90%

## Dashboard HTML

El dashboard incluye:
- Fondo MAIS+ (maiswp.jpeg)
- 4 cards en grid: CPU, RAM, Disk, Swap
- Card de System: Load Average + Uptime
- Historial session max/min para cada métrica
- Auto-refresh cada 30s
- Colores MAIS+ Brandbook (navy, blue, green, sky, lime)

---

*MAIS+ Framework v10.3.2*
