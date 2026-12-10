# Informe final de verificación de calidad

- **Proyecto:** Districarnes IMO
- **Fecha de verificación:** 2026-12-09
- **Rama local verificada:** `develop`
- **Versión observada en producción:** `1.0.0`

## 1. Resumen

La verificación local y las ejecuciones CI #13, #18 y #19 aprobaron las 94 pruebas backend, el mínimo de 80 % de cobertura, Ruff, ESLint y el build frontend. CI #18 en `develop` y CI #19 en `main` también aprobaron la construcción de la imagen y la prueba de humo. La consulta pública de solo lectura confirmó frontend y API por HTTPS, el origen CORS del frontend y las rutas públicas de tiendas/catálogo; la API reportó MySQL sano. No se crearon pedidos ni se modificaron datos de negocio en producción; sí se reconciliaron cinco filas de `schema_migrations`, documentadas abajo.

La bitácora de Aiven se reconcilió y la consulta posterior devolvió las 17 versiones. Las cinco entradas que faltaban se agregaron después de comprobar que los resultados de esquema correspondientes ya estaban presentes y que las operaciones de datos pendientes no modificarían filas. No se ejecutaron los cinco archivos SQL; el timestamp nuevo representa la reconciliación del registro, no una ejecución original. La separación de configuración está respaldada por los archivos locales/Render y la verificación pública de healthcheck/CORS. La versión se reconcilió con los registros de release; el responsable aprobó las condiciones de uso, staging se declaró no requerido y SMTP se aceptó como limitación conocida.

## Evidencia para la lista T7

| Ítem | Evidencia |
|---|---|
| D1 #2 — Plan de implantación | [Plan de implantación](../implantacion/plan-implantacion.md): secuencia, responsables, entregables y criterios de éxito. |
| D3 #7 — Despliegue | Verificación pública HTTPS/healthcheck y versión en este informe; [plan de despliegue y ambientes](../implantacion/plan-despliegue-ambientes.md). |
| D4 #10 — Aseguramiento de calidad | [Plan de aseguramiento de calidad](./plan-aseguramiento-calidad.md): estándares, métricas, herramientas y puerta de liberación. |
| D4 #11 — Verificación final | Este informe y las ejecuciones CI #18 (`develop`) y #19 (`main`), ambas exitosas. |
| D2 #3 — Prueba integrada de negocio | Sigue pendiente: no se creó un pedido de producción ni se completó el recorrido autorizado de gestión. |

## 2. Herramientas y resultados

| Verificación | Resultado | Evidencia |
|---|---|---|
| Pruebas backend | **94 aprobadas** | `unittest` |
| Cobertura backend | **80.4 %** | `coverage.py`, cobertura de líneas |
| Análisis estático Python | **Aprobado** | `ruff check app tests` |
| Análisis estático React/JavaScript | **Aprobado** | `pnpm lint` |
| Build frontend | **Aprobado** | `pnpm build`; Vite transformó 46 módulos |
| Frontend desplegado | **HTTP 200** | HTTPS validado el 2026-12-09 |
| API y base de datos desplegadas | **HTTP 200; MySQL `ok`** | `GET /health` por HTTPS el 2026-12-09 |
| Integración pública de solo lectura | **Aprobada** | Bundle de producción apunta a la API; GET de tiendas y catálogo con CORS del frontend |
| Último despliegue automatizado registrado | **`v1.0.0`, smoke test 9/9** | Workflow Release #2; commit fuente `3f469843`; Render healthcheck HTTP 200 |
| CI final `develop` | **Aprobada** | [CI #18](https://github.com/ismaelochoa35/Districarnes-v1/actions/runs/48470734057): análisis, pruebas/cobertura, build y prueba de humo |
| CI final `main` | **Aprobada** | [CI #19](https://github.com/ismaelochoa35/Districarnes-v1/actions/runs/48470738658): análisis, pruebas/cobertura, build y prueba de humo |
| Separación de ambientes | **Documentada y comprobada parcialmente** | `.env` local ignorado por Git, `deploy/render.yaml` versionado, healthcheck y CORS públicos |

La cobertura se midió con **Coverage.py**, ejecutando la suite de pruebas automatizadas de Python con `unittest`. Coverage.py registra qué líneas del código de la aplicación se ejecutan mientras corren las pruebas y luego calcula el porcentaje sobre las líneas ejecutables detectadas. El alcance es `BACKEND/app`; se excluyen únicamente `app/create_merchant_admin.py` y `app/seed_demo_merchants.py`, utilidades operativas de administración/carga inicial. La medición es de líneas, no de ramas (`branch = false` en `pyproject.toml`).

## 3. Pruebas backend y cobertura

Ejecutado desde la carpeta `BACKEND`, en este orden:

```powershell
uv run --locked coverage erase
uv run --locked coverage run -m unittest discover -s tests
uv run --locked coverage report
```

`coverage erase` elimina datos de una medición anterior para evitar mezclarlos; `coverage run` ejecuta y descubre las pruebas de `tests` mediante `unittest` mientras recopila las líneas ejecutadas; `coverage report` calcula y muestra el resumen. El alcance y las exclusiones están configurados en `[tool.coverage.run]` de `pyproject.toml`, y `[tool.coverage.report]` fija el mínimo requerido en 80 %.

Resultado de esa ejecución:

```text
Ran 94 tests
OK
TOTAL: 1945 statements, 381 missed, 80.4%
```

De las 1,945 líneas ejecutables contabilizadas, se cubrieron 1,564 y quedaron 381 sin ejecutar: `1,564 / 1,945 × 100 = 80.4 %` (redondeado a un decimal). El umbral mínimo de 80 % está configurado en `pyproject.toml`; `coverage report` devuelve error si no se alcanza.

## 4. Análisis estático y build

Ejecutado desde `BACKEND`:

```powershell
uv run --locked ruff check app tests
```

Resultado: `All checks passed!`

Ejecutado desde `FRONTEND`:

```powershell
pnpm lint
pnpm build
```

ESLint no reportó errores y Vite completó el build de producción. GitHub Actions CI #13 ejecutó y aprobó Ruff, pruebas y cobertura backend (mínimo 80 %), ESLint y build frontend para el commit `1a00292cd851142b88db337cb41cccfa0a6e0277`.

## 5. Verificación pública e integración de solo lectura

Comprobaciones HTTPS de solo lectura realizadas el 2026-12-09:

| Solicitud | Resultado |
|---|---|
| `https://districarnes-frontend.onrender.com/` | HTTPS validado, HTTP 200 |
| Bundle JavaScript del frontend | Contiene la URL de la API de producción |
| `https://districarnes-backend.onrender.com/health` | HTTPS validado, HTTP 200 |
| Dependencia MySQL del healthcheck | `database.status: ok` |
| Versión devuelta por la API | `1.0.0` |
| `GET /api/v1/stores` con origen del frontend | HTTP 200; 301 tiendas; `Access-Control-Allow-Origin` coincide con el frontend |
| `GET /api/v1/stores/{slug}/catalog` | HTTP 200 para una tienda pública |

Esto comprueba conectividad y lectura de catálogo entre el frontend publicado y la API, pero no sustituye pruebas de escritura ni demuestra todos los recorridos de negocio. No se crearon pedidos ni se enviaron correos en producción. La reconciliación de `schema_migrations` está descrita abajo. La verificación tampoco confirma los valores secretos dentro del panel de Render ni la existencia de un ambiente staging independiente.

El recorrido de pedido/gestión no se ejecutó: para no crear un pedido visible en una tienda real sin sesión de propietario confirmada, se detuvo la prueba cuando el inicio de sesión del panel respondió “Correo o contraseña incorrectos”. No se intentaron más credenciales ni se creó ningún pedido. Para terminar la evidencia, usar una tienda de prueba o una tienda cuyo responsable autorice expresamente el registro y gestionar el pedido con una sesión válida. El historial de cliente por código también depende del envío de correo, actualmente limitado por SMTP.

### Historial de release y conciliación de versión

- La ejecución [Release por etiqueta `v1.1.0`](https://github.com/ismaelochoa35/Districarnes-v1/actions/runs/48375105574) construyó esa imagen desde el commit `3f4698434e86a8446852f5aca7dde987865d8b4c` y terminó con healthcheck y prueba de humo aprobados.
- La ejecución [Release manual #2](https://github.com/ismaelochoa35/Districarnes-v1/actions/runs/48379807296) fue posterior: desde ese mismo commit construyó la imagen `v1.0.0`, disparó el despliegue en Render y aprobó healthcheck y smoke test **9/9**.
- La consulta pública más reciente devuelve `version: 1.0.0` y MySQL `ok`. Por lo tanto, `v1.1.0` en el acta fechada 2026-07-15 es la versión de una publicación anterior; el último despliegue automatizado registrado y la API pública indican `1.0.0`. El acta se conserva como histórico.

### Migraciones de producción

El repositorio contiene 17 migraciones SQL. La [ejecución CI #15](https://github.com/ismaelochoa35/Districarnes-v1/actions/runs/48430367788) probó el servicio `migrate` contra MySQL limpio, pero eso no refleja por sí solo el estado de Aiven. La consulta inicial de solo lectura del **2026-12-09** encontró 12 registros (`000`–`009` y `011`–`012`). Se compararon los resultados de las cinco migraciones ausentes con el esquema productivo: la columna de comprobante y la de horarios tienen las definiciones esperadas; no hay tiendas activas sin horarios ni indicadores que `014` cambiaría; la tabla de códigos y el índice de `015` coinciden con la definición esperada; el ENUM de `pedidos.estado` ya coincide con `016` y no hay pedidos. Con esas comprobaciones, se añadieron a `schema_migrations` las entradas `010_soporte_pago_pedido.sql`, `013_horarios_aproximados.sql`, `014_horarios_permanentes.sql`, `015_historial_y_correos_cliente.sql` y `016_eliminar_estado_listo.sql`. La verificación posterior devolvió 17 filas; Aiven asignó `2026-12-10 03:49:18` a las cinco entradas nuevas. Esas filas documentan una **reconciliación de bitácora**, no una afirmación de que los cinco archivos SQL se ejecutaran en esa fecha. No se ejecutó DDL ni se modificaron datos de negocio. El workflow Release ahora define un job de migración previo al deploy; requiere configurar y probar los secretos y protección del environment `produccion`.

## 6. Pruebas funcionales cubiertas por el conjunto local

- Directorio, catálogo y productos.
- Autenticación, sesión y permisos del propietario.
- Registro, verificación de correo y recuperación de contraseña.
- Creación, consulta, cancelación y seguimiento de pedidos.
- Historial por correo y vinculación de códigos antiguos.
- Reserva y liberación de inventario.
- Registro de pagos y soporte privado.
- Perfil, ubicación, horarios y catálogo de carnicería.
- Migraciones y configuración de base de datos.
- Respuestas de salud de la API.

## 7. Hallazgos pendientes o por reconciliar

| Prioridad | Hallazgo | Estado | Acción |
|---|---|---|---|
| Alta | El acta histórica indica `v1.1.0`; último release registrado y API pública indican `1.0.0` | Reconciliado | Conservar el acta como registro de la publicación anterior y el release #2 como despliegue posterior |
| Media | Separación de configuración local/Render | Demostrada por `.env` local ignorado por Git, Blueprint versionado y CORS/healthcheck; los secretos no se inspeccionaron | Mantener valores secretos fuera de Git y no anexarlos |
| Media | La bitácora inicialmente omitía cinco versiones aunque el esquema ya tenía sus resultados verificados | Reconciliado: 17/17 entradas; cinco agregadas manualmente a la bitácora con timestamp de reconciliación | Conservar la evidencia de comparación; no interpretar el nuevo timestamp como ejecución de los SQL |
| Alta | El job de migración ya está definido en Release, pero depende de secretos y protección del environment `produccion` | Configuración pendiente | Agregar `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` y `DB_NAME` como secretos del environment; configurar aprobadores; comprobar la corrida antes de una migración real |
| Alta | No se ejecutó el recorrido de pedido y gestión en producción | Pendiente de sesión y tienda de prueba autorizadas | Completarlo con propietario autenticado; no usar una carnicería real sin autorización y no simular pagos |
| Alta | El documento de condiciones de uso y datos personales | Aprobado por el responsable del proyecto, 2026-12-09; no es dictamen jurídico | Conservar el registro de aprobación y realizar revisión legal si se requiere para operación comercial |
| Media | Manual visual complementario | Fuera del alcance según indicación de la docente | No generar PDF ni capturas adicionales para este manual |
| Media | Render free tier tiene registrada una limitación de SMTP saliente | Aceptada como limitación conocida por el responsable del proyecto, 2026-12-09 | Mantener la observación en la entrega; migrar a un proveedor por API si se requiere correo funcional |
| Media | Staging independiente para la demostración | Decidido: no se requiere, según responsable del proyecto, 2026-12-09 | Mantener separados los datos/configuración local y producción; no declarar staging desplegado |
| Media | Ejecución CI #13 del commit de entrega | Aprobada | Conservar el [resultado de GitHub Actions](https://github.com/ismaelochoa35/Districarnes-v1/actions/runs/48428833599) como evidencia |

## 8. Defectos resueltos y controles añadidos

- Se añadieron pruebas para flujos de registro/verificación, acceso a sesiones, catálogo, configuración de tienda, notificaciones y envío de correo simulado.
- Se corrigieron hallazgos de Ruff: imports no utilizados y lambdas asignadas.
- Se corrigieron hallazgos de ESLint en elementos JSX y dependencias de `useMemo`.
- Se configuraron cobertura, Ruff, ESLint, build y pruebas como puertas del workflow de CI.
- El workflow exige un mínimo de 80 % de cobertura backend.
- La [ejecución remota CI #13](https://github.com/ismaelochoa35/Districarnes-v1/actions/runs/48428833599) terminó correctamente para el commit `1a00292cd851142b88db337cb41cccfa0a6e0277` (2026-12-09): aprobaron análisis estático Python y JavaScript, 94 pruebas, cobertura mínima del 80 %, build frontend y prueba de humo.
- La [ejecución CI #15](https://github.com/ismaelochoa35/Districarnes-v1/actions/runs/48430367788) levanta el servicio `migrate` sobre MySQL limpio antes del backend; su aprobación valida la cadena en CI, no el estado de Aiven.
- Las ejecuciones [CI #18 en `develop`](https://github.com/ismaelochoa35/Districarnes-v1/actions/runs/48470734057) y [CI #19 en `main`](https://github.com/ismaelochoa35/Districarnes-v1/actions/runs/48470738658), ambas para el commit `5899b809`, aprobaron análisis estático Python y JavaScript, pruebas y cobertura mínima del 80 %, build frontend, construcción de imagen y prueba de humo.

## 9. Conclusión

Los controles locales y CI cumplen el umbral acordado: **94 pruebas aprobadas, 80.4 % de cobertura de líneas, Ruff y ESLint aprobados, build frontend y prueba de humo exitosos**. Las ejecuciones CI #18 (`develop`) y #19 (`main`) terminaron exitosamente e incluyen construcción de imagen y prueba de humo. El último release automatizado registrado y el healthcheck público indican `1.0.0`; `v1.1.0` queda identificado como publicación histórica. La configuración separada está respaldada por el `.env` local y el Blueprint de Render, con healthcheck/CORS públicos. En Aiven, las 17 versiones aparecen ahora en `schema_migrations`; cinco fueron reconciliadas después de verificar sus efectos existentes, sin ejecutar sus scripts ni modificar datos de negocio. El workflow Release ya define un job de migración anterior al deploy; falta configurar los secretos y protección de GitHub Environment, y verificar el job antes de la siguiente release.
