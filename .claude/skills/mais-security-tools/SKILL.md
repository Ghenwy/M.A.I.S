---
name: mais-security-tools
description: "Comprobaciones de seguridad con comandos reales: secretos en arbol e historial, vulnerabilidades de dependencias, cabeceras HTTP, permisos de ficheros y patrones prohibidos. Usar al pedir un escaneo de seguridad o de secretos; adjunta la salida real."
argument-hint: "[secrets|deps|headers <url>|perms|patterns|all] [ruta]"
---

# Security Tools

Ejecuta comprobaciones de seguridad con herramientas que existen y anota la salida real de cada una. Se ejecuta en la conversacion principal. No arregla nada y no sustituye a una auditoria: para revisar codigo en profundidad, despacha `mais_security`.

## Contrato

| | |
|---|---|
| Entrada | Comprobacion (`all` por defecto), ruta del proyecto (raiz por defecto) y, para `headers`, una URL |
| Salida | Una tabla en el chat: comprobacion, comando, resultado y evidencia (5-20 lineas o ruta al log) |
| Resultado | `OK`, `FAIL`, `PARTIAL` (comprobacion incompleta) o `NOT_RUN` (falta la herramienta; di cual) |
| No hace | Pentest, puntuaciones CVSS propias, evidencia de cumplimiento (SOC2, ISO 27001, GDPR), cambios en el codigo |

Reglas:
- SEC-TOKEN-001: un secreto encontrado se nombra por fichero, linea y commit. Su valor va siempre como `[REDACTED]`, tambien en el chat.
- La gravedad de una vulnerabilidad es la que publica el aviso. No la estimes ni la recalcules.
- Sin comando ejecutado no hay `OK`.

## secrets

Con `gitleaks` instalado, dos pasadas. `detect` solo mira lo que esta en commits; los ficheros nuevos o modificados sin commitear necesitan `--no-git`. `OK` solo si las dos salen con codigo 0.

```bash
gitleaks detect --source . --no-banner --redact            # historial de git
gitleaks detect --source . --no-git --no-banner --redact   # ficheros del directorio tal como estan
```

La segunda recorre tambien lo ignorado por git (`node_modules`, artefactos de build): si tarda o da ruido, apunta `--source` a las carpetas de codigo.

Sin `gitleaks`, dos busquedas de tres formatos comunes. El resultado es `PARTIAL`, nunca `OK`.

```bash
# Arbol actual: imprime solo fichero y linea, no el valor
git grep -nE 'AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{36}|-----BEGIN [A-Z ]*PRIVATE KEY' | cut -d: -f1,2

# Historial: numero de lineas anadidas que casan (0 = sin hallazgos)
git log --all -p -G 'AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{36}|-----BEGIN [A-Z ]*PRIVATE KEY' --format='commit %h %ad' --date=short | grep -cE '^\+.*(AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{36}|-----BEGIN [A-Z ]*PRIVATE KEY)'
```

Ficheros sensibles versionados (no debe imprimir nada, salvo plantillas como `.env.example`):

```bash
git ls-files | grep -E '(^|/)\.env($|\.)|settings\.local\.json$|\.pem$|id_rsa'
```

## deps

Usa el gestor del proyecto (el que tenga lockfile):

```bash
pnpm audit --audit-level high     # pnpm-lock.yaml
npm audit --audit-level=high      # package-lock.json
```

Codigo de salida 0 = sin avisos de gravedad alta o critica. Para el detalle por paquete, `pnpm audit --json`. `FAIL` si hay avisos `high` o `critical`; los `moderate` y `low` se listan sin bloquear.

## headers

```bash
curl -sI --max-time 10 <url>
```

Comprueba en la respuesta:

| Cabecera | Criterio |
|---|---|
| `content-security-policy` | Presente |
| `x-content-type-options` | `nosniff` |
| `x-frame-options` o `frame-ancestors` en la CSP | Presente |
| `referrer-policy` | Presente |
| `strict-transport-security` | Presente; solo aplica a `https://` |

Una cabecera que falta es `FAIL` de esa fila. Un servidor de desarrollo en `http://localhost` no envia HSTS: esa fila es `NOT_RUN`.

## perms

```bash
find . -type f -perm -o+w -not -path '*/node_modules/*' -not -path './.git/*'
```

Lista ficheros que cualquier usuario puede escribir. Sin salida = `OK`.

## patterns

Las prohibiciones de `.claude/rules/security.md` que se pueden buscar por texto:

```bash
git grep -nE '\beval\(|new Function\(|shell:\s*true|\.innerHTML\s*=' -- '*.js' '*.ts' '*.mjs' '*.svelte'

# exec/execSync con una orden de shell montada con variables (plantilla con ${} o concatenacion)
git grep -nE '(^|[^.[:alnum:]_]|child_process\.)exec(Sync)?\(\s*(`[^`]*\$\{|[^,)]*\+)' -- '*.js' '*.ts' '*.mjs' '*.svelte'
```

Cada linea es un candidato, no un hallazgo: lee el codigo antes de darlo por malo (un test que comprueba que `eval` se rechaza tambien casa). En `exec`, el riesgo es que una variable llegue de fuera (argumentos, ficheros, red): si es una ruta interna entre comillas, anotalo como revisado; si no, la alternativa es `execFile` o `spawn` con la lista de argumentos. Para innerHTML, any y ts-ignore con informe, usa `/mais-cleancode-enforcement`.

## Relacion con otras skills

- `/mais-prod-ready` ejecuta `secrets` y `deps` como parte de la comprobacion previa a publicar.
- `/mais-cleancode-enforcement` puntua el codigo JS/TS, incluidas algunas reglas de seguridad.
