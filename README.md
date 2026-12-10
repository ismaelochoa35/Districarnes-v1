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
Para una instalación publicada con HTTPS, configura `COOKIE_SECURE=true`,
`FRONTEND_URL` con la dirección pública de la aplicación y protege las
credenciales SMTP en el entorno de despliegue.

## Modelo de datos

El esquema vincula las cuentas administradoras a una tienda, que tiene ubicación y horarios propios. El catálogo conserva categorías compartidas, pero cada producto pertenece a una tienda. Los clientes consultan sin cuenta y cada envío del carrito crea un pedido y turno independiente, con su propio estado, pago y soporte guardados en la base de datos. El checkout solicita correo para enviar confirmaciones al cliente y avisos de pedidos nuevos a los propietarios activos de la tienda. El inventario se descuenta transaccionalmente al confirmar un pedido y se devuelve al cancelar uno no pagado; ambos movimientos quedan auditados. Los pedidos pagados aparecen en el historial y los pendientes permanecen en “Mi pedido”. El historial se puede recuperar desde otro dispositivo mediante un código de un solo uso enviado al correo; el código vence en 10 minutos, permite cinco intentos y tiene una espera de un minuto para reenviarlo. Al verificar el correo, también se asocian a este los pedidos anteriores cuyos códigos conserva el navegador o que el cliente ingresa manualmente desde sus enlaces de seguimiento. El panel del propietario permite filtrar pedidos por fecha, estado y búsqueda, paginarlos de diez en diez y desplegar sus detalles; también permite mantener el catálogo, editar el perfil público, subir una imagen de la carnicería y configurar sus horarios. Los cambios de estado y confirmaciones de pago notifican al cliente por correo; si el envío falla, la operación del pedido se conserva y el panel muestra una advertencia. Al registrar un pago, la carnicería puede indicar el medio de pago y adjuntar opcionalmente una imagen de soporte; el cliente la consulta desde el seguimiento del pedido. No se procesa pago en línea.

Los estados de los pedidos son Recibido, Confirmado, Preparando, Entregado y Cancelado. El cliente puede cancelar un pedido recibido o confirmado que aún no esté pagado; debe indicar un motivo, que queda guardado y visible para la carnicería. Si el pedido ya fue confirmado, al cancelarlo se devuelve el inventario reservado.

La interfaz conserva temporalmente en la pestaña actual los borradores no sensibles, filtros, carrito y sección abierta para restaurarlos al recargar. No se guardan contraseñas, códigos de verificación ni archivos seleccionados; los borradores de la carnicería se eliminan al cerrar sesión.

La base conserva las tablas y los productos de ejemplo existentes, y agrega las tablas para tiendas, horarios, pedidos y su detalle, pagos, notificaciones, historial del pedido, movimientos de inventario, auditoría, recuperación de contraseña, acceso al historial del cliente y sesiones de administrador. Los catálogos y pedidos públicos están vinculados a su tienda. La imagen del perfil se guarda en el volumen persistente `store_media`; los horarios se almacenan permanentemente por día en `horarios_tienda`. Las tiendas existentes que no tenían horarios reciben horarios permanentes de cinco a siete días, editables por el propietario.

`database/districarnes.sql` crea la base, selecciona `districarnes`, elimina y reconstruye sus tablas, y carga los datos de ejemplo. Es destructivo si lo ejecutas manualmente: Compose lo ejecuta automáticamente solo al inicializar un volumen MySQL vacío. Las imágenes de perfil se guardan en `store_media`; los soportes de pago se guardan en el volumen privado `private_store_media` y se sirven mediante el código de seguimiento del pedido. `docker compose down` conserva la base y los archivos; `docker compose down -v` elimina los volúmenes y sus datos.

## Validación

```powershell
Set-Location BACKEND
uv run --locked python -m unittest discover -s tests

Set-Location ..\FRONTEND
pnpm build
```

Los manuales de `docs/manual_visual/` describen el POS anterior; la aplicación activa está en `FRONTEND/`.

## Documentación de cierre

- [Plan de implantación](docs/implantacion/plan-implantacion.md)
- [Condiciones de uso y tratamiento de datos personales](docs/implantacion/condiciones-uso-y-datos-personales.md)
- [Plan de despliegue y ambientes](docs/implantacion/plan-despliegue-ambientes.md)
- [Manual técnico](docs/manual_visual/manual-tecnico.md)
- [Manual de usuario](docs/manual_visual/manual-usuario.md)
- [Plan de aseguramiento de calidad](docs/calidad/plan-aseguramiento-calidad.md)
- [Informe final de verificación de calidad](docs/calidad/informe-verificacion-calidad.md)
- [Requisitos del sistema](docs/requisitos/README.md)
- [Diagramas del sistema](docs/diagramas/README.md)
