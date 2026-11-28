#!/bin/bash
# Token Audit API Verification Script
# Quick smoke test for all endpoints

BASE_URL="http://localhost:5173/api/token"

echo "=== Token Audit API Verification ==="
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# W.1.0a (AM-54): sin Origin, la API exige el token local en X-API-Key.
# Debe ser el mismo WEBOS_API_KEY con el que se arrancó `vite dev`
# (>= 32 caracteres; ver webos/docs/seguridad-api-local.md). Nunca se imprime,
# tampoco con `bash -x` o `set -x` heredado (QA-W10a-01): ningún comando que se
# pueda trazar expande el valor. Aquí solo se expande "x" o la longitud, y
# api_key_header apaga xtrace antes de usarlo.
if [ -z "${WEBOS_API_KEY:+x}" ]; then
    echo -e "${RED}ERROR${NC}: falta la variable WEBOS_API_KEY." >&2
    echo "  Exporta el mismo token con el que arrancaste vite dev, por ejemplo:" >&2
    echo '    export WEBOS_API_KEY="$(openssl rand -hex 32)"   # antes de arrancar vite dev' >&2
    echo "  Ver webos/docs/seguridad-api-local.md" >&2
    exit 2
fi
if [ "${#WEBOS_API_KEY}" -lt 32 ]; then
    echo -e "${RED}ERROR${NC}: WEBOS_API_KEY tiene menos de 32 caracteres; el servidor la ignora." >&2
    exit 2
fi

# La cabecera se pasa a curl por un descriptor (printf es interno de bash), así
# el token no aparece en la línea de órdenes visible en `ps`. xtrace se apaga
# solo dentro de la función (`local -` restaura las opciones al salir) y sin
# trazar el propio `set +x`, para que el printf no muestre el valor.
api_key_header() {
    { local -; set +x; } 2>/dev/null
    printf 'X-API-Key: %s\n' "$WEBOS_API_KEY"
}

# Test counter
TOTAL=0
PASSED=0
FAILED=0

# Test function
test_endpoint() {
    local name=$1
    local method=$2
    local url=$3
    local data=$4
    
    TOTAL=$((TOTAL + 1))
    echo -n "Testing $name... "
    
    if [ "$method" = "GET" ]; then
        response=$(curl -s -w "\n%{http_code}" -H @<(api_key_header) "$url" 2>&1)
    else
        response=$(curl -s -w "\n%{http_code}" -X POST "$url" \
            -H @<(api_key_header) \
            -H "Content-Type: application/json" \
            -d "$data" 2>&1)
    fi
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | head -n-1)
    
    if [ "$http_code" -ge 200 ] && [ "$http_code" -lt 300 ]; then
        echo -e "${GREEN}PASS${NC} (HTTP $http_code)"
        PASSED=$((PASSED + 1))
        echo "  Response: $(echo "$body" | head -c 100)..."
    else
        echo -e "${RED}FAIL${NC} (HTTP $http_code)"
        FAILED=$((FAILED + 1))
        echo "  Error: $body"
    fi
    echo ""
}

# Check if server is running
echo -n "Checking if dev server is running... "
if curl -s "http://localhost:5173" > /dev/null 2>&1; then
    echo -e "${GREEN}YES${NC}"
else
    echo -e "${RED}NO${NC}"
    echo -e "${YELLOW}Please start the dev server first:${NC}"
    echo "  cd webos && MAIS_DISABLE_PTY=1 pnpm exec vite dev --host 127.0.0.1 --strictPort   # con WEBOS_API_KEY exportada"
    exit 1
fi
echo ""

# Run tests
echo "Running endpoint tests..."
echo "------------------------"
echo ""

test_endpoint \
    "Usage Trends (7d)" \
    "GET" \
    "$BASE_URL/usage-trends?period=7d"

test_endpoint \
    "Usage Trends (30d)" \
    "GET" \
    "$BASE_URL/usage-trends?period=30d"

test_endpoint \
    "Audit Status" \
    "GET" \
    "$BASE_URL/audit-status"

test_endpoint \
    "Snapshot (valid)" \
    "POST" \
    "$BASE_URL/snapshot" \
    '{"categories":[{"category":"test","tokens":1000,"files_count":5}]}'

test_endpoint \
    "Snapshot (invalid - empty)" \
    "POST" \
    "$BASE_URL/snapshot" \
    '{"categories":[]}'

test_endpoint \
    "File Ages (default)" \
    "GET" \
    "$BASE_URL/file-ages"

test_endpoint \
    "File Ages (custom)" \
    "GET" \
    "$BASE_URL/file-ages?directory=.claude/rules/"

test_endpoint \
    "Run Now" \
    "POST" \
    "$BASE_URL/schedule/run-now" \
    '{}'

test_endpoint \
    "Invalid Endpoint" \
    "GET" \
    "$BASE_URL/invalid"

# Summary
echo "========================"
echo "Test Summary"
echo "========================"
echo -e "Total:   $TOTAL"
echo -e "${GREEN}Passed:  $PASSED${NC}"
echo -e "${RED}Failed:  $FAILED${NC}"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}All tests passed!${NC}"
    exit 0
else
    echo -e "${RED}Some tests failed.${NC}"
    exit 1
fi
