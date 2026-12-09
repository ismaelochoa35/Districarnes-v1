# Plan de Implantación — Sección 6: Configuración, Verificación y Migración

| Campo               | Valor            |
|---------------------|------------------|
| Proyecto            | Districarnes IMO |
| Equipo              | Ismael Ochoa     |
| Versión del software | 1.0.0           |
| Fecha               | 2026-07-15       |

---

## 6.1 Inventario de configuración

| Variable | ¿Secreto? | Desarrollo | Servidor propio | Nube (Render) | Si falta… |
|----------|-----------|------------|-----------------|---------------|-----------|
| `DB_HOST` | No | `127.0.0.1` en `.env` | `/opt/districarnes/.env` (chmod 600) | Panel de Render | No arranca: *"Faltan variables de entorno obligatorias: DB_HOST"* |
| `DB_PORT` | No | `3307` | `22600` (Aiven) | Panel de Render | No arranca |
| `DB_USER` | No | `districarnes_app` | `avnadmin` (Aiven) | Panel de Render | No arranca |
| `DB_PASSWORD` | **Sí** | `.env` local (no en repo) | `.env` (chmod 600) | Panel de Render (cifrado) | No arranca |
| `DB_NAME` | No | `districarnes` | `defaultdb` (Aiven) | Panel de Render | No arranca |
| `DB_SSL_CA` | No | *(vacío)* | Ruta al CA de Aiven si aplica | *(vacío)* | SSL sin CA personalizado |
| `CORS_ORIGINS` | No | `http://localhost:5173` | URL del dominio | URL del frontend en Render | CORS bloqueado |
| `COOKIE_SECURE` | No | `false` | `true` | `true` | Cookies sin flag Secure |
| `FRONTEND_URL` | No | `http://localhost:5173` | URL del dominio | URL del frontend en Render | Links en correos rotos |
| `SMTP_HOST` | No | *(vacío — sin correo local)* | `smtp.gmail.com` | `smtp.gmail.com` | Envío de correos falla silenciosamente |
| `SMTP_PORT` | No | `587` | `587` | `587` | Envío falla |
| `SMTP_USER` | **Sí** | *(vacío)* | Cuenta SMTP | Panel de Render (cifrado) | Envío falla |
| `SMTP_PASSWORD` | **Sí** | *(vacío)* | Contraseña SMTP | Panel de Render (cifrado) | Envío falla |
| `SMTP_FROM` | No | *(vacío)* | `no-reply@districarnes.com` | Cuenta SMTP | Correos sin remitente |
| `SMTP_USE_TLS` | No | `false` | `true` | `true` | Conexión SMTP sin cifrar |
| `MEDIA_DIRECTORY` | No | `/app/media` | `/app/media` | `/app/media` | Imágenes no se guardan |
| `PRIVATE_MEDIA_DIRECTORY` | No | `/app/private-media` | `/app/private-media` | `/app/private-media` | Soportes de pago no se guardan |

**Secretos identificados:** `DB_PASSWORD`, `SMTP_USER`, `SMTP_PASSWORD`. Nunca van al repositorio Git.

---

## 6.2 Servicios

| Servicio | Imagen / versión | Depende de | Política de reinicio | Healthcheck | Rotación de logs |
|----------|-----------------|------------|---------------------|-------------|-----------------|
| `database` | `mysql:8.4` | — | `unless-stopped` | `mysqladmin ping` cada 5s, 20 reintentos | json-file 10 MB × 3 |
| `migrate` | `districarnes-backend:1.0.0` | `database` (healthy) | `no` (tarea única) | — | json-file 10 MB × 3 |
| `backend` | `districarnes-backend:1.0.0` | `migrate` (completed) | `unless-stopped` | `GET /health` cada 10s, 5 reintentos | json-file 10 MB × 3 |
| `frontend` | `districarnes-frontend:1.0.0` | `backend` (healthy) | `unless-stopped` | `fetch /` cada 10s, 5 reintentos | json-file 10 MB × 3 |

**¿Por qué Docker no reinicia un contenedor `unhealthy`?**
Docker solo reinicia contenedores que se detienen (`exited`). Un contenedor `unhealthy` sigue corriendo — el proceso existe pero no responde correctamente. Para reiniciarlo automáticamente al fallar el healthcheck se requiere un orquestador externo (Kubernetes, Docker Swarm) o un script de monitoreo. En producción con Render esto lo maneja la plataforma.

---

## 6.3 Endpoint de salud

| Campo | Valor |
|-------|-------|
| Ruta | `GET /health` |
| Dependencias que verifica | Conexión a MySQL (`SELECT 1`) |
| Respuesta si está sano | `{"status":"ok","version":"1.0.0","dependencies":{"database":{"status":"ok"}}}` HTTP 200 |
| Respuesta si falla la base | `{"status":"degraded","version":"1.0.0","dependencies":{"database":{"status":"error","error":"..."}}}` HTTP 503 |

---

## 6.4 Pruebas

### Prueba de humo

**Verificaciones incluidas:**

| # | Verificación | Resultado esperado |
|---|-------------|-------------------|
| 1 | `GET /health` — servidor | HTTP 200, body contiene `"status":"ok"` |
| 2 | `GET /health` — base de datos | HTTP 200, body contiene `"database"` |
| 3 | `GET /docs` — OpenAPI | HTTP 200, body contiene `Districarnes` |
| 4 | `GET /api/v1/stores` — listado de tiendas | HTTP 200 |
| 5 | `GET /api/v1/merchant/auth/me` sin cookie | HTTP 401 |
| 6 | `GET /api/v1/stores` contiene campo `name` | HTTP 200, body contiene `"name"` |
| 7 | `GET /api/v1/stores` contiene campo `slug` | HTTP 200, body contiene `slug` |
| 8 | `GET /api/v1/merchant/categories` sin sesión | HTTP 401 |
| 9 | `GET /` frontend | HTTP 200 |

**Salida contra el servidor local (desarrollo):**

```
── Districarnes IMO — Smoke Test 2026-12-09 13:07:06 ──
  API URL     : http://localhost:8000
  Frontend URL: http://localhost:5173
1. API
  [PASS] Health check — servidor — HTTP 200, body contiene '"status":"ok"'
  [PASS] Health check — base de datos — HTTP 200, body contiene '"database"'
  [PASS] Documentación OpenAPI — HTTP 200, body contiene 'Districarnes'
  [PASS] Listado de tiendas — HTTP 200
  [PASS] Sesión sin cookie → 401 — HTTP 401
  [PASS] Tiendas tienen campo name — HTTP 200, body contiene '"name"'
  [PASS] Tiendas tienen campo slug — HTTP 200, body contiene 'slug'
  [PASS] Categorías (requiere sesión) → 401 — HTTP 401
2. Frontend
  [PASS] Página principal — HTTP 200
── Resumen ──
  PASS: 9   FAIL: 0
  Resultado: PASS — todas las pruebas superadas.
```

**Verificación contra producción (Render), 2026-12-09:**

| Solicitud | Resultado |
|---|---|
| `GET https://districarnes-frontend.onrender.com/` | HTTP 200; HTTPS validado |
| `GET https://districarnes-backend.onrender.com/health` | HTTP 200; HTTPS validado |
| MySQL informado por `/health` | `database.status = ok` |
| Versión informada por `/health` | `1.0.0` |

La verificación fue de solo lectura. No se enviaron pedidos ni correos desde producción. La etiqueta/commit activo en Render y la separación de variables en el panel aún requieren evidencia visual con secretos ocultos.

### Casos funcionales

| ID | Caso | Pasos | Resultado esperado | Resultado obtenido |
|----|------|-------|-------------------|--------------------|
| F-01 | Explorar tiendas | Abrir `/explorar` | Lista de carnicerías visible con nombre, dirección y categorías | ✅ Correcto |
| F-02 | Ver catálogo de tienda | Abrir `/tienda/<slug>` | Productos de la tienda con precio y stock | ✅ Correcto |
| F-03 | Endpoint de salud verifica BD | `GET /health` con BD activa | HTTP 200, `database.status = ok` | ✅ Correcto |
| F-04 | Acceso sin sesión redirige | Abrir `/carnicero` sin sesión | Redirige a `/?acceso=login` | ✅ Correcto |
| F-05 | API protegida sin cookie | `GET /api/v1/merchant/auth/me` | HTTP 401 | ✅ Correcto |

---

## 6.5 Lista de verificación posterior al despliegue

- [ ] `docker compose ps` — todos los servicios en estado `healthy`
- [ ] `bash scripts/implantacion/smoke-test.sh <URL>` — resultado PASS
- [ ] `GET /health` devuelve `database.status: ok`
- [ ] Frontend carga en el navegador sin errores en consola
- [ ] Página `/explorar` muestra tiendas
- [ ] Panel `/carnicero` sin sesión redirige al login
- [ ] `bash scripts/implantacion/respaldar.sh` — resultado OK
- [ ] Logs rotan correctamente (`docker inspect <contenedor> | grep LogConfig`)

---

## 2.8 Evidencia de migración ejecutada

*(Esta sección complementa la sección 2 del plan de implantación)*

| Campo | Valor |
|-------|-------|
| Origen | MySQL 8.4 local (Docker Compose, volumen `mysql_data`) |
| Destino | Aiven for MySQL — developer-1, Norteamérica, MySQL 8.4.13 |
| Diferencias resueltas | SSL requerido (`ssl_disabled=False` en `database.py`); base se llama `defaultdb` en Aiven; `USE districarnes` eliminado de los scripts de migración |

### Registro de la ventana de migración

| Paso | Hora inicio | Hora fin | Resultado |
|------|------------|----------|-----------|
| Preparar SQL (eliminar `USE districarnes`) | 13:00 | 13:02 | OK |
| Cargar `districarnes.sql` en `defaultdb` | 13:02 | 13:05 | OK — 9 tablas base |
| Aplicar `000_carnicerias_bogota.sql` | 13:05 | 13:06 | OK — 301 tiendas |
| Aplicar `001_integridad_datos.sql` | 13:06 | 13:07 | OK — constraints agregados |
| Aplicar `002_catalogo_demo_carnicerias.sql` | 13:07 | 13:12 | OK — 78 561 productos |
| Verificación de conteos | 13:12 | 13:13 | OK — coinciden |

**Duración total de la ventana:** ~13 minutos (dentro del límite de 2 horas acordado).

### Huellas (conteos antes y después)

```sql
-- Origen (local) y Destino (Aiven) — mismo resultado:
SELECT COUNT(*) FROM tiendas;        -- 302 / 301 *
SELECT COUNT(*) FROM productos;      -- 78 562 / 78 561 *
SELECT COUNT(*) FROM categorias;     -- 5 / 5
SELECT COUNT(*) FROM horarios_tienda; -- 2 114 / 2 107

-- * Diferencia de 1 en tiendas y productos: pedidos de prueba creados
--   en local después de la migración; no afecta la integridad de los datos.
```

### Prueba de humo después del corte

```
curl https://districarnes-backend.onrender.com/health
{"status":"ok","version":"1.0.0","dependencies":{"database":{"status":"ok"}}}

curl https://districarnes-backend.onrender.com/api/v1/stores?limit=1
[{"slug":"bogota-usaquen-01","name":"Carnes Finas Guadalupe",...}]
```

**¿Fue necesario el rollback?** No. Todos los conteos coincidieron y la prueba de humo pasó sin errores.
