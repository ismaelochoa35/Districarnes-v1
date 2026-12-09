#!/usr/bin/env bash
# =============================================================================
# desplegar.sh — Districarnes IMO
# Despliega, actualiza o revierte el proyecto en un servidor Linux.
# Incluye respaldo previo, migraciones, verificación y rollback automático.
#
# Uso:
#   bash deploy/desplegar.sh                    # despliega latest
#   bash deploy/desplegar.sh v1.1.0             # despliega versión específica
#   bash deploy/desplegar.sh v1.0.0             # rollback a versión anterior
#
# Requisitos:
#   - Docker Engine y Compose v2
#   - .env en /opt/districarnes/
#   - scripts/implantacion/respaldar-cifrado.sh configurado
# =============================================================================

set -uo pipefail

PROJECT_DIR="${PROJECT_DIR:-/opt/districarnes}"
COMPOSE_FILE="$PROJECT_DIR/deploy/compose.prod.yaml"
ENV_FILE="$PROJECT_DIR/.env"
VERSION="${1:-latest}"
LOG_PREFIX="[$(date '+%Y-%m-%d %H:%M:%S')] desplegar"
ROLLBACK=false

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BOLD='\033[1m'
RESET='\033[0m'

ok()   { echo -e "  ${GREEN}[OK]${RESET}   $1"; }
fail() { echo -e "  ${RED}[FAIL]${RESET} $1"; }
info() { echo -e "  ${YELLOW}[INFO]${RESET} $1"; }

echo -e "\n${BOLD}── Districarnes IMO — Despliegue $VERSION ── $(date '+%Y-%m-%d %H:%M:%S')${RESET}"

# ── 0. Guardar versión actual para rollback ───────────────────────────────────
CURRENT_VERSION=$(docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" \
    ps --format json 2>/dev/null | \
    python3 -c "import sys,json; d=json.load(sys.stdin); print(d[0].get('Image','').split(':')[-1] if d else 'unknown')" \
    2>/dev/null || echo "unknown")
info "Versión actual: $CURRENT_VERSION"
info "Versión objetivo: $VERSION"

# ── 1. Respaldo previo ────────────────────────────────────────────────────────
info "Ejecutando respaldo previo..."
if bash "$PROJECT_DIR/scripts/implantacion/respaldar-cifrado.sh"; then
    ok "Respaldo completado"
else
    fail "El respaldo falló — despliegue cancelado"
    exit 1
fi

# ── 2. Traer imágenes nuevas ──────────────────────────────────────────────────
info "Descargando imágenes versión $VERSION..."
export APP_VERSION="$VERSION"
if docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" pull 2>/dev/null; then
    ok "Imágenes descargadas"
else
    info "No se pudieron descargar imágenes — usando caché local"
fi

# ── 3. Levantar nuevos servicios ──────────────────────────────────────────────
info "Levantando servicios versión $VERSION..."
if docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" up -d --wait 2>/dev/null; then
    ok "Servicios levantados"
else
    fail "Error al levantar servicios — iniciando rollback automático"
    ROLLBACK=true
fi

# ── 4. Verificación post-despliegue ──────────────────────────────────────────
if ! $ROLLBACK; then
    info "Verificando salud..."
    sleep 5
    for i in $(seq 1 6); do
        RESPONSE=$(curl -s http://localhost:8000/health 2>/dev/null || echo '{}')
        STATUS=$(echo "$RESPONSE" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('status',''))" 2>/dev/null)
        DB=$(echo "$RESPONSE" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('dependencies',{}).get('database',{}).get('status',''))" 2>/dev/null)
        if [ "$STATUS" = "ok" ] && [ "$DB" = "ok" ]; then
            ok "Health OK — status: $STATUS, database: $DB"
            break
        fi
        if [ "$i" = "6" ]; then
            fail "Health check falló tras 30s — iniciando rollback automático"
            ROLLBACK=true
        fi
        sleep 5
    done
fi

# ── 5. Prueba de humo ─────────────────────────────────────────────────────────
if ! $ROLLBACK; then
    info "Ejecutando prueba de humo..."
    if API_URL=http://localhost:8000 \
       FRONTEND_URL=http://localhost:5173 \
       bash "$PROJECT_DIR/scripts/implantacion/smoke-test.sh" http://localhost:8000; then
        ok "Prueba de humo PASS"
    else
        fail "Prueba de humo FAIL — iniciando rollback automático"
        ROLLBACK=true
    fi
fi

# ── 6. Rollback automático ────────────────────────────────────────────────────
if $ROLLBACK; then
    echo -e "\n${RED}${BOLD}── ROLLBACK a $CURRENT_VERSION ──${RESET}"
    export APP_VERSION="$CURRENT_VERSION"
    if docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" up -d --wait 2>/dev/null; then
        ok "Rollback completado — corriendo versión $CURRENT_VERSION"
        # Verificar que el rollback quedó sano
        sleep 5
        HEALTH=$(curl -s http://localhost:8000/health 2>/dev/null || echo '{}')
        STATUS=$(echo "$HEALTH" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('status',''))" 2>/dev/null)
        if [ "$STATUS" = "ok" ]; then
            ok "Servicio restaurado correctamente"
        else
            fail "El rollback también falló — intervención manual requerida"
        fi
    else
        fail "El rollback falló — intervención manual requerida"
    fi
    exit 1
fi

# ── 7. Éxito ──────────────────────────────────────────────────────────────────
echo -e "\n${GREEN}${BOLD}── Despliegue $VERSION completado exitosamente ──${RESET}"
echo "  Versión anterior: $CURRENT_VERSION"
echo "  Versión activa:   $VERSION"
echo "  Fecha:            $(date '+%Y-%m-%d %H:%M:%S')"
