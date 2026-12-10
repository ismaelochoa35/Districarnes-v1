# Plan de implantación — Districarnes IMO

**Versión:** 1.0

**Fecha:** 2026-12-09

**Equipo:** Luis Mateus y Sebastián Pulga
**Producto:** Districarnes IMO

## 1. Objetivo

Implantar una versión estable del sistema en un entorno accesible para usuarios y jurados, conservando los datos existentes, separando los ambientes de desarrollo, pruebas y producción y verificando que frontend, API y base de datos funcionan integrados.

## 2. Alcance

El plan incluye:

- Preparación y respaldo previo.
- Migración del esquema y datos iniciales.
- Despliegue de frontend, backend y MySQL.
- Configuración de dominios, HTTPS, correo, variables de entorno y permisos.
- Pruebas de humo y aceptación.
- Entrega de manual técnico y manual de usuario.
- Retroalimentación al equipo y registro de incidencias.

## 3. Secuencia y responsables

| Fase | Actividad | Responsable | Entregable | Criterio de éxito |
|---|---|---|---|---|
| 1 | Congelar la versión aprobada en `develop` | Líder técnico | Commit y etiqueta de versión | Revisión sin archivos pendientes |
| 2 | Verificar requisitos y servicios | Equipo técnico | Registro de la ejecución | Docker, base de datos y red disponibles |
| 3 | Preparar `.env` por ambiente | Líder técnico | Variables configuradas | No hay secretos de ejemplo ni archivos `.env` en Git |
| 4 | Verificar respaldo reciente y ventana aprobada | Administrador de datos | Evidencia del respaldo y punto de recuperación | Respaldo disponible antes de cualquier migración |
| 5 | Ejecutar el job `Aplicar migraciones de Aiven` del workflow Release | Líder técnico / administrador de datos | Resultado del job y `schema_migrations` | Job aprobado; solo migraciones pendientes; no desplegar si falla |
| 6 | Desplegar frontend y backend | Equipo técnico | Servicios públicos disponibles | Healthcheck 200 y HTTPS válido |
| 7 | Ejecutar pruebas funcionales | Equipo de pruebas | Evidencias de pruebas | Recorridos principales aprobados |
| 8 | Capacitar y entregar | Equipo completo | Manuales y acta | Usuarios pueden iniciar sesión y operar |
| 9 | Monitorear y cerrar | Líder técnico | Registro de incidencias | Sin errores críticos abiertos |

## 4. Ambientes separados

| Ambiente | Propósito | Configuración | Datos |
|---|---|---|---|
| Desarrollo | Edición y pruebas locales | Docker Compose y `.env` local | Datos demo o no sensibles |
| Pruebas/Staging | No se habilitará para esta demostración, según decisión del responsable del 2026-12-09 | No aplica; validar localmente y con checks públicos de solo lectura | No aplica |
| Producción | Uso real | HTTPS, secretos administrados y CORS restringido | Datos reales autorizados |

No se deben reutilizar contraseñas, cuentas SMTP ni claves entre ambientes.

## 5. Preparación

### 5.1 Antes de iniciar

- Verificar que la versión aprobada esté en `main` o en la etiqueta de entrega.
- Crear respaldo completo de MySQL.
- Crear copia de los volúmenes `store_media` y `private_store_media`.
- Confirmar acceso SSH, panel del proveedor o plataforma de despliegue.
- Registrar dominio, certificado, URL pública y contactos responsables.
- Revisar que los archivos `.env` estén excluidos por `.gitignore`.

### 5.2 Variables mínimas

- `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`.
- `CORS_ORIGINS`, `COOKIE_SECURE`, `FRONTEND_URL`.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`.
- `FRONTEND_API_URL`.
- Configuración específica de archivos públicos y privados.

Los secretos reales no se incluyen en documentación ni capturas.

## 6. Procedimiento resumido

1. Obtener respaldo de Aiven y registrar la hora.
2. Configurar el environment protegido `produccion` en GitHub con los secretos `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` y `DB_NAME`; nunca imprimirlos.
3. Construir y publicar la imagen desde el commit/tag aprobado.
4. Obtener aprobación del environment de producción tras confirmar que el respaldo está disponible.
5. Ejecutar el job `Aplicar migraciones de Aiven`; el runner usa el migrador versionado y solo procesa versiones no registradas. El job está añadido al workflow, pero antes hay que configurar los secretos y protección del environment `produccion`.
6. Detener el release si el job falla. Revisar logs, esquema y bitácora antes de reintentar o restaurar.
7. El job de despliegue dispara Render únicamente después de que las migraciones terminan correctamente.
8. Validar `/health`, HTTPS, CORS y smoke test.
9. Ejecutar recorridos funcionales con datos de prueba identificables, una tienda autorizada y la sesión válida de su propietario. No simular pagos ni usar datos reales de clientes.
10. Registrar versión, resultado del job de migración y evidencia de aceptación.

## 7. Criterios de éxito

- El sistema está disponible desde una URL pública diferente al entorno local.
- Frontend, API y MySQL están conectados sin errores críticos.
- Las conexiones son HTTPS en producción.
- Los secretos no están expuestos en el repositorio.
- Las migraciones finalizan sin registros huérfanos.
- Los pedidos, inventario, historial y cancelación conservan su integridad.
- Los correos funcionan o existe una caja local documentada para pruebas.
- Hay respaldo restaurable y responsable de operación definido.

## 8. Plan de reversión

Si falla el despliegue:

1. Detener el proceso de liberación.
2. Retornar el servicio a la etiqueta anterior.
3. Restaurar el respaldo solo si la migración modificó datos incompatibles.
4. Restaurar medios públicos y comprobantes privados.
5. Ejecutar pruebas de salud y un recorrido mínimo.
6. Comunicar el estado a usuarios y jurados.
7. Registrar causa, tiempo de recuperación y acciones correctivas.

El punto de no retorno se declara únicamente después de confirmar que el respaldo previo es válido.

## 9. Evidencia requerida

Capturar en fecha real:

- URL pública y certificado HTTPS.
- Captura de servicios en estado saludable.
- Captura de `/health` y página principal.
- Registro de migraciones aplicadas.
- Prueba de correo.
- Prueba de pedido, cancelación e historial.
- Respaldo y restauración ejecutados.
- Acta de aceptación firmada.

Hasta adjuntar esas evidencias, el despliegue público no debe presentarse como aprobado.
