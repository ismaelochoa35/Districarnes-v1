#!/usr/bin/env bash
# =============================================================================
# respaldar.sh — Districarnes IMO
# Genera un volcado completo de la base de datos y una copia de los volúmenes
# de medios. Registra la firma SHA-256 de cada archivo generado.
#
# Uso:
#   bash scripts/implantacion/respaldar.sh
#
# Variables de entorno requeridas (leer de .env o exportar antes de correr):
#   DB_HOST        — host MySQL (default: 127.0.0.1)
#   DB_PORT        — puerto MySQL (default: 3307)
#   DB_USER        — usuario MySQL
#   DB_PASSWORD    — contraseña MySQL
#   DB_NAME        — nombre de la base (default: districarnes)
#   BACKUP_DIR     — directorio destino (default: /var/backups/districarnes)
#   MEDIA_DIR      — directorio de imágenes públicas (default: ./store_media)
#   PRIVATE_MEDIA_DIR — directorio de soportes privados (default: ./private_store_media)
# =============================================================================

set -uo pipefail

# ── Colores ──────────────────────────────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BOLD='\033[1m'
RESET='\033[0m'

ok()   { echo -e "  ${GREEN}[OK]${RESET}   $1"; }
fail() { echo -e "  ${RED}[FAIL]${RESET} $1"; }
info() { echo -e "  ${YELLOW}[INFO]${RESET} $1"; }

# ── Configuración con valores por defecto ─────────────────────────────────────
DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-3307}"
DB_USER="${DB_USER:-}"
DB_PASSWORD="${DB_PASSWORD:-}"
DB_NAME="${DB_NAME:-districarnes}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/districarnes}"
MEDIA_DIR="${MEDIA_DIR:-./store_media}"
PRIVATE_MEDIA_DIR="${PRIVATE_MEDIA_DIR:-./private_store_media}"

TIMESTAMP=$(date '+%Y%m%d_%H%M%S')
DB_FILE="${BACKUP_DIR}/db_${DB_NAME}_${TIMESTAMP}.sql.gz"
MEDIA_FILE="${BACKUP_DIR}/media_${TIMESTAMP}.tar.gz"
PRIVATE_MEDIA_FILE="${BACKUP_DIR}/private_media_${TIMESTAMP}.tar.gz"
LOG_FILE="${BACKUP_DIR}/respaldo_${TIMESTAMP}.log"
ERRORS=0

# ── Encabezado ────────────────────────────────────────────────────────────────
echo -e "\n${BOLD}── Districarnes IMO — Respaldo $(date '+%Y-%m-%d %H:%M:%S') ──${RESET}"

# ── Validaciones previas ──────────────────────────────────────────────────────
if [[ -z "$DB_USER" || -z "$DB_PASSWORD" ]]; then
  echo -e "\n${RED}ERROR: DB_USER y DB_PASSWORD son obligatorios.${RESET}"
  echo "       Exporta las variables o cópiala de .env antes de correr el script."
  echo "       Ejemplo:"
  echo "         export DB_USER=districarnes_user"
  echo "         export DB_PASSWORD=tu_contrasena"
  exit 1
fi

if ! command -v mysqldump &>/dev/null; then
  echo -e "\n${RED}ERROR: mysqldump no encontrado. Instalar mysql-client.${RESET}"
  exit 1
fi

# ── Crear directorio de respaldo ──────────────────────────────────────────────
mkdir -p "$BACKUP_DIR"
ok "Directorio de respaldo: $BACKUP_DIR"

# ── 1. Volcado de la base de datos ────────────────────────────────────────────
echo -e "\n${BOLD}1. Base de datos${RESET}"

MYSQL_OPTS=(
  --host="$DB_HOST"
  --port="$DB_PORT"
  --user="$DB_USER"
  --password="$DB_PASSWORD"
  --single-transaction
  --routines
  --triggers
  --hex-blob
  --no-tablespaces
)

# Conteos antes del respaldo
info "Contando filas antes del respaldo..."
declare -A COUNTS_BEFORE
for TABLE in tiendas productos pedidos administradores categorias; do
  COUNT=$(mysql "${MYSQL_OPTS[@]}" "$DB_NAME" \
    -se "SELECT COUNT(*) FROM ${TABLE};" 2>/dev/null || echo "ERROR")
  COUNTS_BEFORE[$TABLE]=$COUNT
  info "  $TABLE: $COUNT filas"
done

# Generar volcado comprimido
info "Generando volcado → $DB_FILE"
if mysqldump "${MYSQL_OPTS[@]}" "$DB_NAME" 2>/dev/null | gzip > "$DB_FILE"; then
  SIZE=$(du -sh "$DB_FILE" | cut -f1)
  ok "Volcado generado ($SIZE)"
  CHECKSUM_DB=$(sha256sum "$DB_FILE" | awk '{print $1}')
  echo "$CHECKSUM_DB  $DB_FILE" >> "${BACKUP_DIR}/checksums_${TIMESTAMP}.sha256"
  ok "SHA-256: $CHECKSUM_DB"
else
  fail "Error al generar el volcado de la base"
  ((ERRORS++))
fi

# ── 2. Medios públicos ────────────────────────────────────────────────────────
echo -e "\n${BOLD}2. Imágenes de perfil (store_media)${RESET}"

if [[ -d "$MEDIA_DIR" ]]; then
  if tar -czf "$MEDIA_FILE" -C "$(dirname "$MEDIA_DIR")" "$(basename "$MEDIA_DIR")" 2>/dev/null; then
    SIZE=$(du -sh "$MEDIA_FILE" | cut -f1)
    ok "Medios públicos comprimidos ($SIZE) → $MEDIA_FILE"
    CHECKSUM_MEDIA=$(sha256sum "$MEDIA_FILE" | awk '{print $1}')
    echo "$CHECKSUM_MEDIA  $MEDIA_FILE" >> "${BACKUP_DIR}/checksums_${TIMESTAMP}.sha256"
    ok "SHA-256: $CHECKSUM_MEDIA"
  else
    fail "Error al comprimir store_media"
    ((ERRORS++))
  fi
else
  info "Directorio $MEDIA_DIR no encontrado — omitiendo medios públicos"
fi

# ── 3. Medios privados ────────────────────────────────────────────────────────
echo -e "\n${BOLD}3. Soportes de pago (private_store_media)${RESET}"

if [[ -d "$PRIVATE_MEDIA_DIR" ]]; then
  if tar -czf "$PRIVATE_MEDIA_FILE" -C "$(dirname "$PRIVATE_MEDIA_DIR")" "$(basename "$PRIVATE_MEDIA_DIR")" 2>/dev/null; then
    SIZE=$(du -sh "$PRIVATE_MEDIA_FILE" | cut -f1)
    ok "Medios privados comprimidos ($SIZE) → $PRIVATE_MEDIA_FILE"
    CHECKSUM_PRIVATE=$(sha256sum "$PRIVATE_MEDIA_FILE" | awk '{print $1}')
    echo "$CHECKSUM_PRIVATE  $PRIVATE_MEDIA_FILE" >> "${BACKUP_DIR}/checksums_${TIMESTAMP}.sha256"
    ok "SHA-256: $CHECKSUM_PRIVATE"
  else
    fail "Error al comprimir private_store_media"
    ((ERRORS++))
  fi
else
  info "Directorio $PRIVATE_MEDIA_DIR no encontrado — omitiendo medios privados"
fi

# ── 4. Verificación del volcado ───────────────────────────────────────────────
echo -e "\n${BOLD}4. Verificación del volcado${RESET}"

RESTORE_DB="districarnes_restore_test_${TIMESTAMP}"
info "Restaurando en base de prueba: $RESTORE_DB"

if mysql "${MYSQL_OPTS[@]}" -e "CREATE DATABASE \`${RESTORE_DB}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;" 2>/dev/null; then
  if zcat "$DB_FILE" 2>/dev/null | \
       sed "s/USE \`${DB_NAME}\`/USE \`${RESTORE_DB}\`/g" | \
       mysql "${MYSQL_OPTS[@]}" "$RESTORE_DB" 2>/dev/null; then

    ok "Restauración en base de prueba exitosa"

    # Conteos después de la restauración
    echo ""
    info "Conteos antes vs después de la restauración:"
    printf "  %-25s %10s %10s %10s\n" "Tabla" "Producción" "Restaurado" "¿Igual?"
    printf "  %-25s %10s %10s %10s\n" "-----" "----------" "----------" "-------"
    RESTORE_OK=true
    for TABLE in tiendas productos pedidos administradores categorias; do
      COUNT_RESTORED=$(mysql "${MYSQL_OPTS[@]}" "$RESTORE_DB" \
        -se "SELECT COUNT(*) FROM ${TABLE};" 2>/dev/null || echo "ERROR")
      COUNT_PROD=${COUNTS_BEFORE[$TABLE]}
      if [[ "$COUNT_PROD" == "$COUNT_RESTORED" ]]; then
        MATCH="${GREEN}✓${RESET}"
      else
        MATCH="${RED}✗${RESET}"
        RESTORE_OK=false
      fi
      printf "  %-25s %10s %10s      " "$TABLE" "$COUNT_PROD" "$COUNT_RESTORED"
      echo -e "$MATCH"
    done

    if $RESTORE_OK; then
      ok "Todos los conteos coinciden — respaldo íntegro"
    else
      fail "Discrepancia en conteos — revisar el volcado"
      ((ERRORS++))
    fi
  else
    fail "Error al restaurar en base de prueba"
    ((ERRORS++))
  fi

  # Eliminar base de prueba
  mysql "${MYSQL_OPTS[@]}" -e "DROP DATABASE \`${RESTORE_DB}\`;" 2>/dev/null
  info "Base de prueba $RESTORE_DB eliminada"
else
  info "No se pudo crear base de prueba — omitiendo verificación de restauración"
fi

# ── 5. Registro en log ────────────────────────────────────────────────────────
{
  echo "Fecha        : $(date '+%Y-%m-%d %H:%M:%S')"
  echo "Host         : $(hostname)"
  echo "Base         : $DB_NAME"
  echo "Volcado      : $DB_FILE"
  echo "Medios       : $MEDIA_FILE"
  echo "Medios priv. : $PRIVATE_MEDIA_FILE"
  echo "Errores      : $ERRORS"
  for TABLE in tiendas productos pedidos administradores categorias; do
    echo "  $TABLE: ${COUNTS_BEFORE[$TABLE]} filas"
  done
} > "$LOG_FILE"

# ── Resumen ───────────────────────────────────────────────────────────────────
echo -e "\n${BOLD}── Resumen ──${RESET}"
echo "  Volcado  : $DB_FILE"
echo "  Log      : $LOG_FILE"
echo "  Checksums: ${BACKUP_DIR}/checksums_${TIMESTAMP}.sha256"

if (( ERRORS > 0 )); then
  echo -e "\n  ${RED}${BOLD}Resultado: FAIL — $ERRORS error(es). Revisar el log.${RESET}"
  exit 1
else
  echo -e "\n  ${GREEN}${BOLD}Resultado: OK — respaldo completado sin errores.${RESET}"
  exit 0
fi
