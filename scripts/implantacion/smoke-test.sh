#!/usr/bin/env bash
# =============================================================================
# smoke-test.sh — Districarnes IMO
# Verifica que los endpoints críticos respondan correctamente tras un despliegue.
#
# Uso:
#   bash scripts/implantacion/smoke-test.sh https://districarnes.com
#   bash scripts/implantacion/smoke-test.sh http://localhost:8000   # solo API
# =============================================================================

set -uo pipefail

BASE_URL="${1:-http://localhost:8000}"
API_URL="${API_URL:-$BASE_URL}"
FRONTEND_URL="${FRONTEND_URL:-$BASE_URL}"

GREEN='\033[0;32m'
RED='\033[0;31m'
BOLD='\033[1m'
RESET='\033[0m'

PASS=0
FAIL=0

pass() { echo -e "  ${GREEN}[PASS]${RESET} $1"; ((PASS++)); }
fail() { echo -e "  ${RED}[FAIL]${RESET} $1"; ((FAIL++)); }

check() {
    local DESC="$1"
    local URL="$2"
    local EXPECTED_CODE="${3:-200}"
    local BODY_MATCH="${4:-}"

    RESPONSE=$(curl -sk -o /tmp/smoke_body.txt -w "%{http_code}" "$URL" 2>/dev/null || echo "000")

    if [[ "$RESPONSE" != "$EXPECTED_CODE" ]]; then
        fail "$DESC — esperado HTTP $EXPECTED_CODE, recibido HTTP $RESPONSE ($URL)"
        return
    fi

    if [[ -n "$BODY_MATCH" ]]; then
        if grep -q "$BODY_MATCH" /tmp/smoke_body.txt 2>/dev/null; then
            pass "$DESC — HTTP $RESPONSE, body contiene '$BODY_MATCH'"
        else
            fail "$DESC — HTTP $RESPONSE pero body no contiene '$BODY_MATCH'"
        fi
    else
        pass "$DESC — HTTP $RESPONSE"
    fi
}

echo -e "\n${BOLD}── Districarnes IMO — Smoke Test $(date '+%Y-%m-%d %H:%M:%S') ──${RESET}"
echo "  API URL     : $API_URL"
echo "  Frontend URL: $FRONTEND_URL"

echo -e "\n${BOLD}1. API${RESET}"
check "Health check — servidor"           "$API_URL/health"                          200  '"status":"ok"'
check "Health check — base de datos"      "$API_URL/health"                          200  '"database"'
check "Documentación OpenAPI"             "$API_URL/docs"                            200  "Districarnes"
check "Listado de tiendas"                "$API_URL/api/v1/stores"                   200  ""
check "Sesión sin cookie → 401"           "$API_URL/api/v1/merchant/auth/me"         401  ""
check "Tiendas tienen campo name"         "$API_URL/api/v1/stores"                   200  '"name"'
check "Tiendas tienen campo slug"         "$API_URL/api/v1/stores"                   200  "slug"
check "Categorías (requiere sesión) → 401" "$API_URL/api/v1/merchant/categories"    401  ""

echo -e "\n${BOLD}2. Frontend${RESET}"
check "Página principal"                  "$FRONTEND_URL/"                           200  ""

echo -e "\n${BOLD}── Resumen ──${RESET}"
echo -e "  ${GREEN}PASS: $PASS${RESET}   ${RED}FAIL: $FAIL${RESET}"

if (( FAIL > 0 )); then
    echo -e "\n  ${RED}${BOLD}Resultado: FAIL — $FAIL prueba(s) fallida(s).${RESET}"
    exit 1
else
    echo -e "\n  ${GREEN}${BOLD}Resultado: PASS — todas las pruebas superadas.${RESET}"
    exit 0
fi
