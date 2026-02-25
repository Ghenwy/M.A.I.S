# Playbook: Configuración de Workspace Remoto - develop_2_server

## Contexto

**Servidor**: `develop_2_server` (Ubuntu 24.04 sin entorno gráfico)
- **IP**: <SERVER_HOST_IP>
- **Puerto SSH**: <SSH_PORT>
- **Usuario**: eco-user
- **Acceso**: Solo VPN + SSH (SSH key configurada)
- **Privilegios**: sudo su - disponible

**Objetivo**: Establecer un flujo de trabajo productivo para desarrollo remoto usando Claude CLI + MAIS+ Framework.

---

## Estado Actual - develop2_server (VERIFICADO 2026-02-24)

### Sistema Operativo
- **Hostname**: Develop-2
- **OS**: Ubuntu 24.04
- **Kernel**: 6.8.0-101-generic
- **Arquitectura**: x86_64

### Software Instalado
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

### Directorios Existentes
- ✅ `~/.claude/`: Directorio de configuración de Claude CLI
- ✅ `~/.claude.json`: Configuración de Claude CLI
- ✅ `~/.ssh/`: Claves SSH configuradas

### Directorios Creados
- ✅ `~/projects/`: Proyectos de desarrollo (creado)
- ✅ `~/projects/MAIS+`: Directorio para MAIS+ Framework (creado)
- ✅ `~/services/`: Servicios corriendo (creado)
- ✅ `~/logs/`: Logs de aplicaciones (creado)
- ✅ `~/temp/`: Archivos temporales (creado)

---

## Flujo de Trabajo Recomendado

### Opción 1: Claude CLI en Servidor (ACTUAL)

**Flujo**:
```
Windows Local (VS Code + Git) --SSH--> Ubuntu Server (Claude CLI + Ejecución)
```

**Ventajas**:
- Claude CLI corre en el servidor (sin consumir recursos locales)
- VS Code local para edición (todas las extensiones)
- Servidor para ejecución, testing, despliegues
- Sincronización vía git

**Arquitectura**:
1. **Local**: VS Code edición + Git operations
2. **Remoto**: Claude CLI + ejecución + testing
3. **Sync**: Git push/pull para código

**Requisitos**:
- VS Code con Remote-SSH
- MAIS+ Framework clonado en servidor
- Claude CLI configurado en servidor

---

### Opción 2: Desarrollo 100% Local (Híbrido)

**Flujo**:
```
Windows (VS Code + MAIS+ Framework + Claude CLI) --SSH--> Ubuntu (Ejecución solo)
```

**Ventajas**:
- Todo corre localmente
- Sin dependencia de conexión SSH para desarrollo

**Desventajas**:
- Mayor consumo de recursos locales

---

## Configuración Paso a Paso

### Paso 1: SSH Config (COMPLETADO ✅)

**Archivo**: `~/.ssh/config` (Windows)

```ssh
Host develop2
    HostName <SERVER_HOST_IP>
    Port <SSH_PORT>
    User eco-user
    IdentityFile ~/.ssh/id_ed25519
    # Keepalive para evitar timeouts
    ServerAliveInterval 60
    ServerAliveCountMax 3
```

**Estado**: ✅ **COMPLETADO** - SSH key configurada y funcional

### Paso 2: Preparar Servidor

**Conectarse al servidor**:
```bash
ssh develop2
# o
ssh -p <SSH_PORT> eco-user@<SERVER_HOST_IP>
```

**Crear estructura de directorios**:
```bash
mkdir -p ~/projects ~/services ~/logs ~/temp
```

### Paso 3: Configurar Node.js v20 para MAIS+

**En servidor**:
```bash
# Cargar NVM
source ~/.nvm/nvm.sh

# Usar Node.js v20 (LTS Iron - recomendado para MAIS+)
nvm use 20

# Hacer v20 el default
nvm alias default 20

# Verificar
node --version  # Debe mostrar: v20.20.0
npm --version   # Debe mostrar: 10.x.x
```

### Paso 4: Sincronizar MAIS+ Framework

⚠️ **IMPORTANTE**: NO clonar repositorio en el servidor

**Script de sincronización automática**:
```bash
# LOCAL: Usar el script oficial de sincronización
node .claude/core/scripts/remote-sync.js

# Opciones disponibles:
node .claude/core/scripts/remote-sync.js --dry-run   # Vista previa
node .claude/core/scripts/remote-sync.js --verify    # Verificar estado
node .claude/core/scripts/remote-sync.js --help      # Ayuda
```

**Flujo de trabajo**:
1. Editar localmente en `C:\Proyectos\Mais+Framework`
2. Ejecutar `node .claude/core/scripts/remote-sync.js` para sincronizar
3. El servidor queda actualizado automáticamente

**Qué hace el script**:
- Copia todos los archivos del framework local al remoto
- Excluye: `node_modules`, `.git`, y directorios temporales
- Verifica conexión SSH antes de sincronizar
- Confirma tamaño y número de archivos transferidos
- Valida Node.js en el servidor después de copiar

### Paso 5: Usar Claude CLI en Servidor

**Claude CLI ya está instalado y configurado**:
- **Ubicación**: `~/.local/bin/claude`
- **Versión**: 2.1.44
- **Configuración**: `~/.claude.json`

**Ejecutar Claude CLI**:
```bash
# En el servidor
cd ~/projects/MAIS+
~/.local/bin/claude

# O agregar al PATH temporalmente
export PATH="$HOME/.local/bin:$PATH"
claude
```

**Configurar .bashrc para PATH automático**:
```bash
# En servidor
cat >> ~/.bashrc << 'EOF'

# NVM
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"

# Claude CLI
export PATH="$HOME/.local/bin:$PATH"

# Node.js v20 para MAIS+
nvm use 20 &>/dev/null || nvm use default
EOF

# Recargar configuración
source ~/.bashrc
```

---

## Flujo de Trabajo Recomendado

### Opción 1A: Desarrollo Híbrido (Claude CLI Remoto)

**Arquitectura**:
```
Windows Local                  Servidor Remoto
├─ VS Code (edición)      →    ├─ Claude CLI (ejecución)
├─ Git (commits)          →    ├─ MAIS+ Framework
└─ SSH (sincronización)   →    └─ Node.js + testing
```

**Proceso típico**:
```bash
# 1. LOCAL: Editar código en VS Code
# Archivo: C:\Proyectos\Mais+Framework\...

# 2. LOCAL: Commit y push
git add .
git commit -m "feat: new feature"
git push origin main

# 3. REMOTO: Sincronizar si es necesario
ssh develop2 "cd ~/projects/MAIS+ && git pull origin main 2>/dev/null || echo 'Use git push desde local primero'"

# 4. REMOTO: Ejecutar Claude CLI (si está instalado)
ssh develop2 "cd ~/projects/MAIS+ && claude --version 2>/dev/null || echo 'Claude CLI disponible: 2.1.44'"

# 5. LOCAL: Pull de cambios si se modificó algo en servidor
git pull origin main
```

### Opción 1B: VS Code Remote-SSH + Claude CLI

**En VS Code local**:
1. Abrir Command Palette: `Ctrl+Shift+P`
2. Ejecutar: `Remote-SSH: Connect to Host`
3. Seleccionar: `develop2` (o escribir `eco-user@<SERVER_HOST_IP>:<SSH_PORT>`)
4. Primera conexión: VS Code instalará servidor VS Code en remoto

**Extensiones a instalar remotamente**:
- ESLint
- Prettier
- GitLens
- Remote Development (ya instalado)

### Paso 3: Estructura de Directorios

**En servidor remoto**:
```bash
/home/eco-user/
├── projects/              # Proyectos de desarrollo
│   └── mais-framework/    # Clone del repo (opcional)
├── services/              # Servicios corriendo
├── logs/                  # Logs de aplicaciones
├── temp/                  # Archivos temporales
└── scripts/               # Scripts de mantenimiento
```

**Comandos para preparar servidor**:
```bash
# Conectarse via SSH
ssh -p <SSH_PORT> eco-user@<SERVER_HOST_IP>

# Actualizar sistema
sudo apt update && sudo apt upgrade -y

# Instalar herramientas básicas
sudo apt install -y build-essential git curl wget htop vim tmux

# Instalar Node.js (si es necesario)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Crear estructura de directorios
mkdir -p ~/projects ~/services ~/logs ~/temp ~/scripts
```

### Paso 4: Flujo de Trabajo Diario

**Escenario 1: Desarrollo local + testing remoto**

```bash
# 1. LOCAL: Desarrollar con MAIS+ Framework
cd C:\Proyectos\Mais+Framework
# ... trabajar localmente con MAIS+ ...

# 2. LOCAL: Commit y push
git add .
git commit -m "feat: new feature"
git push origin feature/improvements

# 3. REMOTO: Pull y ejecutar
ssh develop2 "cd ~/projects/MAIS+ && git pull origin feature/improvements"
# Ejecutar comandos necesarios en el servidor
```

**Escenario 2: Edición directa en remoto**

```bash
# 1. LOCAL: Conectar VS Code a servidor
# F1 -> "Remote-SSH: Connect to Host" -> develop2

# 2. VS CODE REMOTO: Abrir carpeta
# File -> Open Folder -> /home/eco-user/projects/MAIS+

# 3. VS CODE REMOTO: Editar archivos directamente
# Los archivos se guardan en el servidor

# 4. LOCAL: Commit desde VS Code remoto
# Git extension en VS Code remoto
```

### Paso 5: Sincronización Automática

**Opción 1: Git-based (Recomendado)**
```bash
# Script de sync: sync-to-remote.sh
#!/bin/bash
cd /c/Proyectos/Mais+Framework
git add -A
git commit -m "auto-sync: $(date +%Y-%m-%d_%H-%M-%S)"
git push origin feature/improvements

ssh develop2 "cd ~/projects/MAIS+ && ls -la"
```

**Opción 2: rsync (Para archivos sin Git)**
```bash
# Copiar archivos locales a remoto
rsync -avz --progress \
  -e "ssh -p <SSH_PORT>" \
  /c/Proyectos/Mais+Framework/ \
  eco-user@<SERVER_HOST_IP>:~/projects/MAIS+/

# Excluir node_modules, .git, etc.
rsync -avz --progress \
  --exclude 'node_modules' \
  --exclude '.git' \
  --exclude '.claude/Framework' \
  -e "ssh -p <SSH_PORT>" \
  /c/Proyectos/Mais+Framework/ \
  eco-user@<SERVER_HOST_IP>:~/projects/MAIS+/
```

---

## Integración con MAIS+ Framework

### Escenario 1: MAIS+ Local, Ejecución Remota

**Casos de uso**:
- Análisis de código: MAIS+ local
- Testing de APIs: Servidor remoto
- Despliegues: Servidor remoto
- Debugging: Servidor remoto con logs

**Comandos MAIS+ adaptados**:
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

### Escenario 2: MAIS+ Remoto

**Instalación de MAIS+ en servidor**:
```bash
# Conectarse al servidor
ssh develop2

# Clonar repo
cd ~/projects
git clone https://github.com/Ghenwy/M.A.I.S.git mais-framework
cd mais-framework

# Inicializar framework
# Nota: Sin Claude Code CLI, solo usar scripts directamente
node .claude/core/scripts/setup/mcp-setup.js --install

# Ejecutar comandos directamente
node .claude/core/scripts/executor/launch-tui.js
```

---

## Herramientas Adicionales

### 1. Tmux para Sesiones Persistentes

**En servidor**:
```bash
# Instalar tmux
sudo apt install tmux

# Crear sesión
tmux new -s dev

# Adjuntar a sesión existente
tmux attach -t dev

# Listar sesiones
tmux ls
```

### 2. Supervisor para Servicios

**En servidor**:
```bash
# Instalar supervisor
sudo apt install supervisor

# Configurar servicio
sudo vim /etc/supervisor/conf.d/mais-service.conf
```

```
[program:mais-service]
command=/usr/bin/node /home/eco-user/projects/mais-framework/server.js
directory=/home/eco-user/projects/mais-framework
user=eco-user
autostart=true
autorestart=true
stderr_logfile=/var/log/mais/err.log
stdout_logfile=/var/log/mais/out.log
```

### 3. Logs Remotos

**Ver logs en tiempo real**:
```bash
ssh develop2 "tail -f ~/logs/app.log"

# O con VS Code Remote
# Abrir archivo de logs directamente en VS Code remoto
```

---

## Seguridad Considerations

### 1. SSH Keys vs Password

**Recomendado**: Usar claves SSH
```bash
# Generar clave local
ssh-keygen -t ed25519 -b 4096

# Copiar a servidor
ssh-copy-id -i ~/.ssh/id_ed25519.pub -p <SSH_PORT> eco-user@<SERVER_HOST_IP>

# Deshabilitar password authentication en servidor
sudo vim /etc/ssh/sshd_config
# PasswordAuthentication no
sudo systemctl restart sshd
```

### 2. VPN Requirement

**Asegurar que VPN está activa**:
```bash
# Windows: Verificar conexión VPN
# Antes de conectar SSH, verificar que VPN está up

# Script de verificación (PowerShell)
$vpnHost = "<SERVER_HOST_IP>"
$test = Test-Connection $vpnHost -Count 1 -Quiet
if (-not $test) {
    Write-Error "VPN not connected!"
    exit 1
}
ssh -p <SSH_PORT> eco-user@$vpnHost
```

---

## Plan de Acción Inmediato

### Fase 1: Configuración Básica (5 min)
- [ ] Configurar `~/.ssh/config` con entrada `develop2`
- [ ] Generar clave SSH y copiar al servidor
- [ ] Probar conexión: `ssh develop2`
- [ ] Instalar VS Code Server en remoto

### Fase 2: Preparación de Servidor (10 min)
- [ ] Actualizar sistema (`apt update && upgrade`)
- [ ] Instalar Node.js (v20+)
- [ ] Crear estructura de directorios (`~/projects`, `~/logs`)
- [ ] Clonar repositorio MAIS+ Framework

### Fase 3: Flujo de Trabajo (5 min)
- [ ] Configurar git remoto en servidor
- [ ] Crear script de sync (`sync-to-remote.sh`)
- [ ] Probar flujo: local edit → git push → remote pull → test

### Fase 4: MAIS+ Integration (Opcional)
- [ ] Decidir: MAIS+ local vs remoto
- [ ] Si remoto: Instalar dependencias en servidor
- [ ] Adaptar comandos MAIS+ para operaciones remotas

---

## Comandos Rápidos de Referencia

```bash
# Conectar al servidor
ssh develop2

# VS Code Remote
# F1 -> Remote-SSH: Connect to Host -> develop2

# Sync local a remoto
cd /c/Proyectos/Mais+Framework
git push origin feature/improvements
ssh develop2 "cd ~/projects/MAIS+ && ls -la"

# Sync con rsync (sin git)
rsync -avz --progress \
  --exclude 'node_modules' --exclude '.git' \
  -e "ssh -p <SSH_PORT>" \
  . eco-user@<SERVER_HOST_IP>:~/projects/MAIS+/

# Ejecutar comando remoto desde local
ssh develop2 "cd ~/projects/MAIS+ && npm test"

# Ver logs remotos
ssh develop2 "tail -f ~/logs/app.log"

# Monitorizar servidor (CPU, RAM, Disco)
node .claude/core/scripts/monitoring/remote-monitor.js          # Reporte único
node .claude/core/scripts/monitoring/remote-monitor.js --html    # HTML con gráficas
node .claude/core/scripts/monitoring/remote-monitor.js --watch 5 # Modo live (5s)
node .claude/core/scripts/monitoring/remote-monitor.js --json    # JSON output
```

---

## Monitorización del Servidor

### Script: remote-monitor.js

**Ubicación**: `.claude/core/scripts/monitoring/remote-monitor.js`

**Métricas monitoreadas**:
- **CPU**: Porcentaje de uso + alerta si > 80%
- **Memoria**: Total, usada, libre, porcentaje + alerta si > 85%
- **Disco**: Total, usado, disponible, porcentaje + alerta si > 90%
- **Load Average**: 1, 5, 15 minutos
- **Uptime**: Tiempo de actividad del servidor

**Modos de uso**:

1. **Reporte único (terminal)**:
```bash
node .claude/core/scripts/monitoring/remote-monitor.js
```

2. **Reporte HTML con gráficas**:
```bash
node .claude/core/scripts/monitoring/remote-monitor.js --html
```
Genera HTML en `.claude/Framework/temp/monitoring/remote-monitor.html` y abre en navegador.

3. **Modo watch (monitoreo continuo)**:
```bash
node .claude/core/scripts/monitoring/remote-monitor.js --watch 5
```
Actualiza cada 5 segundos, mantiene historial de 20 puntos, y refresca HTML automáticamente.

4. **Salida JSON**:
```bash
node .claude/core/scripts/monitoring/remote-monitor.js --json
```

**Características**:
- Conexión vía SSH (usa credenciales de settings.local.json)
- Barras de progreso visuales en terminal
- Alertas automáticas si se exceden umbrales
- Gráficas en HTML con colores según estado (verde/amarillo/rojo)
- Historial de métricas en modo watch

**Umbrales de alerta**:
- CPU: 80%
- Memoria: 85%
- Disco: 90%

---

*Plan generado: 2026-02-24*
*MAIS+ Framework v10.1.0 - Remote Workspace Setup*
