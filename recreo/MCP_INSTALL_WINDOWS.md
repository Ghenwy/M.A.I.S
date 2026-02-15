# MCP Servers - Guia de Instalacion para Windows (Claude Code)

Esta guia describe el proceso probado para registrar los servidores MCP **sequentialthinking** y **playwright** en Claude Code (CLI) sobre Windows. Sigue cada paso exactamente; si cambias la sintaxis los servidores no apareceran en la lista de Claude.

## 1. Requisitos previos

1. **Claude Code CLI** instalado en `C:\Program Files\nodejs\claude.cmd` (ruta por defecto tras `npm i -g @anthropic-ai/claude-code`).
2. **Node.js + npm** funcionando (`node --version`, `npm --version`).
3. Terminal PowerShell (no Bash/WSL) con permisos suficientes.
4. Acceso a internet para descargar los paquetes `npx`.

### 1.1 Validar instalacion

```powershell
powershell -Command "& 'C:\Program Files\nodejs\claude.cmd' --version"
node --version
npm --version
```

Si cualquiera falla, corrigelo antes de continuar.

---

## 2. Comandos clave

- **Listar MCP actuales**
  ```powershell
  powershell -Command "& 'C:\Program Files\nodejs\claude.cmd' mcp list"
  ```
- **Plantilla general (Windows)**
  ```powershell
  powershell -Command "& 'C:\Program Files\nodejs\claude.cmd' mcp add --transport stdio <nombre> --env VAR=valor -- cmd /c \"npx -y <paquete>\""
  ```
  *Usa comillas dobles y `cmd /c` tal como aparece. Ejecutar en PowerShell evita problemas con espacios en la ruta.*

---

## 3. Instalacion de servidores requeridos

### 3.1 Sequential Thinking (sin API keys)

```powershell
powershell -Command "& 'C:\Program Files\nodejs\claude.cmd' mcp add --transport stdio sequentialthinking -- cmd /c \"npx -y @modelcontextprotocol/server-sequential-thinking\""
```

**Uso:** pensamiento estructurado / pasos 3???5???7???9. Tras instalarlo podras usar la herramienta "sequentialthinking" en Claude Code.

### 3.2 Playwright MCP (testing y automatizacion UI)

```powershell
powershell -Command "& 'C:\Program Files\nodejs\claude.cmd' mcp add --transport stdio playwright -- cmd /c \"npx -y @playwright/mcp@latest\""
```

**Uso:** validaciones `smoke_ui` / `smoke_api` y lectura de consola. Este MCP es obligatorio para ejecutar los validadores de MAIS+Flow/MAIS+Executor.

---

Instalacion (la forma mas simple)
En tu terminal:

bash
claude mcp add playwright npx @playwright/mcp@latest
Esto es el metodo recomendado especificamente para Claude Code.
???

Reinicia Claude Code (o recarga herramientas) y deberias ver el server playwright disponible.
???

Si estas en Windows (tipico fix)
A veces funciona mejor invocando via cmd:

json
{
  "mcpServers": {
    "playwright": {
      "command": "cmd",
      "args": ["/c", "npx", "-y", "@playwright/mcp@latest"]
    }
  }
}
Ejemplo equivalente esta documentado en configuraciones MCP del repo/guia.
???

Verificacion rapida
Pide a Claude Code que liste herramientas MCP y confirma que aparecen las tools de Playwright (navegacion, snapshots, etc.). El paquete describe que expone automatizacion de navegador via Playwright usando el arbol de accesibilidad


### 3.3 Instalacion en WSL (Ubuntu/Debian)

Nota: WSL es un entorno Linux separado. La instalacion y el registro MCP en WSL no aparecen en Windows y viceversa.

Requisitos en WSL:
- Node.js + npm funcionando.
- Claude Code CLI instalado en WSL: `npm i -g @anthropic-ai/claude-code`.
- Usar bash/zsh dentro de WSL (no PowerShell).

Validar en WSL:
```bash
claude --version
node --version
npm --version
```

Instalar servidores en WSL:
```bash
claude mcp add --transport stdio sequentialthinking -- npx -y @modelcontextprotocol/server-sequential-thinking
claude mcp add --transport stdio playwright -- npx -y @playwright/mcp@latest
```

Notas WSL:
- La config se guarda en `$HOME/.claude.json`.
- Si no aparecen, cerrar y abrir el CLI dentro de WSL.
- Si Playwright no abre navegador: `npx playwright install` (y si falla en Linux, `npx playwright install-deps`).

### 3.4 Instalacion en Linux nativo

Requisitos:
- Node.js + npm funcionando.
- Claude Code CLI instalado: `npm i -g @anthropic-ai/claude-code`.
- Shell bash/zsh.

Validar:
```bash
claude --version
node --version
npm --version
```

Instalar servidores en Linux:
```bash
claude mcp add --transport stdio sequentialthinking -- npx -y @modelcontextprotocol/server-sequential-thinking
claude mcp add --transport stdio playwright -- npx -y @playwright/mcp@latest
```

Notas Linux:
- La config se guarda en `$HOME/.claude.json`.
- Si Playwright no inicia navegador: `npx playwright install` (y si falla en Linux, `npx playwright install-deps`).

---

## 4. Comprobacion

1. Lista los servidores para confirmar que aparezcan como "Connected":
   ```powershell
   powershell -Command "& 'C:\Program Files\nodejs\claude.cmd' mcp list"
   ```
2. Si Claude Code estaba abierto, cierralo y vuelve a abrirlo para que cargue el nuevo `mcpServers`.
3. Dentro de Claude (CLI o Desktop) revisa el panel "Tools" -> deberian figurar `sequentialthinking` y `playwright`.

---

## 5. Troubleshooting rapido

| Problema | Sintoma | Solucion |
|----------|---------|----------|
| `Failed to connect` | `cmd /c npx??? - Failed to connect` | Repite el comando exactamente desde PowerShell, revisa conexion a internet. |
| `C:\Program no se reconoce` | Rutas con espacios | Asegurate de usar `powershell -Command "& 'C:\Program Files\nodejs\claude.cmd' ???"` con comillas simples. |
| Herramienta no aparece en Claude | `mcp list` ok pero no sale en Tools | Cierra y abre Claude Code (desktop/CLI) para recargar `.claude.json`. |
| Quieres eliminar un servidor | Limpieza | `powershell -Command "& 'C:\Program Files\nodejs\claude.cmd' mcp remove <nombre>"` |

---

## 6. Checklist final

- [ ] Ejecute los comandos EXACTOS en PowerShell.
- [ ] `claude mcp list` muestra `sequentialthinking` y `playwright` como Connected.
- [ ] Claude Code (Tools) reconoce ambos servidores tras reiniciar.
- [ ] Documente la instalacion (ruta de esta guia: `.claude/Framework/Documentacion/MCP_INSTALL_WINDOWS.md`).

> Una vez completado, tu entorno esta listo para ejecutar validadores `smoke_ui`, `sequential-thinking` y cualquier flujo que dependa de estos MCPs.
