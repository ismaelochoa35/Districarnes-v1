#!/usr/bin/env bash
# =============================================================================
# verificar-requisitos.sh — Districarnes IMO
# Verifica los requisitos mínimos de hardware y software del proyecto.
# Uso: bash scripts/verificar-requisitos.sh
# =============================================================================

set -uo pipefail

# ── Colores ──────────────────────────────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BOLD='\033[1m'
RESET='\033[0m'

# ── Contadores ────────────────────────────────────────────────────────────────
PASS=0
FAIL=0
WARN=0

# ── Funciones de salida ───────────────────────────────────────────────────────
pass() { echo -e "  ${GREEN}[PASS]${RESET} $1"; ((PASS++)); }
fail() { echo -e "  ${RED}[FAIL]${RESET} $1"; ((FAIL++)); }
warn() { echo -e "  ${YELLOW}[WARN]${RESET} $1"; ((WARN++)); }
header() { echo -e "\n${BOLD}$1${RESET}"; }

# =============================================================================
header "── Districarnes IMO — Verificación de requisitos ──"
echo "  Fecha  : $(date '+%Y-%m-%d %H:%M:%S')"
echo "  Host   : $(hostname)"
echo "  Kernel : $(uname -r)"
echo "  OS     : $(grep PRETTY_NAME /etc/os-release 2>/dev/null | cut -d= -f2 | tr -d '"' || echo 'desconocido')"

# =============================================================================
header "1. Arquitectura"

ARCH=$(uname -m)
if [[ "$ARCH" == "x86_64" ]]; then
  pass "Arquitectura x86-64 detectada ($ARCH)"
else
  fail "Arquitectura no soportada: $ARCH (se requiere x86_64)"
fi

# =============================================================================
header "2. CPU"

VCPUS=$(nproc 2>/dev/null || grep -c ^processor /proc/cpuinfo)
MIN_VCPUS=1
REC_VCPUS=2

if (( VCPUS >= REC_VCPUS )); then
  pass "vCPUs: $VCPUS (recomendado >= $REC_VCPUS)"
elif (( VCPUS >= MIN_VCPUS )); then
  warn "vCPUs: $VCPUS (mínimo $MIN_VCPUS cumplido; recomendado >= $REC_VCPUS)"
else
  fail "vCPUs: $VCPUS (mínimo requerido: $MIN_VCPUS)"
fi

# =============================================================================
header "3. RAM"

TOTAL_RAM_KB=$(grep MemTotal /proc/meminfo | awk '{print $2}')
TOTAL_RAM_MB=$((TOTAL_RAM_KB / 1024))
MIN_RAM_MB=1024
REC_RAM_MB=2048

if (( TOTAL_RAM_MB >= REC_RAM_MB )); then
  pass "RAM: ${TOTAL_RAM_MB} MiB (recomendado >= ${REC_RAM_MB} MiB)"
elif (( TOTAL_RAM_MB >= MIN_RAM_MB )); then
  warn "RAM: ${TOTAL_RAM_MB} MiB (mínimo ${MIN_RAM_MB} MiB cumplido; recomendado >= ${REC_RAM_MB} MiB)"
else
  fail "RAM: ${TOTAL_RAM_MB} MiB (mínimo requerido: ${MIN_RAM_MB} MiB)"
fi

# =============================================================================
header "4. Disco"

# Disco raíz
ROOT_AVAIL_KB=$(df / --output=avail | tail -1 | tr -d ' ')
ROOT_AVAIL_GB=$(( ROOT_AVAIL_KB / 1024 / 1024 ))
MIN_ROOT_GB=8
REC_ROOT_GB=20

if (( ROOT_AVAIL_GB >= REC_ROOT_GB )); then
  pass "Disco raíz disponible: ${ROOT_AVAIL_GB} GB (recomendado >= ${REC_ROOT_GB} GB)"
elif (( ROOT_AVAIL_GB >= MIN_ROOT_GB )); then
  warn "Disco raíz disponible: ${ROOT_AVAIL_GB} GB (mínimo ${MIN_ROOT_GB} GB cumplido; recomendado >= ${REC_ROOT_GB} GB)"
else
  fail "Disco raíz disponible: ${ROOT_AVAIL_GB} GB (mínimo requerido: ${MIN_ROOT_GB} GB)"
fi

# Tipo de disco (SSD vs HDD)
DISK_DEV=$(df / --output=source | tail -1 | sed 's|/dev/||;s|[0-9]*$||;s|p[0-9]*$||')
ROTATIONAL_PATH="/sys/block/${DISK_DEV}/queue/rotational"
if [[ -f "$ROTATIONAL_PATH" ]]; then
  ROTATIONAL=$(cat "$ROTATIONAL_PATH")
  if [[ "$ROTATIONAL" == "0" ]]; then
    pass "Tipo de disco: SSD (no rotacional) — recomendado para MySQL"
  else
    warn "Tipo de disco: HDD (rotacional) — SSD recomendado para MySQL; rendimiento de IOPS puede ser insuficiente bajo carga"
  fi
else
  warn "No se pudo determinar el tipo de disco para '$DISK_DEV'"
fi

# =============================================================================
header "5. Sistema operativo"

OS_ID=$(grep ^ID= /etc/os-release 2>/dev/null | cut -d= -f2 | tr -d '"' || echo "")
OS_VERSION=$(grep ^VERSION_ID= /etc/os-release 2>/dev/null | cut -d= -f2 | tr -d '"' || echo "")

if [[ "$OS_ID" == "ubuntu" ]]; then
  if [[ "$OS_VERSION" == "24.04" ]]; then
    pass "Sistema operativo: Ubuntu 24.04 LTS (recomendado)"
  elif [[ "$OS_VERSION" == "22.04" ]]; then
    warn "Sistema operativo: Ubuntu 22.04 LTS (mínimo aceptado; soporte hasta abril 2027)"
  else
    warn "Sistema operativo: Ubuntu ${OS_VERSION} — se recomienda 24.04 LTS"
  fi
elif [[ "$OS_ID" == "debian" ]]; then
  warn "Sistema operativo: Debian ${OS_VERSION} — compatible pero se recomienda Ubuntu Server 24.04 LTS"
else
  warn "Sistema operativo: ${OS_ID:-desconocido} ${OS_VERSION} — no verificado; se recomienda Ubuntu Server 24.04 LTS"
fi

# =============================================================================
header "6. Docker Engine"

if command -v docker &>/dev/null; then
  DOCKER_VERSION=$(docker version --format '{{.Server.Version}}' 2>/dev/null || echo "0.0.0")
  DOCKER_MAJOR=$(echo "$DOCKER_VERSION" | cut -d. -f1)
  MIN_DOCKER=24
  REC_DOCKER=27

  if (( DOCKER_MAJOR >= REC_DOCKER )); then
    pass "Docker Engine: $DOCKER_VERSION (recomendado >= $REC_DOCKER)"
  elif (( DOCKER_MAJOR >= MIN_DOCKER )); then
    warn "Docker Engine: $DOCKER_VERSION (mínimo $MIN_DOCKER cumplido; recomendado >= $REC_DOCKER)"
  else
    fail "Docker Engine: $DOCKER_VERSION (mínimo requerido: $MIN_DOCKER)"
  fi
else
  fail "Docker Engine no encontrado — instalar desde https://docs.docker.com/engine/install/"
fi

# ── Docker Compose ────────────────────────────────────────────────────────────
if docker compose version &>/dev/null; then
  COMPOSE_VERSION=$(docker compose version --short 2>/dev/null || echo "desconocida")
  pass "Docker Compose v2 disponible (versión $COMPOSE_VERSION)"
else
  fail "Docker Compose v2 no encontrado ('docker compose version' falló)"
fi

# ── Permisos Docker sin sudo ──────────────────────────────────────────────────
if docker info &>/dev/null; then
  pass "El usuario actual puede ejecutar Docker sin sudo"
else
  warn "El usuario actual necesita sudo para ejecutar Docker (agregar al grupo 'docker' si es intencional)"
fi

# =============================================================================
header "7. Puertos requeridos"

for PORT in 80 443; do
  if ss -tlnp 2>/dev/null | grep -q ":${PORT} " || \
     netstat -tlnp 2>/dev/null | grep -q ":${PORT} "; then
    warn "Puerto $PORT ya está en uso — liberar antes de exponer el proxy inverso"
  else
    pass "Puerto $PORT disponible"
  fi
done

# Puertos internos de los servicios en desarrollo
for PORT in 5173 8000 3306 8025; do
  if ss -tlnp 2>/dev/null | grep -q ":${PORT} " || \
     netstat -tlnp 2>/dev/null | grep -q ":${PORT} "; then
    warn "Puerto $PORT ya está en uso — puede conflictuar con los servicios de Districarnes"
  else
    pass "Puerto $PORT disponible"
  fi
done

# =============================================================================
header "8. Conectividad de red"

if ping -c 1 -W 3 8.8.8.8 &>/dev/null; then
  pass "Conectividad de salida a Internet disponible (necesaria para descargar imágenes Docker)"
else
  warn "Sin conectividad de salida — las imágenes Docker deben estar en caché o en un registry privado"
fi

# =============================================================================
header "── Resumen ──"
echo -e "  ${GREEN}PASS: $PASS${RESET}   ${YELLOW}WARN: $WARN${RESET}   ${RED}FAIL: $FAIL${RESET}"

if (( FAIL > 0 )); then
  echo -e "\n  ${RED}${BOLD}Resultado: FAIL — $FAIL requisito(s) mínimo(s) no cumplido(s).${RESET}"
  exit 1
elif (( WARN > 0 )); then
  echo -e "\n  ${YELLOW}${BOLD}Resultado: PASS con advertencias — revisar los WARN antes de producción.${RESET}"
  exit 0
else
  echo -e "\n  ${GREEN}${BOLD}Resultado: PASS — todos los requisitos cumplidos.${RESET}"
  exit 0
fi
