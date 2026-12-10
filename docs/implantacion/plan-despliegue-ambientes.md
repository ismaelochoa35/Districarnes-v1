# Plan de despliegue y ambientes — Districarnes IMO

**Estado:** URLs, HTTPS, healthcheck, versión y smoke test verificados. Las 17 versiones están ahora en `schema_migrations`; cinco se reconciliaron en la bitácora tras verificar que el esquema de producción ya tenía sus resultados y que los SQL faltantes no cambiarían datos en la comprobación.

## 1. Objetivo

Dejar el sistema disponible fuera del equipo local, con ambientes diferenciados y configuración reproducible.

## 2. Ambientes

| Ambiente | URL o puerto | Rama | Base de datos | Uso |
|---|---|---|---|---|
| Desarrollo local | `localhost:5173` y `localhost:8000` | Rama de trabajo | Contenedor local | Desarrollo y depuración |
| Pruebas/Staging | No se habilitará para esta demostración | — | No aplica | No requerido según decisión del responsable del proyecto, 2026-12-09 |
| Producción | [Frontend en Render](https://districarnes-frontend.onrender.com/) y [API en Render](https://districarnes-backend.onrender.com/) | Último despliegue automatizado registrado: `v1.0.0`, desde `main` en `3f469843` | Aiven for MySQL | Uso público |

### 2.1 Verificación pública más reciente

Comprobación de solo lectura ejecutada el **2026-12-09**:

| Servicio | Resultado observado |
|---|---|
| Frontend | HTTPS con certificado validado; HTTP 200 |
| API `/health` | HTTPS con certificado validado; HTTP 200 |
| Base de datos reportada por la API | `database.status: ok` |
| Versión devuelta por la API | `1.0.0` |
| Bundle publicado del frontend | Apunta a `https://districarnes-backend.onrender.com` |
| Catálogo público | `GET /api/v1/stores` HTTP 200; 301 tiendas; CORS permite el origen del frontend |
| Catálogo de tienda | `GET /api/v1/stores/{slug}/catalog` HTTP 200 para una tienda pública |
| Último `/health` observado | `status: ok`, `version: 1.0.0`, MySQL `ok` |

Esta comprobación demuestra disponibilidad pública, conexión de lectura del catálogo desde el frontend hacia la API y conexión de la API con MySQL en el momento de la consulta. No demuestra el envío de correo ni un recorrido de compra que escriba datos. No se enviaron pedidos de prueba a producción.

### 2.2 Historial de versión y despliegue

| Evidencia | Resultado |
|---|---|
| Release por etiqueta [`v1.1.0`](https://github.com/ismaelochoa35/Districarnes-v1/actions/runs/48375105574) | Construyó la imagen `v1.1.0` desde el commit `3f4698434e86a8446852f5aca7dde987865d8b4c`; el deploy de Render, healthcheck y smoke test terminaron correctamente |
| Release manual más reciente [CI/CD #2](https://github.com/ismaelochoa35/Districarnes-v1/actions/runs/48379807296) | Desde el mismo commit de `main` construyó la imagen `v1.0.0` (digest `sha256:27962e36fe23e49efb9e65f3577c3f413afb03d6529f7b4463fc68b7ed2f7fa5`), disparó Render con HTTP 200 y aprobó healthcheck y smoke test 9/9 |
| Consulta pública actual de `/health` | Reporta `version: 1.0.0`, coincidente con el último release automatizado registrado |

La etiqueta `v1.1.0` del acta del **2026-07-15** documenta una publicación anterior. El despliegue automatizado posterior volvió a publicar `v1.0.0` desde el mismo commit; por eso el acta se conserva como registro histórico y no como versión vigente. En la consulta pública del **2026-12-09**, la API reportó `1.0.0`, igual que el último release automatizado registrado.

### 2.3 Evidencia de separación por ambiente y migraciones

- La configuración local reside en `BACKEND/.env` y apunta a una base de datos local/de contenedor. El archivo está excluido por `BACKEND/.gitignore` y no se usa como evidencia de producción.
- [`deploy/render.yaml`](../../deploy/render.yaml) declara las variables del servicio Render, con credenciales `sync: false`, `COOKIE_SECURE=true` y CORS/URL del frontend de producción. La respuesta pública de CORS y el healthcheck respaldan los valores no secretos que sí pueden probarse desde fuera.
- El repositorio contiene 17 migraciones (`000_carnicerias_bogota.sql` a `016_eliminar_estado_listo.sql`). CI levanta una base MySQL limpia y prueba el servicio `migrate`; su aprobación no acredita el estado de Aiven.
- La consulta inicial de producción en Aiven del **2026-12-09** encontró 12 registros (`000`–`009` y `011`–`012`), todos con `applied_at = 2026-12-09 16:40:14`. Para las cinco versiones faltantes se verificó: la columna `pedidos.comprobante_pago` coincide con `010`; la columna `tiendas.horarios_aproximados` existe, no hay tiendas activas sin horarios y `014` no modificaría indicadores; la tabla `codigos_acceso_pedidos_cliente` y el índice de pedidos de `015` existen con la definición esperada; el ENUM de `pedidos.estado` coincide con `016` y la tabla `pedidos` no contiene filas.
- Con esas precondiciones, se reconciliaron manualmente las entradas `010_soporte_pago_pedido.sql`, `013_horarios_aproximados.sql`, `014_horarios_permanentes.sql`, `015_historial_y_correos_cliente.sql` y `016_eliminar_estado_listo.sql` en `schema_migrations`. La verificación posterior devolvió las 17 versiones; Aiven asignó `applied_at = 2026-12-10 03:49:18` a las cinco entradas nuevas. **Esto es una reconciliación de bitácora con el estado verificado, no evidencia de que esos cinco archivos SQL se ejecutaran en esa fecha.** No se ejecutó DDL ni se modificaron datos de negocio.
- El Blueprint de Render no declara un `preDeployCommand` y el `Dockerfile` inicia Uvicorn directamente. Para futuros releases, `.github/workflows/release.yml` incluye `migrar-produccion` entre la publicación de imagen y el deploy. El job usa los secretos `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` y `DB_NAME` del environment protegido `produccion` y ejecuta `uv run --locked python -m app.migrations`; el despliegue de Render depende de que termine correctamente. Configurar esos secretos y revisores/aprobación en GitHub antes del siguiente release. Verificar que existe un respaldo de Aiven antes de aprobar.

Para comprobar la bitácora de producción sin modificar datos, ejecutar en la consola SQL de Aiven:

```sql
SELECT version, applied_at
FROM schema_migrations
ORDER BY version;
```

La salida inicial mostró cinco versiones ausentes. Tras verificar los postcondicionados de esquema, esas cinco entradas se reconciliaron en la bitácora sin volver a ejecutar SQL de migración. La salida posterior contiene las 17 versiones. La fecha asignada a las cinco entradas es la fecha de reconciliación, no una fecha de ejecución original.

## 3. Separación de configuración

Usar archivos de configuración independientes:

- Desarrollo: `compose.env.example` y `.env` local.
- Pruebas: variables del proveedor o archivo secreto administrado.
- Producción: variables protegidas en el proveedor de despliegue.

En producción:

- `COOKIE_SECURE=true`.
- `CORS_ORIGINS` contiene únicamente el dominio público.
- `FRONTEND_URL` es la URL pública del frontend.
- `FRONTEND_API_URL` es la URL pública de la API.
- `SMTP_*` usa credenciales reales válidas.
- Las contraseñas no están visibles en el código ni en capturas.

La separación queda demostrada mediante `BACKEND/.env` (desarrollo local, excluido del repositorio) y el Blueprint versionado de Render (producción), además de las verificaciones públicas de CORS y healthcheck. No se accedió ni se reveló el contenido de secretos del panel.

**Limitación aceptada:** Render free tier bloquea el SMTP saliente. El correo no está disponible en producción con el plan actual; el responsable del proyecto acepta documentarlo como limitación conocida para esta entrega (2026-12-09). No se enviaron correos de prueba.

## 4. Componentes

| Componente | Tecnología | Evidencia requerida |
|---|---|---|
| Frontend | React + Vite | URL pública y build exitoso |
| Backend | FastAPI | URL pública y `/health` HTTP 200 |
| Base de datos | MySQL 8.4 | Versión, migraciones y respaldo |
| Archivos públicos | Volumen persistente | Dirección pública e integridad |
| Archivos privados | Volumen privado | Acceso solo por seguimiento autorizado |
| Mensajería | SMTP | Prueba real de registro o recuperación |

## 5. Puerta de despliegue

El despliegue público tiene evidencia de salud HTTP, release y smoke test. La aceptación todavía requiere completar:

- [x] URL pública del frontend y del backend.
- [x] HTTPS válido en ambas URLs.
- [x] Recorrido público de lectura: bundle frontend, CORS, lista de tiendas y catálogo.
- [x] Separación de configuración demostrada en `BACKEND/.env` y `deploy/render.yaml`; healthcheck y CORS validan la configuración pública no secreta.
- [x] Versión reconciliada: último release automatizado registrado y healthcheck público reportan `1.0.0`; `v1.1.0` queda como publicación histórica del acta.
- [x] Decisión: staging independiente no requerido para esta demostración (responsable del proyecto, 2026-12-09).
- [x] Bitácora de producción revisada y verificada después de reconciliar: 17/17 versiones registradas.
- [x] Esquema comparado con los resultados de `010` y `013`–`016`; se comprobó que los cambios ya estaban presentes y las operaciones de datos no afectarían filas.
- [x] Definir el flujo futuro de migraciones: job protegido de GitHub Actions antes del despliegue de Render.
- [ ] Configurar secretos de conexión y revisores/aprobación en el environment `produccion`; probar el job sin cambios pendientes antes de depender de él para un cambio de esquema.
- [x] Healthcheck aprobado y MySQL responde.
- [x] Prueba de humo del último despliegue registrada: 9/9 aprobadas.
- [ ] Recorrido completo de pedido y gestión en producción: pendiente de ejecutar con una tienda autorizada y una sesión válida de su propietario. No se creó ningún pedido de prueba.
- [x] Correo real: no probado en Render free; limitación SMTP saliente aceptada y documentada por el responsable.
- [x] Respaldo y restauración documentados en el procedimiento de recuperación.
- [ ] Acta de aceptación.

## 6. Despliegue inicial

1. Crear las variables del ambiente objetivo.
2. Construir frontend y backend desde una revisión etiquetada.
3. Crear base de datos separada.
4. Ejecutar migraciones antes de iniciar el backend.
5. Levantar frontend y backend.
6. Configurar HTTPS y CORS.
7. Ejecutar prueba de humo.
8. Ejecutar pruebas funcionales con datos simulados.
9. Registrar versión y capturas.
10. Comunicar la URL final.

## 7. Actualización

1. Detener liberaciones si hay una incidencia crítica.
2. Crear respaldo.
3. Revisar migraciones compatibles.
4. Desplegar backend y migraciones.
5. Desplegar frontend.
6. Ejecutar pruebas de humo.
7. Mantener la versión anterior disponible para reversión.

## 8. Reversión

1. Retornar al despliegue anterior.
2. Restaurar los archivos persistentes si fueron modificados.
3. Restaurar la base solo si existe una migración incompatible.
4. Validar `/health` y el recorrido principal.
5. Registrar el incidente y el tiempo de recuperación.

## 9. Evidencias mínimas para la presentación

- Captura del panel del proveedor con frontend y backend desplegados.
- Captura HTTPS en el navegador.
- Captura de variables por ambiente con los valores sensibles ocultos.
- Registro de migraciones.
- Captura del correo recibido.
- Captura de prueba de pedido y cambio de estado.
- Captura del respaldo y restauración.

No se deben pegar contraseñas, claves SMTP ni datos reales de clientes en el documento.
