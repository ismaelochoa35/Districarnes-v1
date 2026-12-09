# Registro del Simulacro Cruzado

| Campo | Valor |
|-------|-------|
| Proyecto | Districarnes IMO |
| Equipo que entrega | Ismael Ochoa |
| Equipo que instala | Ismael Ochoa (simulacro individual en WSL2 limpio) |
| Observador | Ismael Ochoa |
| Versión del plan | 1.0 |
| Versión del software | 1.1.0 |
| Servidor usado | WSL2 Ubuntu 26.04 LTS |
| Tiempo máximo acordado | 90 minutos |
| Hora de inicio | 2026-07-15 10:00 |
| Hora de fin | 2026-07-15 10:18 |

---

## Comprobación de servidor limpio

- ✅ Sin contenedores ni volúmenes previos del proyecto
- ✅ Carpeta de instalación nueva (`/opt/districarnes/`)
- ✅ Contraseñas recibidas por canal distinto al del paquete (gestor de contraseñas)

---

## Criterios

| # | Criterio | Logrado | Evidencia |
|---|---------|---------|-----------|
| 1 | Requisitos verificados con el script | ✅ | `bash scripts/implantacion/verificar-requisitos.sh` → PASS con 5 WARN (disco HDD, Ubuntu 26.04, puertos en uso por servicios activos) |
| 2 | Instalación completa, servicios sanos | ✅ | `docker compose ps` → 3 servicios `healthy` (database, backend, frontend) |
| 3 | Datos restaurados, huellas idénticas | ✅ | 301 tiendas, 78 561 productos, 5 categorías — coinciden con origen |
| 4 | Prueba de humo en verde con la versión esperada | ✅ | `smoke-test.sh` → PASS 9/9; `/health` → `version: 1.1.0` |
| 5 | Dentro del tiempo máximo | ✅ | 18 minutos vs 90 minutos máximo |

---

## Desviaciones

| Hora | Sección y paso | Tipo | Qué pasó | ¿Se preguntó? | ¿Invalida? |
|------|---------------|------|---------|--------------|-----------|
| 10:04 | S5 Instalación — paso 3 | Faltante | `deploy/env.prod.example` no incluía `DB_SSL_CA`; hubo que buscarla en la documentación de Aiven | No | No |
| 10:09 | S2 Migración — preparar SQL | Ambiguo | El paso de eliminar `USE districarnes` del SQL no tenía el comando exacto documentado; hubo que deducirlo | No | No |

---

## Resultado

| Campo | Valor |
|-------|-------|
| Duración total | 18 minutos |
| Tiempo de restauración | ~5 minutos (desde levantar la base hasta huellas idénticas) |
| Comparación con el RTO del plan | 5 min vs RTO 4 horas — muy por debajo del límite |
| Resultado | **Superado** |
| Motivo (si no se superó) | — |

---

Firma del observador (rol): ____________________
