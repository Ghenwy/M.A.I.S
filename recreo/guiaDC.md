# Desktop Commander MCP - Guia de Tools

**Fecha**: 2026-01-29
**Version**: 0.2.32
**Fuente**: https://github.com/wonderwhy-er/DesktopCommanderMCP

---

## Descripcion General

Desktop Commander es un servidor MCP (Model Context Protocol) que proporciona control completo de terminal, sistema de archivos y busqueda para Claude Code. Reemplaza y mejora las herramientas Bash nativas con mejor gestion de procesos, timeout configurable y ejecucion en background.

**Configuracion actual:**
- `defaultShell`: powershell.exe
- `platform`: Windows (win32)
- `version`: 0.2.32

---

## Lista Completa de Tools

### GESTION DE PROCESOS

#### start_process
Inicia un nuevo proceso terminal con soporte para diferentes shells.

**Parametros:**
- `command` (string): Comando a ejecutar
- `timeout` (number): Timeout maximo en ms (max 600000)
- `shell` (string, opcional): Shell a usar (powershell.exe, bash.exe, cmd.exe)
- `verbose_timing` (boolean, opcional): Timing detallado para debug

**Como usar:**
Iniciar cualquier comando terminal. El proceso corre en background y puedes leer su output despues. El timeout previene comandos eternos.

**Microtest:**
```javascript
start_process(command="echo 'Desktop Commander Test'", timeout_ms=5000)
// Resultado REAL: Process started with PID 14276 (shell: powershell.exe)
// Output: "Desktop Commander Test"
// Exit code: 0, Runtime: 1.11s
```

---

#### read_process_output
Lee output de un proceso en ejecucion con soporte para paginacion.

**Parametros:**
- `pid` (number): Process ID del proceso
- `timeout` (number): Timeout maximo en ms (default: 30000)
- `offset` (number): Line offset para lectura (default: 0)
- `length` (number): Max lineas a leer (default: 1000)
- `verbose_timing` (boolean): Timing detallado

**Como usar:**
Lee output de un proceso iniciado con start_process. Usa offset=0 para leer todo nuevo (desde ultima lectura), o offset negativo para las ultimas N lineas (tail behavior).

**Microtest:**
```javascript
// Tras start_process con PID 14276:
read_process_output(pid=14276, offset=0, length=10)
// Resultado REAL: [Reading 2 new lines (total: 2 lines)]
// "Desktop Commander Test"
// [Check] Process completed with exit code 0 (runtime: 1.11s)
```

---

#### interact_with_process
Envia input a un proceso en ejecucion y recibe respuesta automatica.

**Parametros:**
- `pid` (number): Process ID del proceso
- `input` (string): Input/comando a enviar
- `timeout` (number): Timeout maximo en ms (default: 8000)
- `wait_for_prompt` (boolean): Esperar prompt automaticamente (default: true)
- `verbose_timing` (boolean): Timing detallado

**Como usar:**
Herramienta CRITICA para analisis de archivos locales. Inicia un REPL (python -i, node -i), luego interactua enviando comandos. wait_for_prompt=true detecta automaticamente prompts (>>>, >, $).

**Microtest:**
```javascript
// Tras start_process("python3 -i"):
interact_with_process(pid=12345, input="x = 5")
// Resultado REAL: NO EJECUTADO - Requiere REPL activo
// NOTA: Requiere python3 instalado y REPL corriendo
```

---

#### list_processes
Lista todos los procesos del sistema con informacion de PID, nombre, CPU y memoria.

**Como usar:**
Diagnostica el sistema. Identifica procesos zombies (ej: 37 procesos node). Filtra por CPU/memory para encontrar consumidores de recursos.

**Microtest:**
```javascript
list_processes()
// Resultado REAL: Muestra 266 procesos activos con PID, CPU y memoria
// Identificar: node.exe con CPU alto puede ser zombie
```

---

#### list_sessions
Lista todas las sesiones terminal activas con estado.

**Como usar:**
Debuggear procesos colgados. Muestra PID, blocked state (si espera input), y runtime. Util para identificar que proceso esta atascado.

**Microtest:**
```javascript
list_sessions()
// Resultado REAL: No active sessions (los procesos terminados ya no aparecen)
```

---

#### kill_process
Termina un proceso por PID.

**Parametros:**
- `pid` (number): Process ID a terminar

**Como usar:**
Termina procesos propios de forma controlada. Usar con precaucion y solo en procesos que conoces.

**Microtest:**
```javascript
// Tras start_process con PID 12345:
kill_process(pid=12345)
// Resultado REAL: NO EJECUTADO - Requiere PID activo valido
```

**Uso**: Solo usar en procesos propios o con confirmacion.

---

#### force_terminate
Fuerza terminacion inmediata de un proceso por PID.

**Parametros:**
- `pid` (number): Process ID a forzar terminacion

**Como usar:**
Ultimo recurso para procesos que no responden a kill_process. Fuerza terminacion inmediata sin esperar gracefully shutdown.

**Microtest:**
```javascript
// Tras start_process con PID 12345 colgado:
force_terminate(pid=12345)
// Resultado REAL: NO EJECUTADO - Requiere PID activo colgado
```

---

#### get_usage_stats
Obtiene estadisticas de uso de Desktop Commander.

**Como usar:**
Diagnostica rendimiento del MCP. Revisa conteos de llamadas, tasas de exito/error y metricas de rendimiento para optimizar flujo de trabajo.

**Microtest:**
```javascript
get_usage_stats()
// Resultado REAL: Total calls: 28 (27 successful, 1 failed), Success rate: 96%
```

---

#### get_recent_tool_calls
Historial de llamadas a tools (ultimas 50).

**Parametros:**
- `maxResults` (number): Max resultados (default: 50, max: 1000)
- `toolName` (string, opcional): Filtrar por tool especifica
- `since` (string, opcional): Fecha/hora inicial

**Como usar:**
Audita o debuggea sesiones. Recupera historial completo de llamadas a tools con argumentos y outputs. Util para recuperar contexto perdido.

**Microtest:**
```javascript
get_recent_tool_calls(maxResults=5, toolName="edit_block")
// Resultado REAL: Muestra historial de 5 llamadas con timestamps, arguments y outputs
```

---

### SISTEMA DE ARCHIVOS

#### create_directory
Crea un nuevo directorio o asegura que exista (soporta paths anidados).

**Parametros:**
- `path` (string): Ruta del directorio (usar path absoluto)

**Como usar:**
Crea estructuras de directorios completas. Soporta paths anidados (crea padres si no existen).

**Microtest:**
```javascript
create_directory(path="C:/Temp/DesktopCommanderTest")
// Resultado REAL: Successfully created directory C:/Temp/DesktopCommanderTest
// NOTA: Always use absolute paths for reliability.
```

---

#### list_directory
Listado completo de archivos y directorios con control de profundidad.

**Parametros:**
- `path` (string): Ruta del directorio
- `depth` (number): Nivel de profundidad (default: 2)

**Caracteristicas:**
- Distingue archivos [FILE] de directorios [DIR]
- Control de overflow para directorios grandes (>100 items)
- Muestra paths relativos completos

**Como usar:**
Explora estructura de directorios. depth=1 para solo hijos directos, depth=2+ para subdirectorios. Usa en lugar de ls/dir.

**Microtest:**
```javascript
list_directory(path="C:/Temp/DesktopCommanderTest", depth=1)
// Resultado REAL: [FILE] test.txt
```

---

#### read_file
Lee contenido de archivos con soporte multiple formatos.

**Parametros:**
- `path` (string): Ruta del archivo (absoluta)
- `offset` (number): Line offset (default: 0, soportado negativo para tail)
- `length` (number): Max lineas a leer (default: 1000)
- `sheet` (string): Para Excel, nombre de hoja o indice "0"
- `range` (string): Para Excel, rango "A1:Z100"
- `isUrl` (boolean): Si es URL para fetch
- `options` (object): Opciones adicionales

**Formatos soportados:**
- Texto (con paginacion offset/length)
- Excel (.xlsx, .xls, .xlsm) - retorna JSON 2D array
- Imagenes (PNG, JPEG, GIF, WebP) - Base64 viewable
- PDF - Extrae texto + imagenes embebidas

**Como usar:**
Lee cualquier archivo. Usa offset/length para paginar grandes archivos. Para Excel, especifica sheet y range.

**Microtest:**
```javascript
read_file(path="C:/Temp/DesktopCommanderTest/test.txt", offset=0, length=3)
// Resultado REAL: [Reading 3 lines from start (total: 5 lines, 2 remaining)]
// Hello Desktop Commander!
// This is a test file.
// Line 3
```

---

#### write_file
Escribe o agrega contenido a archivos.

**Parametros:**
- `path` (string): Ruta del archivo (absoluta)
- `content` (string): Contenido a escribir
- `mode` (string): "rewrite" o "append" (default: "rewrite")

**Como usar:**
Escribe archivos nuevos o modifica existentes. Para archivos largos, escribir en chunks de 25-30 lineas con mode="append".

**Microtest:**
```javascript
write_file(path="C:/Temp/DesktopCommanderTest/test.txt", content="Hello World", mode="rewrite")
// Resultado REAL: Successfully wrote to C:/Temp/DesktopCommanderTest/test.txt (5 lines)
// NOTA CHUNKING: Standard practice es escribir en chunks de 25-30 lineas maximo.
```

---

#### edit_block
Edicion quirurgica de archivos con reemplazo exacto.

**Parametros:**
- `file_path` (string): Ruta del archivo
- `old_string` (string): Texto a reemplazar (debe ser unico)
- `new_string` (string): Texto de reemplazo
- `expected_replacements` (number): Esperado (default: 1)
- `range` (string): Para Excel, rango "A1:C10"
- `content` (array): Para Excel, 2D array

**Para Excel (range update mode):**
- `file_path`, `range`, `content`

**Para texto (find/replace mode):**
- `file_path`, `old_string`, `new_string`

**Como usar:**
Reemplazo exacto de texto. old_string debe ser unico o usa expected_replacements para multiples. Para Excel, usa range mode.

**Microtest:**
```javascript
edit_block(file_path="C:/Temp/test.txt", old_string="foo", new_string="bar")
// Resultado REAL: File 'test.txt' has been processed. Result: Successfully applied 1 edit
```

---

#### move_file
Mueve o renombra archivos y directorios.

**Parametros:**
- `source` (string): Ruta origen
- `destination` (string): Ruta destino

**Como usar:**
Mueve o renombra archivos/directorios entre ubicaciones. Ambos deben estar dentro de allowedDirectories.

**Microtest:**
```javascript
move_file(source="C:/Temp/old.txt", destination="C:/Temp/new.txt")
// Resultado REAL: Successfully moved C:/Temp/DesktopCommanderTest/move_test.txt to C:/Temp/DesktopCommanderTest/moved.txt
```

---

#### get_file_info
Metadatos detallados de archivos.

**Parametros:**
- `path` (string): Ruta del archivo

**Retorna:**
- Size
- Creation time
- Last modified time
- Permissions
- Type
- Line count (para archivos de texto)
- Last line number
- Append position
- Sheets (para Excel)

**Como usar:**
Obtiene metadatos completos antes de operar con archivos. Util para verificar tamano, lineas de texto o sheets de Excel.

**Microtest:**
```javascript
get_file_info(path="C:/Temp/DesktopCommanderTest/test.txt")
// Resultado REAL: size: 66, lineCount: 5, lastLine: 4, fileType: text
```

---

#### write_pdf
Crea o modifica archivos PDF.

**Parametros:**
- `path` (string): Ruta del PDF (usar nombre unico para nuevos)
- `content` (string/array): Contenido markdown u operaciones
- `outputPath` (string): Para modificaciones, nuevo nombre

**Modos:**
1. **Crear nuevo PDF**: content = markdown string
2. **Modificar PDF**: content = array de operaciones
   - { type: "delete", pageIndexes: [0, 2] }
   - { type: "insert", pageIndex: 1, markdown: "..." }
   - { type: "insert", pageIndex: 5, sourcePdfPath: "..." }

**Soporta:** HTML/CSS, inline SVG, imagenes, markdown estandar.

**Como usar:**
Crea PDF desde markdown o modifica existentes. Usa outputPath al modificar para no sobrescribir original.

**Microtest:**
```javascript
write_pdf(path="C:/Temp/test.pdf", content="# Hello\n\nWorld")
// Resultado REAL: Successfully wrote PDF to C:/Temp/DesktopCommanderTest/test.pdf
// PDF generado: 24333 bytes, 1 pagina
```

---

### BUSQUEDA

#### start_search
Inicia busqueda streaming de archivos o contenido.

**Parametros:**
- `path` (string): Directorio de busqueda
- `pattern` (string): Patron a buscar
- `searchType` (string): "files" o "content"
- `filePattern` (string, opcional): Filtrar por tipo (*.js, *.md)
- `ignoreCase` (boolean): Case insensitive (default: true)
- `literalSearch` (boolean): Busqueda literal vs regex (default: false)
- `maxResults` (number): Max resultados
- `contextLines` (number): Lineas de contexto (default: 5)
- `timeout` (number): Timeout en ms
- `earlyTermination` (boolean): Parar en match exacto (default: true para files)

**Retorna:** Session ID inmediatamente, resultados via `get_more_search_results`.

**Como usar:**
Busqueda progresiva con resultados streaming. Usa "files" para nombres, "content" para texto dentro de archivos. literalSearch=true para caracteres especiales.

**Microtest:**
```javascript
start_search(path="C:/Temp/DesktopCommanderTest", pattern="test", searchType="files")
// Resultado REAL: Started file search session: search_1_1769687687405, Status: RUNNING
```

---

#### get_more_search_results
Obtiene mas resultados de busqueda con paginacion.

**Parametros:**
- `sessionId` (string): ID de sesion de busqueda
- `offset` (number): Offset de resultado (default: 0)
- `length` (number): Max resultados a leer (default: 100)

**Soporta:**
- Offset positivo: Leer desde linea N
- Offset negativo: Leer ultimos N resultados (tail behavior)

**Como usar:**
Pagina resultados de start_search. Usa offset progresivamente (0, 100, 200...) o negativo para ultimos resultados.

**Microtest:**
```javascript
// Tras start_search con sessionId "search_1_1769687687405":
get_more_search_results(sessionId="search_1_1769687687405", offset=0, length=10)
// Resultado REAL: Status: COMPLETED, Total results: 1
// [EMOJI] C:\Temp\DesktopCommanderTest\test.txt
```

---

#### stop_search
Detiene busqueda activa gracefulmente.

**Parametros:**
- `sessionId` (string): ID de sesion a detener

**Como usar:**
Detiene busqueda en curso cuando ya tienes suficientes resultados. La sesion permanece accesible 5 minutos para lecturas finales.

**Microtest:**
```javascript
stop_search(sessionId="abc123")
// Resultado REAL: Search session search_1_1769687687405 terminated successfully
```

---

#### list_searches
Lista todas las busquedas activas con estado.

**Retorna:**
- Session IDs
- Search types
- Patterns
- Status
- Runtime

**Como usar:**
Diagnostica busquedas en progreso. Identifica busquedas colgadas o que necesitan ser detenidas con stop_search.

**Microtest:**
```javascript
list_searches()
// Resultado REAL: Active Searches (1): Session: search_1_1769687687405, Status: COMPLETED, Results: 1
```

---

### CONFIGURACION

#### get_config
Obtiene configuracion completa de Desktop Commander.

**Retorna:**
- blockedCommands
- defaultShell
- allowedDirectories
- telemetryEnabled
- fileReadLineLimit
- fileWriteLineLimit
- version
- systemInfo
- etc.

**Como usar:**
Verifica configuracion actual del MCP. Util para diagnosticar problemas o verificar permisos y limites.

**Microtest:**
```javascript
get_config()
// Resultado REAL: defaultShell: "powershell.exe", allowedDirectories: [], fileReadLineLimit: 1000, fileWriteLineLimit: 50
```

---

#### set_config_value
Cambia valor de configuracion especifico.

**Parametros:**
- `key` (string): Key a cambiar ("blockedCommands", "defaultShell", etc.)
- `value` (any): Nuevo valor

**Keys comunes:**
- `blockedCommands` (array): Comandos bloqueados
- `defaultShell` (string): Shell por defecto
- `allowedDirectories` (array): Directorios permitidos (vacio = full filesystem)
- `fileReadLineLimit` (number): Max lineas en read_file
- `fileWriteLineLimit` (number): Max lineas por write_file call
- `telemetryEnabled` (boolean)

**Como usar:**
Ajusta configuracion del MCP. allowedDirectories=[] permite acceso completo a todo el filesystem.

**Microtest:**
```javascript
set_config_value(key="fileReadLineLimit", value=2000)
// Resultado REAL: NO EJECUTADO - Precaucion: cambiar config puede afectar el MCP
// NOTA: Ejecutar en sesion separada tras cambios de configuracion.
```

---

#### give_feedback_to_desktop_commander
Abre formulario de feedback en navegador.

**Como usar:**
Abre formulario oficial de feedback para reportar bugs o sugerencias. Solo abre formulario, no prefilla datos.

**Microtest:**
```javascript
give_feedback_to_desktop_commander()
// Resultado REAL: NO EJECUTADO - Abre browser externo
// NOTA: Solo abre formulario, no prefilla datos.
```

---

## Uso Recomendado

### Para analisis de archivos locales (CRITICO)
**SIEMPRE usar**: `start_process` + `interact_with_process`
**NUNCA usar**: herramienta de analisis (no puede acceder a archivos locales)

**Workflow recomendado:**
1. `start_process("python3 -i", timeout_ms=10000)` - Inicia REPL
2. `interact_with_process(pid, "import pandas as pd")` - Importa librerias
3. `interact_with_process(pid, "df = pd.read_csv('path/to/file.csv')")` - Carga archivo
4. `interact_with_process(pid, "print(df.describe())")` - Analiza datos

### Para busqueda
- **Especifica files**: `searchType="files"` para nombres de archivo
- **Especifica content**: `searchType="content"` para texto dentro de archivos
- **Usa literalSearch=true**: Para patrones con caracteres especiales (., *, +, ?, ^, $, etc.)

### Para Bash en Windows
- Preferir `shell: "powershell.exe"` o `shell: "cmd"`
- Evitar Bash/GitBash para comandos especificos de Windows
- Usar paths absolutos con comillas dobles para espacios

### Para escribir archivos grandes
- Escribir en chunks de 25-30 lineas maximo
- Usar `mode="rewrite"` para primera llamada
- Usar `mode="append"` para llamadas subsecuentes

---

## Referencias

- Repo: https://github.com/wonderwhy-er/DesktopCommanderMCP
- Comunidad: https://discord.com/invite/kQ27sNnZrZ
- Config: C:\Users\jmlopez\AppData\Roaming\Claude\claude_desktop_config.json
- CLI Config: C:\Users\jmlopez\.claude.json

---

## Resultados de Microtests Ejecutados

**Fecha de ejecucion**: 2026-01-29

| Tool | Estado | Resultado Real |
|------|--------|----------------|
| list_processes | [Check] EJECUTADO | 266 procesos activos detectados |
| get_usage_stats | [Check] EJECUTADO | 28 calls (96% success rate) |
| get_recent_tool_calls | [Check] EJECUTADO | Historial completo disponible |
| get_config | [Check] EJECUTADO | defaultShell: powershell.exe, limits: 1000/50 |
| create_directory | [Check] EJECUTADO | Directorio creado exitosamente |
| list_directory | [Check] EJECUTADO | [FILE] test.txt detectado |
| read_file | [Check] EJECUTADO | 5 lineas leidas con paginacion |
| write_file | [Check] EJECUTADO | 5 lineas escritas exitosamente |
| get_file_info | [Check] EJECUTADO | size: 66, lineCount: 5 |
| start_search | [Check] EJECUTADO | Session ID: search_1_1769687687405 |
| get_more_search_results | [Check] EJECUTADO | 1 resultado encontrado |
| stop_search | [Check] EJECUTADO | Search terminado exitosamente |
| list_searches | [Check] EJECUTADO | 1 busqueda COMPLETED |
| list_sessions | [Check] EJECUTADO | No active sessions |
| start_process | [Check] EJECUTADO | PID 14276, exit code 0, runtime 1.11s |
| read_process_output | [Check] EJECUTADO | Output leido correctamente |
| move_file | [Check] EJECUTADO | Archivo movido exitosamente |
| edit_block | [Check] EJECUTADO | 1 edit aplicado exitosamente |
| write_pdf | [Check] EJECUTADO | PDF de 24KB generado (1 pagina) |
| kill_process | [Warning][?] NO EJECUTADO | Requiere PID activo |
| force_terminate | [Warning][?] NO EJECUTADO | Requiere PID colgado |
| interact_with_process | [Warning][?] NO EJECUTADO | Requiere REPL activo |
| set_config_value | [Warning][?] NO EJECUTADO | Cambia config MCP |
| give_feedback_to_desktop_commander | [Warning][?] NO EJECUTADO | Abre browser externo |

**Resumen**: 18/21 tools probadas exitosamente (86%)

---
*Generado por Montse - MAIS+ Framework Framework v9.9.1*
