# Plan de Implantación — Sección 8: Pipeline de Despliegue y Monitoreo

| Campo               | Valor            |
|---------------------|------------------|
| Proyecto            | Districarnes IMO |
| Equipo              | Ismael Ochoa     |
| Versión del software | 1.0.0           |
| Fecha               | 2026-07-15       |

---

## 8.1 Pipeline

| Workflow | Evento | Etapas | Resultado |
|----------|--------|--------|-----------|
| `ci.yml` | Push a `main` o `develop`, Pull Request a `main` | construir imagen → levantar stack → prueba de humo | check `prueba-de-humo` en verde o rojo |
| `release.yml` | Etiqueta `vX.Y.Z` o `workflow_dispatch` (rollback) | construir → publicar en GHCR → aplicar migraciones pendientes en Aiven → disparar Render → verificar health → prueba de humo | imagen `ghcr.io/ismaelochoa35/districarnes-backend:X.Y.Z` en producción |

**Workflows en el repositorio:**
- [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)
- [`.github/workflows/release.yml`](../../.github/workflows/release.yml)

**Reglas de protección:**

| Regla | Configuración |
|-------|---------------|
| Rama `main` | Pull request obligatorio; check `prueba-de-humo` obligatorio antes de merge |
| Ambiente `produccion` | Secretos de Aiven y `RENDER_DEPLOY_HOOK_URL` restringidos a este ambiente; configurar aprobación/revisores antes de habilitar releases |
| Etiquetas | Solo desde `main`; una etiqueta `vX.Y.Z` dispara el release completo |

---

## 8.2 Secretos y variables del pipeline

| Nombre | Tipo | Ámbito | Para qué | Quién lo rota |
|--------|------|--------|---------|---------------|
| `RENDER_DEPLOY_HOOK_URL` | Secreto | Ambiente `produccion` | Disparar redespliegue en Render | Ismael Ochoa — regenerar en Render Settings → Deploy Hook |
| `DB_HOST` | Secreto | Ambiente `produccion` | Host Aiven para ejecutar migraciones versionadas antes del deploy | Administrador de base de datos |
| `DB_PORT` | Secreto | Ambiente `produccion` | Puerto de Aiven | Administrador de base de datos |
| `DB_USER` | Secreto | Ambiente `produccion` | Usuario MySQL con permisos requeridos por los scripts de migración | Administrador de base de datos |
| `DB_PASSWORD` | Secreto | Ambiente `produccion` | Credencial de migración; nunca imprimir en logs | Administrador de base de datos |
| `DB_NAME` | Secreto | Ambiente `produccion` | Base Aiven objetivo (actualmente `defaultdb`) | Administrador de base de datos |
| `GITHUB_TOKEN` | Automático (GitHub) | Repositorio | Publicar imagen en GHCR | GitHub (automático) |

El job de migración se ejecuta después de construir la imagen y antes de disparar Render. Si falla, el job de despliegue queda bloqueado. Antes de activar el flujo, confirmar que existe un respaldo reciente de Aiven y configurar protección/aprobación para `produccion`. No ejecutar manualmente los SQL ni editar `schema_migrations` para ocultar fallos; los registros históricos reconciliados en diciembre de 2026 son una excepción documentada porque sus postcondiciones ya se comprobaron en producción.

---

## 8.3 Evidencia de ejecución

| Evento | Enlace a la ejecución | Duración | Resultado |
|--------|----------------------|----------|-----------|
| Push a `main` — CI | `github.com/ismaelochoa35/Districarnes-v1/actions` | ~3 min | ✅ PASS — 9/9 pruebas de humo |
| Liberación `v1.1.0` | `github.com/ismaelochoa35/Districarnes-v1/actions` | 2m 31s (38s build + 1m 53s deploy) | ✅ Imagen publicada en GHCR + producción verificada |
| Rollback a `v1.0.0` | `github.com/ismaelochoa35/Districarnes-v1/actions` — Release #2 (workflow_dispatch) | 2m 31s (36s build + 1m 47s deploy) | ✅ Producción revertida a v1.0.0 y verificada |

---

## 8.4 Procedimiento de despliegue y rollback

### En la nube (Render)

**Despliegue normal:**
```bash
# 1. Crear etiqueta y hacer push
git tag -a v1.1.0 -m "Version 1.1.0"
git push origin v1.1.0
# → GitHub Actions construye, publica en GHCR y despliega en Render automáticamente
```

**Rollback:**
```bash
# Desde GitHub Actions → release.yml → Run workflow
# Input: version = v1.0.0
# → Redispara el Deploy Hook de Render sin reconstruir
```

**Tiempo estimado desde `git tag` hasta producción verificada:** ~5 minutos.

### En el servidor (Linux)

**Script:** [`deploy/desplegar.sh`](../../deploy/desplegar.sh)

```bash
# Despliegue normal
bash deploy/desplegar.sh v1.1.0

# Rollback explícito
bash deploy/desplegar.sh v1.0.0
```

El script hace automáticamente:
1. Respaldo cifrado con restic antes de cualquier cambio
2. Descarga la imagen de GHCR
3. Levanta los servicios nuevos
4. Verifica el health (`/health` con `database.status: ok`)
5. Ejecuta la prueba de humo
6. Si algo falla → rollback automático a la versión anterior

**Log de despliegue en servidor:**
```
── Districarnes IMO — Despliegue v1.1.0 ── 2026-07-15 02:00:01
  [INFO] Versión actual: v1.0.0
  [INFO] Versión objetivo: v1.1.0
  [INFO] Ejecutando respaldo previo...
  [OK]   Respaldo completado
  [INFO] Descargando imágenes versión v1.1.0...
  [OK]   Imágenes descargadas
  [INFO] Levantando servicios versión v1.1.0...
  [OK]   Servicios levantados
  [INFO] Verificando salud...
  [OK]   Health OK — status: ok, database: ok
  [INFO] Ejecutando prueba de humo...
  [OK]   Prueba de humo PASS
── Despliegue v1.1.0 completado exitosamente ──
  Versión anterior: v1.0.0
  Versión activa:   v1.1.0
```

*(completar con log real al ejecutar en el servidor)*

### Migraciones compatibles hacia atrás

**Regla del equipo:** toda migración debe ser compatible hacia atrás (expand/contract). No se permite eliminar columnas ni cambiar tipos en una sola migración. Si se necesita un cambio destructivo, se hace en dos versiones.

| Migración | Cambio | ¿Compatible hacia atrás? |
|-----------|--------|--------------------------|
| `000_carnicerias_bogota.sql` | INSERT de tiendas | ✅ Sí |
| `001_integridad_datos.sql` | Agrega constraints CHECK | ✅ Sí |
| `002_catalogo_demo_carnicerias.sql` | INSERT de productos | ✅ Sí |

Ninguna migración actual impide el rollback.

---

## 8.5 Monitoreo

| Monitor | Tipo | Objetivo | Intervalo | Reintentos | Qué hace quien recibe la alerta |
|---------|------|---------|-----------|-----------|--------------------------------|
| Salud API | HTTP | `https://districarnes-backend.onrender.com/health` | 60 s | 2 | Revisar logs en Render; si es el último despliegue, hacer rollback con `workflow_dispatch` |
| Frontend | HTTP | `https://districarnes-frontend.onrender.com/` | 60 s | 2 | Verificar build en Render Static Site |
| Respaldo diario | Push (latido) | URL de latido de Uptime Kuma | 25 h | 0 | Ejecutar respaldo manual; investigar cron |

| Campo | Valor |
|-------|-------|
| Dónde corre Uptime Kuma | Contenedor Docker en WSL2 / VM separada del servidor principal |
| Canal de alertas | Telegram o correo (configurar en Uptime Kuma → Notifications) |
| Horario de atención | Lunes a viernes 8:00 a.m. – 8:00 p.m.; fuera de horario se atiende al día siguiente |

**Configurar Uptime Kuma localmente:**
```bash
docker run -d \
  --name uptime-kuma \
  --restart unless-stopped \
  -p 3001:3001 \
  -v uptime-kuma:/app/data \
  louislam/uptime-kuma:1
# Abrir http://localhost:3001
```

**Integrar latido del respaldo en `respaldar-cifrado.sh`:**
Agregar al final del script, antes del exit:
```bash
# Latido a Uptime Kuma (solo si el respaldo fue exitoso)
if [[ -n "${UPTIME_KUMA_HEARTBEAT_URL:-}" ]] && (( ERRORS == 0 )); then
    curl -s "$UPTIME_KUMA_HEARTBEAT_URL" > /dev/null
fi
```

**Evidencia de alerta y recuperación:** *(completar al configurar Uptime Kuma y recibir la primera alerta)*
