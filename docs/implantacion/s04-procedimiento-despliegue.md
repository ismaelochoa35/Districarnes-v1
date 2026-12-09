# Plan de Implantación — Sección 5: Procedimiento de Despliegue (v1)

| Campo                      | Valor                                      |
|----------------------------|--------------------------------------------|
| Proyecto                   | Districarnes IMO                           |
| Equipo                     | Ismael Ochoa                               |
| Versión del plan           | v1                                         |
| Versión del software       | 1.0.0                                      |
| Fecha                      | 2026-07-15                                 |

---

## 5.1 Proceso de liberación

| Paso | Comando o acción | Resultado esperado |
|------|-----------------|-------------------|
| Pruebas en verde | `cd BACKEND && uv run python -m unittest discover -s tests` | Todos los tests pasan |
| Merge a main | `git checkout main && git merge develop --no-edit` | Sin conflictos |
| Etiqueta | `git tag -a v1.0.0 -m "Version 1.0.0" && git push origin main --tags` | Etiqueta visible en GitHub |
| Deploy automático | Render detecta el push a `main` y redespliega | Servicios en verde en Render |

**Esquema de versiones (SemVer):**
- **MAYOR** — cambio de esquema de base de datos incompatible hacia atrás, o cambio en la API que rompe clientes existentes
- **MENOR** — nueva funcionalidad (nueva ruta, nuevo campo en respuesta) compatible hacia atrás
- **PARCHE** — corrección de error, ajuste de texto, cambio de estilo

**CHANGELOG:** [`CHANGELOG.md`](../../CHANGELOG.md)

---

## 5.2 Despliegue en servidor Linux

### Estructura en el servidor

```
/opt/districarnes/
├── deploy/
│   ├── compose.prod.yaml
│   └── env.prod.example
├── database/
│   └── migrations/
├── Caddyfile
├── compose.caddy.yaml
└── .env                  ← nunca en el repositorio
```

### Variables de entorno

| Variable | Propósito | Ejemplo (ficticio) |
|----------|-----------|-------------------|
| `DB_HOST` | Host de Aiven MySQL | `districarnes-db-*.aivencloud.com` |
| `DB_PORT` | Puerto de Aiven | `22600` |
| `DB_USER` | Usuario de la base | `avnadmin` |
| `DB_PASSWORD` | Contraseña de la base | `REEMPLAZAR` |
| `DB_NAME` | Nombre de la base | `defaultdb` |
| `COOKIE_SECURE` | Fuerza cookies HTTPS | `true` |
| `CORS_ORIGINS` | Orígenes permitidos | `https://districarnes.com` |
| `FRONTEND_URL` | URL pública del frontend | `https://districarnes.com` |
| `SMTP_HOST` | Servidor SMTP | `smtp.example.com` |
| `SMTP_PASSWORD` | Clave SMTP | `REEMPLAZAR` |
| `APP_VERSION` | Versión desplegada | `1.0.0` |

### Instalación inicial

| # | Acción | Comando | Resultado esperado |
|---|--------|---------|-------------------|
| 1 | Verificar requisitos | `bash scripts/implantacion/verificar-requisitos.sh` | Código de salida 0, sin FAIL |
| 2 | Clonar repositorio | `git clone <url> /opt/districarnes && cd /opt/districarnes` | Directorio creado |
| 3 | Crear `.env` | `cp deploy/env.prod.example .env && nano .env` | `.env` sin valores de ejemplo |
| 4 | Levantar servicios | `docker compose -f deploy/compose.prod.yaml --env-file .env up -d` | 3 servicios `healthy` |
| 5 | Verificar API | `curl http://localhost:8000/health` | `{"status":"ok"}` |
| 6 | Levantar proxy | `docker compose -f deploy/compose.prod.yaml -f compose.caddy.yaml --env-file .env up -d` | Caddy en verde |
| 7 | Prueba de humo | `bash scripts/implantacion/smoke-test.sh https://districarnes.com` | PASS |
| 8 | Primer respaldo | `bash scripts/implantacion/respaldar.sh` | Archivos en `/var/backups/districarnes/` |

### Actualización

| # | Acción | Comando | Resultado esperado |
|---|--------|---------|-------------------|
| 1 | Respaldo previo | `bash scripts/implantacion/respaldar.sh` | Respaldo generado sin errores |
| 2 | Traer cambios | `git pull origin main` | Código actualizado |
| 3 | Redeployar | `docker compose -f deploy/compose.prod.yaml --env-file .env up -d --build` | Servicios reiniciados |
| 4 | Prueba de humo | `bash scripts/implantacion/smoke-test.sh https://districarnes.com` | PASS |

### Rollback

| # | Acción | Comando | Resultado esperado |
|---|--------|---------|-------------------|
| 1 | Volver al tag anterior | `git checkout v1.0.0` | Código en versión anterior |
| 2 | Redeployar | `docker compose -f deploy/compose.prod.yaml --env-file .env up -d --build` | Servicios con versión anterior |
| 3 | Restaurar base si aplica | `bash scripts/implantacion/respaldar.sh` (restauración) | Conteos coinciden |
| 4 | Prueba de humo | `bash scripts/implantacion/smoke-test.sh https://districarnes.com` | PASS |

### Clasificación de migraciones

| Migración | Cambio | ¿Compatible hacia atrás? |
|-----------|--------|--------------------------|
| `000_carnicerias_bogota.sql` | INSERT de tiendas iniciales | Sí — solo inserta datos |
| `001_integridad_datos.sql` | Agrega constraints CHECK | Sí — no modifica datos existentes |
| `002_catalogo_demo_carnicerias.sql` | INSERT de productos demo | Sí — solo inserta datos |

Ninguna migración actual impide volver a la versión anterior sin restaurar un respaldo.

### Evidencia en servidor

*(Completar al desplegar en VM del laboratorio en semana posterior)*

---

## 5.3 Despliegue en la nube

| Componente | Proveedor y plan | Región | Configuración |
|------------|-----------------|--------|---------------|
| Backend (FastAPI) | Render Web Service — free | Oregon (US West) | Dockerfile en `BACKEND/` |
| Frontend (React) | Render Static Site — free | CDN global | Build: `pnpm build`, publish: `dist/` |
| Base de datos (MySQL) | Aiven for MySQL — developer-1 | Norteamérica | SSL requerido, puerto 22600 |

**URL pública:** `https://districarnes-frontend.onrender.com`
**API pública:** `https://districarnes-backend.onrender.com`

### Procedimiento de despliegue en Render

1. Conectar repositorio GitHub a Render
2. Crear **Web Service** → Docker → Root Directory `BACKEND` → branch `main`
3. Agregar variables de entorno (ver tabla sección 5.2)
4. Crear **Static Site** → Root Directory `FRONTEND` → Build Command `pnpm install --frozen-lockfile && pnpm build` → Publish Directory `dist`
5. Agregar variable `VITE_API_URL=https://districarnes-backend.onrender.com`
6. Verificar que ambos servicios queden en verde
7. Correr smoke test contra la URL pública

### Método de rollback en Render

Render conserva todos los deploys anteriores. Para revertir: panel del servicio → **Deploys** → seleccionar deploy anterior → **"Rollback to this deploy"**. No requiere comandos.

### Límites del plan gratuito

| Límite | Detalle | Fuente |
|--------|---------|--------|
| Web Service free — arranque en frío | El backend se suspende tras 15 min sin tráfico; el primer request tarda ~30 s | render.com/docs, consultado 2026-07-15 |
| Web Service free — SMTP bloqueado | Render bloquea conexiones SMTP salientes (puerto 587) en el plan gratuito; el envío de correos de verificación requiere plan pagado ($7/mes) o migrar a una API HTTP como Brevo | render.com/docs/outbound-smtp, consultado 2026-07-15 |
| Static Site free | Sin límite de ancho de banda para sitios estáticos | render.com/pricing, consultado 2026-07-15 |
| Aiven developer-1 — $5/mes tras prueba | 1 CPU, 1 GB RAM, 8 GB storage; créditos de $50 USD por 30 días | aiven.io/pricing, consultado 2026-07-15 |

### Evidencia de prueba de humo en producción

```
curl https://districarnes-backend.onrender.com/health
{"status":"ok"}

curl https://districarnes-frontend.onrender.com/ → HTTP 200
```

---

## 5.4 Estimación de costos

| Concepto | Alternativa 1 — Render + Aiven (actual) | Alternativa 2 — VPS Hetzner CX22 |
|----------|----------------------------------------|----------------------------------|
| Servidor / Compute | $0 (free tier Render) | €3.79/mes (2 vCPU, 4 GB RAM, 40 GB SSD) |
| Base de datos | $5/mes (Aiven developer-1) | Incluido en el VPS |
| Dominio | ~$9/año (Porkbun) | ~$9/año (Porkbun) |
| **Total mensual** | **~$5.75/mes** | **~$4.54/mes** |
| **Total anual** | **~$69/año** | **~$54.5/año** |
| Horas de administración | ~1h/mes (solo monitoreo) | ~3h/mes (parches, backups manuales, SSH) |
| Fuente y fecha | render.com/pricing + aiven.io/pricing, 2026-07-15 | hetzner.com/cloud, 2026-07-15 |

**Recomendación al cliente:** para una carnicería SaaS en etapa inicial, la Alternativa 1 (Render + Aiven) es preferible porque elimina la administración del servidor, el HTTPS es automático y el despliegue es continuo desde GitHub. El costo adicional de ~$15/año frente al VPS está justificado por el tiempo de administración ahorrado. Cuando el negocio crezca y el arranque en frío de Render sea inaceptable, se migra al plan pago de Render ($7/mes) o al VPS.
