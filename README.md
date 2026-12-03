# Districarnes IMO

Sitio web responsive para explorar el catálogo público de Districarnes IMO. El proyecto activo usa React + Vite, FastAPI y MySQL.

## Estructura

- `FRONTEND/`: sitio web responsive construido con React + Vite; dependencias administradas con pnpm.
- `BACKEND/`: API FastAPI, dependencias Python administradas con uv.
- `database/districarnes.sql`: script completo de creación y carga de la base MySQL `districarnes`.
- `database/migrations/`: migraciones incrementales aplicadas por Docker Compose al iniciar.
- `compose.yaml`: servicios `frontend`, `backend` y `database`.
- `FRONTEND/Dockerfile`: contenedor Node.js para el servidor de desarrollo Vite.
- `docs/`: manuales y documentos del POS anterior.

## Desarrollo local

### API

Desde PowerShell, en la raíz del proyecto:

```powershell
Set-Location BACKEND
uv sync --locked
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
uv run --env-file .env uvicorn app.main:app --reload
```

La API estará en `http://localhost:8000`; salud: `/health`; documentación: `/docs`. Para desarrollo local, `.env` debe apuntar a una instancia MySQL que ya tenga el esquema de `database/districarnes.sql`.

### Sitio web

Desde la raíz, instala las dependencias y arranca Vite:

```powershell
if (-not (Test-Path FRONTEND\.env)) { Copy-Item FRONTEND\.env.example FRONTEND\.env }
Set-Location FRONTEND
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

Abre `http://localhost:5173`. Es una página web que se adapta a pantallas pequeñas mediante CSS responsive; no hay una aplicación móvil nativa.

## Docker Compose

Docker Desktop debe estar iniciado. Desde la raíz:

```powershell
Copy-Item compose.env.example .env
# Edita .env y reemplaza las dos contraseñas de ejemplo.
docker compose config
docker compose up --build -d
docker compose ps
```

Cuando los servicios estén saludables:

- Frontend web: `http://localhost:5173`
- Panel de carnicería: `http://localhost:5173/carnicero/ingresar`
- Bandeja local de códigos de verificación: `http://localhost:8025`
- API: `http://localhost:8000`; documentación: `http://localhost:8000/docs`
- MySQL para MySQL Workbench: `127.0.0.1:3307`

El servicio `frontend` ejecuta Vite dentro de Node.js y monta `FRONTEND/` para reflejar los cambios mientras desarrollas; no usa Nginx. Usa Docker Compose o `pnpm dev` en tu equipo, pero no ambos al mismo tiempo porque comparten el puerto `5173`. No expongas estos servicios directamente a Internet.

### Registro de carnicerías

La sección «¿Eres carnicero?» permite iniciar sesión o crear una cuenta desde
ventanas modales. El registro envía un código de seis dígitos al correo
indicado; al verificarlo se crea la tienda activa y su propietario. El código
vence en 10 minutos y se puede reenviar después de un minuto.

En Docker Compose los correos se capturan localmente con Mailpit; abre su
bandeja en `http://localhost:8025`. Para enviar códigos a correos reales,
configura `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` y
`SMTP_USE_TLS` en `.env` con un proveedor SMTP. No uses Mailpit en producción.
Para una instalación publicada con HTTPS, configura `COOKIE_SECURE=true` y
protege las credenciales SMTP en el entorno de despliegue.

## Modelo de datos

El esquema vincula las cuentas administradoras a una tienda, que tiene ubicación y horarios propios. El catálogo conserva categorías compartidas, pero cada producto pertenece a una tienda. Los clientes consultan sin cuenta y pueden enviar un pedido con su nombre y una nota opcional; reciben un código privado para recuperar el turno y consultar su estado actualizado. El panel del propietario permite filtrar pedidos por fecha, estado y búsqueda, paginarlos de diez en diez y desplegar sus detalles; también permite mantener el catálogo, editar el perfil público, subir una imagen de la carnicería y configurar sus horarios. Los pagos se registran en la carnicería; no se procesa pago en línea.

La base conserva las tablas y los productos de ejemplo existentes, y agrega las tablas para tiendas, horarios, pedidos y su detalle, pagos, notificaciones, historial del pedido, movimientos de inventario, auditoría, recuperación de contraseña y sesiones de administrador. Los catálogos y pedidos públicos están vinculados a su tienda. La imagen del perfil se guarda en el volumen persistente `store_media`; los horarios se almacenan por día en `horarios_tienda`.

`database/districarnes.sql` crea la base, selecciona `districarnes`, elimina y reconstruye sus tablas, y carga los datos de ejemplo. Es destructivo si lo ejecutas manualmente: Compose lo ejecuta automáticamente solo al inicializar un volumen MySQL vacío. `docker compose down` conserva la base; `docker compose down -v` elimina el volumen y sus datos.

## Validación

```powershell
Set-Location BACKEND
uv run --locked python -m unittest discover -s tests

Set-Location ..\FRONTEND
pnpm build
```

Los manuales de `docs/manual_visual/` describen el POS anterior; la aplicación activa está en `FRONTEND/`.
