# Playbook: Remote Workspace Setup - develop_2_server

## Context

> Host, port and username are placeholders. Real values live only in `.claude/settings.local.json` (gitignored) under `secrets.develop_2_server`.

**Server**: `develop_2_server` (Ubuntu 24.04 without graphical environment)
- **IP**: <SERVER_HOST_IP>
- **Puerto SSH**: <SSH_PORT>
- **Usuario**: <SSH_USERNAME>
- **Access**: VPN + SSH only (SSH key configured)
- **Privileges**: sudo su - available

**Objective**: Establish a productive workflow for remote development using Claude CLI + MAIS+ Framework.

---

## Current Status - develop2_server (VERIFIED 2026-02-24)

### Operating System
- **Hostname**: Develop-2
- **OS**: Ubuntu 24.04
- **Kernel**: 6.8.0-101-generic
- **Arquitectura**: x86_64

### Installed Software
- ✅ **Git 2.43.0**: Instalado y funcional
- ✅ **Claude CLI 2.1.44**: Instalado en `~/.local/bin/claude`
- ✅ **NVM**: Instalado con 3 versiones:
  - v14.21.3 (LTS Fermium, default)
  - v20.20.0 (LTS Iron)
  - v24.14.0 (Current, stable)
- ✅ **Node.js v20.20.0**: Configurado como default para MAIS+
- ✅ **npm 10.8.2**: Disponible (con v20.20.0)
- ✅ **SDKMAN**: Instalado (gestor de JVM)
- ✅ **SSH Key**: Configurada y funcional (sin password)

### Existing Directories
- ✅ `~/.claude/`: Directorio de configuración de Claude CLI
- ✅ `~/.claude.json`: Configuración de Claude CLI
- ✅ `~/.ssh/`: Claves SSH configuradas

### Created Directories
- ✅ `~/projects/`: Proyectos de desarrollo (creado)
- ✅ `~/projects/MAIS+`: Directorio para MAIS+ Framework (creado)
- ✅ `~/services/`: Servicios corriendo (creado)
- ✅ `~/logs/`: Logs de aplicaciones (creado)
- ✅ `~/temp/`: Archivos temporales (creado)

---

## Recommended Workflow

### Option 1: Claude CLI on Server (CURRENT)

**Flujo**:
```
Windows Local (VS Code + Git) --SSH--> Ubuntu Server (Claude CLI + Ejecución)
```

**Advantages**:
- Claude CLI runs on the server (without consuming local resources)
- Local VS Code for editing (all extensions)
- Server for execution, testing, deployments
- Synchronization via git

**Architecture**:
1. **Local**: VS Code edición + Git operations
2. **Remoto**: Claude CLI + ejecución + testing
3. **Sync**: Git push/pull para código

**Requirements**:
- VS Code with Remote-SSH
- MAIS+ Framework cloned on server
- Claude CLI configured on server

---

### Option 2: 100% Local Development (Hybrid)

**Flujo**:
```
Windows (VS Code + MAIS+ Framework + Claude CLI) --SSH--> Ubuntu (Ejecución solo)
```

**Advantages**:
- Everything runs locally
- No SSH connection dependency for development

**Disadvantages**:
- Higher local resource consumption

---

## Step-by-Step Setup

### Step 1: SSH Config (COMPLETED)

**Archivo**: `~/.ssh/config` (Windows)

```ssh
Host develop2
    HostName <SERVER_HOST_IP>
    Port <SSH_PORT>
    User <SSH_USERNAME>
    IdentityFile ~/.ssh/id_ed25519
    # Keepalive to avoid timeouts
    ServerAliveInterval 60
    ServerAliveCountMax 3
```

**Status**: **COMPLETED** - SSH key configured and functional

### Step 2: Prepare Server

**Connect to server**:
```bash
ssh develop2
# o
ssh -p <SSH_PORT> <SSH_USERNAME>@<SERVER_HOST_IP>
```

**Create directory structure**:
```bash
mkdir -p ~/projects ~/services ~/logs ~/temp
```

### Step 3: Configure Node.js v20 for MAIS+

**On server**:
```bash
# Load NVM
source ~/.nvm/nvm.sh

# Use Node.js v20 (LTS Iron - recommended for MAIS+)
nvm use 20

# Make v20 the default
nvm alias default 20

# Verify
node --version  # Should show: v20.20.0
npm --version   # Should show: 10.x.x
```

### Step 4: Synchronize MAIS+ Framework

**IMPORTANT**: Do NOT clone repository on the server

**Automatic synchronization script**:
```bash
# LOCAL: Use the official synchronization script
node .claude/core/scripts/remote-sync.js

# Available options:
node .claude/core/scripts/remote-sync.js --dry-run   # Preview
node .claude/core/scripts/remote-sync.js --verify    # Verify status
node .claude/core/scripts/remote-sync.js --help      # Help
```

**Workflow**:
1. Edit locally in `C:\Proyectos\Mais+Framework`
2. Run `node .claude/core/scripts/remote-sync.js` to synchronize
3. The server is updated automatically

**What the script does**:
- Copies all framework files from local to remote
- Excludes: `node_modules`, `.git`, and temporary directories
- Verifies SSH connection before synchronizing
- Confirms size and number of files transferred
- Validates Node.js on the server after copying

### Step 5: Use Claude CLI on Server

**Claude CLI is already installed and configured**:
- **Ubicación**: `~/.local/bin/claude`
- **Versión**: 2.1.44
- **Configuración**: `~/.claude.json`

**Run Claude CLI**:
```bash
# On the server
cd ~/projects/MAIS+
~/.local/bin/claude

# Or add to PATH temporarily
export PATH="$HOME/.local/bin:$PATH"
claude
```

**Configure .bashrc for automatic PATH**:
```bash
# On server
cat >> ~/.bashrc << 'EOF'

# NVM
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"

# Claude CLI
export PATH="$HOME/.local/bin:$PATH"

# Node.js v20 para MAIS+
nvm use 20 &>/dev/null || nvm use default
EOF

# Reload configuration
source ~/.bashrc
```

---

## Recommended Workflow

### Option 1A: Hybrid Development (Remote Claude CLI)

**Architecture**:
```
Windows Local                  Servidor Remoto
├─ VS Code (edición)      →    ├─ Claude CLI (ejecución)
├─ Git (commits)          →    ├─ MAIS+ Framework
└─ SSH (sincronización)   →    └─ Node.js + testing
```

**Typical process**:
```bash
# 1. LOCAL: Edit code in VS Code
# Archivo: C:\Proyectos\Mais+Framework\...

# 2. LOCAL: Commit and push
git add .
git commit -m "feat: new feature"
git push origin main

# 3. REMOTE: Synchronize if needed
ssh develop2 "cd ~/projects/MAIS+ && git pull origin main 2>/dev/null || echo 'Use git push desde local primero'"

# 4. REMOTE: Run Claude CLI (if installed)
ssh develop2 "cd ~/projects/MAIS+ && claude --version 2>/dev/null || echo 'Claude CLI disponible: 2.1.44'"

# 5. LOCAL: Pull changes if something was modified on server
git pull origin main
```

### Opción 1B: VS Code Remote-SSH + Claude CLI

**In local VS Code**:
1. Abrir Command Palette: `Ctrl+Shift+P`
2. Ejecutar: `Remote-SSH: Connect to Host`
3. Seleccionar: `develop2` (o escribir `<SSH_USERNAME>@<SERVER_HOST_IP>:<SSH_PORT>`)
4. Primera conexión: VS Code instalará servidor VS Code en remoto

**Extensions to install remotely**:
- ESLint
- Prettier
- GitLens
- Remote Development (ya instalado)

### Step 3: Directory Structure

**On remote server**:
```bash
/home/<SSH_USERNAME>/
├── projects/              # Proyectos de desarrollo
│   └── mais-framework/    # Clone del repo (opcional)
├── services/              # Servicios corriendo
├── logs/                  # Logs de aplicaciones
├── temp/                  # Archivos temporales
└── scripts/               # Scripts de mantenimiento
```

**Commands to prepare server**:
```bash
# Connect via SSH
ssh -p <SSH_PORT> <SSH_USERNAME>@<SERVER_HOST_IP>

# Update system
sudo apt update && sudo apt upgrade -y

# Install basic tools
sudo apt install -y build-essential git curl wget htop vim tmux

# Install Node.js (if needed)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Create directory structure
mkdir -p ~/projects ~/services ~/logs ~/temp ~/scripts
```

### Step 4: Daily Workflow

**Scenario 1: Local development + remote testing**

```bash
# 1. LOCAL: Develop with MAIS+ Framework
cd C:\Proyectos\Mais+Framework
# ... work locally with MAIS+ ...

# 2. LOCAL: Commit and push
git add .
git commit -m "feat: new feature"
git push origin feature/improvements

# 3. REMOTE: Pull and execute
ssh develop2 "cd ~/projects/MAIS+ && git pull origin feature/improvements"
# Execute necessary commands on the server
```

**Scenario 2: Direct remote editing**

```bash
# 1. LOCAL: Connect VS Code to server
# F1 -> "Remote-SSH: Connect to Host" -> develop2

# 2. REMOTE VS CODE: Open folder
# File -> Open Folder -> /home/<SSH_USERNAME>/projects/MAIS+

# 3. REMOTE VS CODE: Edit files directly
# Files are saved on the server

# 4. LOCAL: Commit from remote VS Code
# Git extension en VS Code remoto
```

### Step 5: Automatic Synchronization

**Option 1: Git-based (Recommended)**
```bash
# Script de sync: sync-to-remote.sh
#!/bin/bash
cd /c/Proyectos/Mais+Framework
git add -A
git commit -m "auto-sync: $(date +%Y-%m-%d_%H-%M-%S)"
git push origin feature/improvements

ssh develop2 "cd ~/projects/MAIS+ && ls -la"
```

**Option 2: rsync (For files without Git)**
```bash
# Copy local files to remote
rsync -avz --progress \
  -e "ssh -p <SSH_PORT>" \
  /c/Proyectos/Mais+Framework/ \
  <SSH_USERNAME>@<SERVER_HOST_IP>:~/projects/MAIS+/

# Exclude node_modules, .git, etc.
rsync -avz --progress \
  --exclude 'node_modules' \
  --exclude '.git' \
  --exclude '.claude/Framework' \
  -e "ssh -p <SSH_PORT>" \
  /c/Proyectos/Mais+Framework/ \
  <SSH_USERNAME>@<SERVER_HOST_IP>:~/projects/MAIS+/
```

---

## Integration with MAIS+ Framework

### Scenario 1: Local MAIS+, Remote Execution

**Use cases**:
- Code analysis: Local MAIS+
- API testing: Remote server
- Deployments: Remote server
- Debugging: Remote server with logs

**Adapted MAIS+ commands**:
```bash
# LOCAL: Generar PRD para feature en servidor
/mais_prd_gen
# Prompt: "Necesito desplegar microservicio en develop2 server"

# LOCAL: Crear plan de implementación
/mais_plan_creator
# Usar PRD generado

# LOCAL: Ejecutar (con scripts remotos)
/mais_executor
# Scripts pueden incluir comandos SSH:
# ssh develop2 "cd ~/projects && npm run deploy"
```

### Scenario 2: Remote MAIS+

**MAIS+ installation on server**:
```bash
# Connect to server
ssh develop2

# Clone repo
cd ~/projects
git clone https://github.com/Ghenwy/M.A.I.S.git mais-framework
cd mais-framework

# Initialize framework
# Note: Without Claude Code CLI, just use scripts directly
node .claude/core/scripts/setup/mcp-setup.js --install

# Execute commands directly
.claude/core/scripts/executor/launch-tui.sh
```

---

## Additional Tools

### 1. Tmux for Persistent Sessions

**On server**:
```bash
# Install tmux
sudo apt install tmux

# Create session
tmux new -s dev

# Attach to existing session
tmux attach -t dev

# List sessions
tmux ls
```

### 2. Supervisor for Services

**On server**:
```bash
# Install supervisor
sudo apt install supervisor

# Configure service
sudo vim /etc/supervisor/conf.d/mais-service.conf
```

```
[program:mais-service]
command=/usr/bin/node /home/<SSH_USERNAME>/projects/mais-framework/server.js
directory=/home/<SSH_USERNAME>/projects/mais-framework
user=<SSH_USERNAME>
autostart=true
autorestart=true
stderr_logfile=/var/log/mais/err.log
stdout_logfile=/var/log/mais/out.log
```

### 3. Remote Logs

**View logs in real time**:
```bash
ssh develop2 "tail -f ~/logs/app.log"

# O con VS Code Remote
# Abrir archivo de logs directamente en VS Code remoto
```

---

## Security Considerations

### 1. SSH Keys vs Password

**Recommended**: Use SSH keys
```bash
# Generate local key
ssh-keygen -t ed25519 -b 4096

# Copy to server
ssh-copy-id -i ~/.ssh/id_ed25519.pub -p <SSH_PORT> <SSH_USERNAME>@<SERVER_HOST_IP>

# Disable password authentication on server
sudo vim /etc/ssh/sshd_config
# PasswordAuthentication no
sudo systemctl restart sshd
```

### 2. VPN Requirement

**Ensure VPN is active**:
```bash
# Windows: Verify VPN connection
# Before connecting SSH, verify VPN is up

# Verification script (PowerShell)
$vpnHost = "<SERVER_HOST_IP>"
$test = Test-Connection $vpnHost -Count 1 -Quiet
if (-not $test) {
    Write-Error "VPN not connected!"
    exit 1
}
ssh -p <SSH_PORT> <SSH_USERNAME>@$vpnHost
```

---

## Immediate Action Plan

### Phase 1: Basic Setup (5 min)
- [ ] Configurar `~/.ssh/config` con entrada `develop2`
- [ ] Generar clave SSH y copiar al servidor
- [ ] Probar conexión: `ssh develop2`
- [ ] Instalar VS Code Server en remoto

### Phase 2: Server Preparation (10 min)
- [ ] Actualizar sistema (`apt update && upgrade`)
- [ ] Instalar Node.js (v20+)
- [ ] Crear estructura de directorios (`~/projects`, `~/logs`)
- [ ] Clonar repositorio MAIS+ Framework

### Phase 3: Workflow (5 min)
- [ ] Configurar git remoto en servidor
- [ ] Crear script de sync (`sync-to-remote.sh`)
- [ ] Probar flujo: local edit → git push → remote pull → test

### Phase 4: MAIS+ Integration (Optional)
- [ ] Decidir: MAIS+ local vs remoto
- [ ] Si remoto: Instalar dependencias en servidor
- [ ] Adaptar comandos MAIS+ para operaciones remotas

---

## Quick Reference Commands

```bash
# Connect to server
ssh develop2

# VS Code Remote
# F1 -> Remote-SSH: Connect to Host -> develop2

# Sync local to remote
cd /c/Proyectos/Mais+Framework
git push origin feature/improvements
ssh develop2 "cd ~/projects/MAIS+ && ls -la"

# Sync with rsync (without git)
rsync -avz --progress \
  --exclude 'node_modules' --exclude '.git' \
  -e "ssh -p <SSH_PORT>" \
  . <SSH_USERNAME>@<SERVER_HOST_IP>:~/projects/MAIS+/

# Execute remote command from local
ssh develop2 "cd ~/projects/MAIS+ && npm test"

# View remote logs
ssh develop2 "tail -f ~/logs/app.log"

# Monitor server (CPU, RAM, Disk)
node .claude/core/scripts/monitoring/remote-monitor.js          # Reporte único
node .claude/core/scripts/monitoring/remote-monitor.js --html    # HTML con gráficas
node .claude/core/scripts/monitoring/remote-monitor.js --watch 5 # Modo live (5s)
node .claude/core/scripts/monitoring/remote-monitor.js --json    # JSON output
```

---

## Server Monitoring

### Script: remote-monitor.js

**Ubicación**: `.claude/core/scripts/monitoring/remote-monitor.js`

**Monitored metrics**:
- **CPU**: Porcentaje de uso + alerta si > 80%
- **Memoria**: Total, usada, libre, porcentaje + alerta si > 85%
- **Disco**: Total, usado, disponible, porcentaje + alerta si > 90%
- **Load Average**: 1, 5, 15 minutos
- **Uptime**: Tiempo de actividad del servidor

**Usage modes**:

1. **Single report (terminal)**:
```bash
node .claude/core/scripts/monitoring/remote-monitor.js
```

2. **HTML report with charts**:
```bash
node .claude/core/scripts/monitoring/remote-monitor.js --html
```
Generates HTML at `.claude/Framework/temp/monitoring/remote-monitor.html` and opens in browser.

3. **Watch mode (continuous monitoring)**:
```bash
node .claude/core/scripts/monitoring/remote-monitor.js --watch 5
```
Updates every 5 seconds, keeps history of 20 data points, and refreshes HTML automatically.

4. **JSON output**:
```bash
node .claude/core/scripts/monitoring/remote-monitor.js --json
```

**Features**:
- SSH connection (uses credentials from settings.local.json)
- Visual progress bars in terminal
- Automatic alerts if thresholds are exceeded
- HTML charts with colors based on status (green/yellow/red)
- Metrics history in watch mode

**Alert thresholds**:
- CPU: 80%
- Memoria: 85%
- Disco: 90%

---

*Plan generated: 2026-02-24*
*MAIS+ Framework v10.3.2 - Remote Workspace Setup*
