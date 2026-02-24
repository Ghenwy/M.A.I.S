# Plan: Configuración de Workspace Remoto - develop_2_server

## Contexto

**Servidor**: `develop_2_server` (Ubuntu sin entorno gráfico)
- **IP**: 217.13.126.156
- **Puerto SSH**: 8122
- **Usuario**: eco-user
- **Acceso**: Solo VPN + SSH
- **Privilegios**: sudo su - disponible

**Objetivo**: Establecer un flujo de trabajo productivo para desarrollo remoto usando:
1. VS Code Remote-SSH (ya instalado)
2. MAIS+ Framework (local + remoto)
3. Sincronización de código y estado

---

## Estrategia de Trabajo

### Opción A: Desarrollo Híbrido (Recomendada)

**Flujo**:
```
Windows Local (VS Code + MAIS+) --SSH--> Ubuntu Server (Ejecución + Testing)
```

**Ventajas**:
- MAIS+ Framework corre localmente (mejor performance)
- VS Code con todas las extensiones locales
- Servidor solo para ejecución, testing, despliegues
- Sincronización vía git/rsync

**Arquitectura**:
1. **Local**: Desarrollo, MAIS+ Framework, Git operations
2. **Remoto**: Ejecución de tests, servicios, despliegues
3. **Sync**: Git push/pull o rsync para código

---

### Opción B: Desarrollo 100% Remoto

**Flujo**:
```
Windows (VS Code Remote-SSH) --> Ubuntu Server (TODO: MAIS+ + código)
```

**Ventajas**:
- Todo el código en el servidor
- Mayor velocidad de ejecución
- Ideal para trabajo intensivo en servidor

**Desventajas**:
- MAIS+ Framework debe instalarse remotamente
- Dependencia de conexión SSH

---

## Configuración Recomendada: Opción A (Híbrida)

### Paso 1: Configurar SSH Config

**Archivo**: `~/.ssh/config` (Windows)

```ssh
Host develop2
    HostName 217.13.126.156
    Port 8122
    User eco-user
    # Usar clave SSH en lugar de password (recomendado)
    # IdentityFile ~/.ssh/id_ed25519
    # Optional: Keepalive para evitar timeouts
    ServerAliveInterval 60
    ServerAliveCountMax 3
```

**Comando para generar clave SSH**:
```bash
# En Windows local
ssh-keygen -t ed25519 -C "eco-user@develop2"

# Copiar clave al servidor
ssh-copy-id -i ~/.ssh/id_ed25519.pub -p 8122 eco-user@217.13.126.156
```

### Paso 2: Configurar VS Code Remote-SSH

**En VS Code local**:
1. Abrir Command Palette: `Ctrl+Shift+P`
2. Ejecutar: `Remote-SSH: Connect to Host`
3. Seleccionar: `develop2` (o escribir `eco-user@217.13.126.156:8122`)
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
ssh -p 8122 eco-user@217.13.126.156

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
ssh develop2
cd ~/projects/mais-framework
git pull origin feature/improvements
npm test  # o comando de ejecución
```

**Escenario 2: Edición directa en remoto**

```bash
# 1. LOCAL: Conectar VS Code a servidor
# F1 -> "Remote-SSH: Connect to Host" -> develop2

# 2. VS CODE REMOTO: Abrir carpeta
# File -> Open Folder -> /home/eco-user/projects/mais-framework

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

ssh develop2 "cd ~/projects/mais-framework && git pull"
```

**Opción 2: rsync (Para archivos sin Git)**
```bash
# Copiar archivos locales a remoto
rsync -avz --progress \
  -e "ssh -p 8122" \
  /c/Proyectos/Mais+Framework/ \
  eco-user@217.13.126.156:~/projects/mais-framework/

# Excluir node_modules, .git, etc.
rsync -avz --progress \
  --exclude 'node_modules' \
  --exclude '.git' \
  --exclude '.claude/Framework' \
  -e "ssh -p 8122" \
  /c/Proyectos/Mais+Framework/ \
  eco-user@217.13.126.156:~/projects/mais-framework/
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
ssh-copy-id -i ~/.ssh/id_ed25519.pub -p 8122 eco-user@217.13.126.156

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
$vpnHost = "217.13.126.156"
$test = Test-Connection $vpnHost -Count 1 -Quiet
if (-not $test) {
    Write-Error "VPN not connected!"
    exit 1
}
ssh -p 8122 eco-user@$vpnHost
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
ssh develop2 "cd ~/projects/mais-framework && git pull"

# Sync con rsync (sin git)
rsync -avz --progress \
  --exclude 'node_modules' --exclude '.git' \
  -e "ssh -p 8122" \
  . eco-user@217.13.126.156:~/projects/mais-framework/

# Ejecutar comando remoto desde local
ssh develop2 "cd ~/projects/mais-framework && npm test"

# Ver logs remotos
ssh develop2 "tail -f ~/logs/app.log"
```

---

*Plan generado: 2026-02-24*
*MAIS+ Framework v10.1.0 - Remote Workspace Setup*
