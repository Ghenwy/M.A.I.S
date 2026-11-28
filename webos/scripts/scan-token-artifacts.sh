#!/usr/bin/env bash
# W.1.0a (M2-b): busca el token local (WEBOS_API_KEY) en los artefactos de
# Playwright antes de subirlos: todo test-results/, playwright-report/ y
# blob-report/
# (informe HTML, adjuntos, vídeos, junit, error-context, HAR, trace.zip) y los
# ficheros con el stdout/stderr de la ejecución. Un APIRequestContext de
# Playwright trazado guarda sus cabeceras (X-API-Key) dentro de trace.zip
# (0-trace.trace, 0-trace.network), comprimidas: un grep sobre el .zip no las
# ve; la fixture `request` ya no usa uno, y esto lo vigila. Por eso se abren
# los zip (detectados por la firma PK, tengan o no extensión .zip), también los
# anidados, y se busca en cada fichero, sin distinguir mayúsculas.
#
# Uso:  WEBOS_API_KEY=<token> scan-token-artifacts.sh <dir|fichero>...
# Salida:
#   0  ninguna aparición (un directorio que no existe no tiene nada que subir)
#   1  token encontrado: lista los ficheros, nunca el valor
#   2  uso o entorno inválido (sin WEBOS_API_KEY, con menos de 32 caracteres o sin unzip)
#   3  un zip no se puede abrir o anida demasiado: fallo en cerrado
#
# El valor no se imprime ni con `bash -x` (xtrace se apaga al empezar) y llega a
# grep por un descriptor (printf es interno de bash), así que no sale en `ps`.
{ set +x; } 2>/dev/null
set -u -o pipefail

MAX_ANIDADO=4

fallo_uso() { echo "scan-token-artifacts: $*" >&2; exit 2; }
[ -n "${WEBOS_API_KEY:+x}" ] || fallo_uso "falta WEBOS_API_KEY; no se puede escanear."
[ "${#WEBOS_API_KEY}" -ge 32 ] || fallo_uso "WEBOS_API_KEY tiene menos de 32 caracteres; no se puede escanear."
command -v unzip >/dev/null 2>&1 || fallo_uso "falta unzip; no se pueden abrir los trace.zip."
[ $# -ge 1 ] || fallo_uso "uso: scan-token-artifacts.sh <dir|fichero>..."

TMPD="$(mktemp -d "${TMPDIR:-/tmp}/scan-token.XXXXXX")" || fallo_uso "no se puede crear un directorio temporal."
trap 'rm -rf "$TMPD"' EXIT

encontrados=0
ilegibles=0

patron() { printf '%s\n' "$WEBOS_API_KEY"; }
contiene() { grep -q -a -i -F -f <(patron) "$1"; }
es_zip() { [ "$(head -c 4 "$1" 2>/dev/null | od -An -tx1 | tr -d ' \n')" = "504b0304" ]; }

escanear_fichero() { # $1 ruta real, $2 etiqueta, $3 nivel de anidado
    if es_zip "$1"; then
        escanear_zip "$1" "$2" "$3"
    elif contiene "$1"; then
        echo "TOKEN: $2"
        encontrados=$((encontrados + 1))
    fi
}

escanear_arbol() { # $1 directorio, $2 etiqueta, $3 nivel de anidado
    local f
    while IFS= read -r -d '' f; do
        escanear_fichero "$f" "$2/${f#"$1"/}" "$3"
    done < <(find "$1" -type f -print0)
}

escanear_zip() { # $1 zip, $2 etiqueta, $3 nivel de anidado
    local d
    # Miembros guardados sin comprimir: también en bruto.
    if contiene "$1"; then
        echo "TOKEN: $2"
        encontrados=$((encontrados + 1))
    fi
    if [ "$3" -ge "$MAX_ANIDADO" ]; then
        echo "ILEGIBLE: $2 (más de $MAX_ANIDADO zip anidados)" >&2
        ilegibles=$((ilegibles + 1))
        return
    fi
    d="$(mktemp -d "$TMPD/z.XXXXXX")"
    if ! unzip -qq -o "$1" -d "$d" >/dev/null 2>&1; then
        echo "ILEGIBLE: $2 (unzip no puede abrirlo)" >&2
        ilegibles=$((ilegibles + 1))
        return
    fi
    escanear_arbol "$d" "$2!" $(($3 + 1))
}

for objetivo in "$@"; do
    case "$objetivo" in /*) ruta="$objetivo" ;; *) ruta="./$objetivo" ;; esac
    if [ -d "$ruta" ]; then
        escanear_arbol "$ruta" "$objetivo" 0
    elif [ -f "$ruta" ]; then
        escanear_fichero "$ruta" "$objetivo" 0
    else
        echo "scan-token-artifacts: $objetivo no existe; nada que escanear."
    fi
done

if [ "$encontrados" -gt 0 ]; then
    echo "scan-token-artifacts: FALLO, WEBOS_API_KEY aparece en $encontrados fichero(s). No se suben los artefactos." >&2
    exit 1
fi
if [ "$ilegibles" -gt 0 ]; then
    echo "scan-token-artifacts: FALLO, $ilegibles zip no se han podido revisar. No se suben los artefactos." >&2
    exit 3
fi
echo "scan-token-artifacts: OK, sin WEBOS_API_KEY en: $*"
