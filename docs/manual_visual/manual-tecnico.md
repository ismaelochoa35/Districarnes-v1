# Manual técnico — Districarnes IMO

**Versión del sistema documentado:** 1.0.0 | **Versión documental:** 1.1.0 | **Fecha:** 2026-12-09

## 1. Arquitectura

- Frontend: React 19 y Vite.
- Backend: FastAPI.
- Base de datos: MySQL 8.4.
- Contenedores: Docker Compose.
- Correo: SMTP configurable; Mailpit se usa en desarrollo.
- Repositorio: GitHub.

### Servicios

| Servicio | Puerto local | Función |
|---|---:|---|
| Frontend | 5173 | Interfaz web |
| Backend | 8000 | API y autenticación |
| MySQL | 3307 externo | Persistencia |
| Mailpit | 8025 | Bandeja local de pruebas |

## 2. Requisitos

- Docker Desktop o Docker Engine con Compose.
- Git.
- `uv` para ejecutar herramientas Python.
- `pnpm` para el frontend.
- MySQL o cliente compatible.

## 3. Instalación local

1. Clonar el repositorio.
2. Copiar `compose.env.example` a `.env`.
3. Reemplazar todas las contraseñas de ejemplo.
4. Ejecutar `docker compose up --build -d`.
5. Verificar `docker compose ps`.
6. Abrir `http://localhost:5173`.
7. Verificar API en `http://localhost:8000/health`.

El servicio `migrate` aplica las migraciones antes de iniciar el backend.

## 4. Variables de entorno

| Variable | Uso |
|---|---|
| `MYSQL_DATABASE` | Nombre de la base |
| `MYSQL_USER` | Usuario de aplicación |
| `MYSQL_PASSWORD` | Contraseña de aplicación |
| `MYSQL_ROOT_PASSWORD` | Contraseña administrativa |
| `FRONTEND_API_URL` | URL que usa el frontend para llamar a la API |
| `FRONTEND_URL` | URL pública o local del frontend |
| `CORS_ORIGINS` | Orígenes autorizados para llamadas HTTP |
| `COOKIE_SECURE` | Debe ser `true` detrás de HTTPS |
| `SMTP_HOST` | Servidor SMTP |
| `SMTP_PORT` | Puerto SMTP |
| `SMTP_USER` | Usuario SMTP |
| `SMTP_PASSWORD` | Credencial SMTP |
| `SMTP_FROM` | Remitente |

No incluya valores reales de `.env` en Git, capturas o documentos.

## 5. Base de datos

- `database/districarnes.sql` inicializa una base nueva.
- `database/migrations/` contiene cambios incrementales.
- Las claves foráneas deben permanecer activas.
- El script base no debe ejecutarse contra una base que contenga datos reales.
- Antes de una migración se debe crear respaldo.

## 6. Validación

```powershell
Set-Location BACKEND
uv run --locked python -m unittest discover -s tests

Set-Location ..\FRONTEND
pnpm build
```

Verificar también:

- Healthcheck del backend.
- Healthcheck del frontend.
- Migraciones aplicadas.
- Prueba de creación y cancelación de pedido.
- Prueba de recuperación del historial.
- Prueba de correo.

## 7. Respaldos

- Base: ejecutar `mysqldump`.
- Medios públicos: respaldar `store_media`.
- Comprobantes privados: respaldar `private_store_media`.
- Código: respaldo mediante el repositorio Git.
- Restauración: usar una instancia separada y validar conteos y claves.

Los respaldos que contienen datos personales deben cifrarse y restringirse.

## 8. Seguridad operativa

- Mantener dependencias actualizadas.
- Restringir puertos de MySQL y API.
- Usar HTTPS en producción.
- Rotar credenciales si fueron expuestas.
- Supervisar errores sin mostrar datos personales completos.
- Eliminar archivos temporales y copias no autorizadas.

## 9. Solución de problemas

| Síntoma | Primera revisión |
|---|---|
| Frontend no carga | Estado del contenedor, puerto y build |
| API no responde | Healthcheck y variables de base |
| Migración falla | Logs del servicio `migrate` y respaldo |
| Correo no llega | Variables SMTP, spam y proveedor |
| Base rechaza datos | Claves foráneas y restricciones |
| Imagen no aparece | Permisos y volumen persistente |

## 10. Glosario técnico

| Término | Significado |
|---|---|
| API | Interfaz que permite comunicar frontend y backend |
| Backend | Servicio FastAPI que contiene reglas y persistencia |
| Build | Generación de archivos listos para servir |
| CORS | Restricción de orígenes que pueden llamar a la API |
| Docker Compose | Herramienta que organiza varios contenedores |
| FK/clave foránea | Relación entre registros de tablas |
| Healthcheck | Comprobación automática de disponibilidad |
| Migración | Cambio versionado del esquema de base de datos |
| RPO | Datos máximos que podrían perderse ante una falla |
| RTO | Tiempo objetivo para recuperar el servicio |
| SMTP | Protocolo usado para enviar correos |
| Volumen | Almacenamiento persistente administrado por Docker |
