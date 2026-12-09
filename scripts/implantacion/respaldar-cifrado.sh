#!/usr/bin/env bash
# =============================================================================
# respaldar-cifrado.sh — Districarnes IMO
# Respaldo cifrado con restic hacia repositorio local y externo (3-2-1).
# Diseñado para correr como cron diario con el usuario 'respaldo'.
#
# Requisitos:
#   - restic instalado (apt install restic)
#   - Variables de entorno en /etc/restic/env (chmod 600, dueño: respaldo)
#   - Contraseña de restic en /etc/restic/password (chmod 600, dueño: respaldo)
#   - mysqldump disponible
#
# Variables requeridas en /etc/restic/env:
#   DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME
#   RESTIC_REPOSITORY    — ruta local, ej: /var/backups/restic
#   RESTIC_REPOSITORY2   — repositorio externo, ej: s3:s3.amazonaws.com/bucket
#   AWS_ACCESS_KEY_ID    — si se usa S3 (opcional)
#   AWS_SECRET_ACCESS_KEY
#
# Uso manual:
#   sudo -u respaldo bash scripts/implantacion/respaldar-cifrado.sh
#
# Cron (como root, corre como respaldo):
#   0 2 * * * respaldo bash /opt/districarnes/scripts/implantacion/respaldar-cifrado.sh >> /var/log/districarnes-respaldo.log 2>&1
# =============================================================================

set -uo pipefail

ENV_FILE="${RESTIC_ENV_FILE:-/etc/restic/env}"
PASSWORD_FILE="${RESTIC_PASSWORD_FILE:-/etc/restic/password}"
BACKUP_STAGING="/tmp/districarnes_backup_$$"
LOG_PREFIX="[$(date '+%Y-%m-%d %H:%M:%S')] districarnes-respaldo"
ERRORS=0

# ── Cargar configuración ──────────────────────────────────────────────────────
if [[ -f "$ENV_FILE" ]]; then
    set -a
    source "$ENV_FILE"
    set +a
else
    echo "$LOG_PREFIX ERROR: archivo de entorno no encontrado: $ENV_FILE"
    exit 1
fi

export RESTIC_PASSWORD_FILE="$PASSWORD_FILE"

echo "$LOG_PREFIX INFO: inicio de respaldo"

# ── Crear directorio temporal ─────────────────────────────────────────────────
mkdir -p "$BACKUP_STAGING"
trap 'rm -rf "$BACKUP_STAGING"' EXIT

# ── 1. Volcado de la base de datos ────────────────────────────────────────────
echo "$LOG_PREFIX INFO: volcando base de datos..."
DB_DUMP="$BACKUP_STAGING/db_${DB_NAME}_$(date +%Y%m%d_%H%M%S).sql"

if mysqldump \
    --host="$DB_HOST" \
    --port="$DB_PORT" \
    --user="$DB_USER" \
    --password="$DB_PASSWORD" \
    --ssl-mode=REQUIRED \
    --single-transaction \
    --routines \
    --triggers \
    --no-tablespaces \
    "$DB_NAME" > "$DB_DUMP" 2>/dev/null; then
    echo "$LOG_PREFIX INFO: volcado OK — $(du -sh "$DB_DUMP" | cut -f1)"
else
    echo "$LOG_PREFIX ERROR: fallo el volcado de la base"
    ((ERRORS++))
fi

# ── 2. Inicializar repositorio local si no existe ─────────────────────────────
if [[ -n "${RESTIC_REPOSITORY:-}" ]]; then
    if ! restic snapshots --quiet 2>/dev/null; then
        echo "$LOG_PREFIX INFO: inicializando repositorio local..."
        restic init
    fi

    # ── 3. Respaldar en repositorio local ─────────────────────────────────────
    echo "$LOG_PREFIX INFO: respaldando en repositorio local..."
    if restic backup "$BACKUP_STAGING" \
        --tag "districarnes" \
        --tag "db" \
        --hostname "$(hostname)" \
        --quiet; then
        echo "$LOG_PREFIX INFO: respaldo local OK"
    else
        echo "$LOG_PREFIX ERROR: fallo el respaldo local"
        ((ERRORS++))
    fi

    # ── 4. Verificar integridad ────────────────────────────────────────────────
    echo "$LOG_PREFIX INFO: verificando integridad..."
    if restic check --quiet 2>/dev/null; then
        echo "$LOG_PREFIX INFO: integridad OK"
    else
        echo "$LOG_PREFIX WARN: verificacion de integridad con advertencias"
    fi

    # ── 5. Aplicar política de retención ──────────────────────────────────────
    echo "$LOG_PREFIX INFO: aplicando retencion..."
    restic forget \
        --keep-daily 7 \
        --keep-weekly 4 \
        --keep-monthly 12 \
        --prune \
        --quiet 2>/dev/null
    echo "$LOG_PREFIX INFO: retencion aplicada"
fi

# ── 6. Copiar al repositorio externo (copia 3 — fuera del sitio) ──────────────
if [[ -n "${RESTIC_REPOSITORY2:-}" ]]; then
    echo "$LOG_PREFIX INFO: copiando al repositorio externo..."
    RESTIC_REPOSITORY_ORIG="$RESTIC_REPOSITORY"
    export RESTIC_REPOSITORY="$RESTIC_REPOSITORY2"

    if ! restic snapshots --quiet 2>/dev/null; then
        restic init
    fi

    if restic backup "$BACKUP_STAGING" \
        --tag "districarnes" \
        --tag "db" \
        --tag "offsite" \
        --hostname "$(hostname)" \
        --quiet; then
        echo "$LOG_PREFIX INFO: copia externa OK"
    else
        echo "$LOG_PREFIX WARN: fallo la copia externa — el respaldo local sigue valido"
    fi
    export RESTIC_REPOSITORY="$RESTIC_REPOSITORY_ORIG"
fi

# ── Resumen ───────────────────────────────────────────────────────────────────
if (( ERRORS > 0 )); then
    echo "$LOG_PREFIX FAIL: respaldo con $ERRORS error(es)"
    exit 1
else
    echo "$LOG_PREFIX OK: respaldo completado sin errores"
    # Latido a Uptime Kuma
    HEARTBEAT_URL="${UPTIME_KUMA_HEARTBEAT_URL:-http://localhost:3001/api/push/JGQVoxUmZn?status=up&msg=OK&ping=}"
    curl -s "$HEARTBEAT_URL" > /dev/null 2>&1 && echo "$LOG_PREFIX INFO: latido enviado a Uptime Kuma"
    exit 0
fi
