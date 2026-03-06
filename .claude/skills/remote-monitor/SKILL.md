---
name: remote-monitor
description: Monitoriza el servidor develop2 en tiempo real. Triggers: "/remote-monitor", "remote monitor", "monitor remoto"
---

## IA-First Contract

| Aspect | Value |
|---------|-------|
| **Inputs** | target server (develop2), mode (watch / snapshot), interval (default: 30s) |
| **Outputs** | Real-time metrics (CPU, RAM, Disk, Swap, Load Average), HTML dashboard with auto-refresh |
| **Quality Gates** | SMOKE |
| **Error Codes** | RM-SSH-FAIL: SSH connection failed / RM-METRICS-TIMEOUT: metrics collection timed out / RM-SERVER-UNREACHABLE: target server not reachable |

# remote-monitor - Remote Server Monitoring

Monitors the develop2 server with real-time metrics: CPU, RAM, Disk, Swap, Load Average.

## Triggers
- `/remote-monitor`
- "remote monitor"
- "monitor remoto"
- "monitorización remota"

## What it does

Starts the monitor in watch mode (default behavior):
- Metrics every 30 seconds
- HTML dashboard with auto-refresh
- Max/min value history
- Visual alerts for critical thresholds

## Monitored Metrics

- **CPU**: Processor usage (%)
- **Memory**: RAM used/total/available
- **Swap**: Swap memory used/total
- **Disk**: Disk space (/)
- **Load Average**: Load at 1, 5, 15 min
- **Uptime**: Server uptime

## Execution

```bash
node .claude/core/scripts/monitoring/remote-monitor.js --watch
```

## Options

- `--watch [seconds]`: Watch mode with auto-refresh (default: 30s)
- `--html`: Generates static HTML (single run)
- `--json`: Output in JSON format
- `--once`: Single report in terminal
- `--help`: Show help

## Locations

- **Script**: `.claude/core/scripts/monitoring/remote-monitor.js`
- **HTML output**: `.claude/Framework/monitoring/remote-monitor.html`
- **History**: `.claude/core/scripts/monitoring/dataBase/remote-monitor-history.json`

## Configuration

The script reads from `settings.local.json` (gitignored):
- Host: {{secrets.remote_server.host}} (configured in settings.local.json)
- User: {{secrets.remote_server.user}} (configured in settings.local.json)
- SSH Key: {{secrets.remote_server.ssh_key}} (configured in settings.local.json)
- Thresholds: CPU > 80%, Memory > 85%, Disk > 90%

## HTML Dashboard

The dashboard includes:
- MAIS+ background (maiswp.jpeg)
- 4 cards in grid: CPU, RAM, Disk, Swap
- System card: Load Average + Uptime
- Session max/min history for each metric
- Auto-refresh every 30s
- MAIS+ Brandbook colors (navy, blue, green, sky, lime)

---

*MAIS+ Framework v10.3.2*
