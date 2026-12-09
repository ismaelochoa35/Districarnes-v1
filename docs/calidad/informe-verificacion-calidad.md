# Informe final de verificación de calidad

- **Proyecto:** Districarnes IMO
- **Fecha de verificación:** 2026-12-09
- **Rama local verificada:** `develop`
- **Versión observada en producción:** `1.0.0`

## 1. Resumen

La verificación local aprobó las 94 pruebas backend, alcanzó 80.4 % de cobertura de líneas del código de ejecución, pasó Ruff y ESLint y produjo el build frontend. La consulta pública de solo lectura confirmó frontend y API por HTTPS, el origen CORS del frontend y las rutas públicas de tiendas/catálogo; la API reportó MySQL sano. No se escribieron datos ni se crearon pedidos en producción.

La evidencia no cierra por sí sola toda la aceptación: falta confirmar en el proveedor la configuración separada por ambiente, las migraciones aplicadas y la revisión activa; resolver la discrepancia de versión documentada; obtener la revisión del responsable sobre las condiciones de uso y tratamiento de datos; decidir si se requiere staging y cómo atender la limitación SMTP conocida.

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

ESLint no reportó errores y Vite completó el build de producción. El árbol de trabajo incluye un job de calidad en CI para estos controles; su ejecución local está aprobada, pero GitHub todavía debe ejecutar la versión actualizada del workflow para que exista evidencia remota de Ruff, pruebas y cobertura.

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

Esto comprueba conectividad y lectura de catálogo entre el frontend publicado y la API, pero no sustituye pruebas de escritura ni demuestra todos los recorridos de negocio. No se crearon pedidos, no se modificaron datos ni se enviaron correos en producción. La verificación tampoco confirma la configuración de variables dentro del panel de Render, las migraciones aplicadas ni la existencia de un ambiente staging independiente.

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
| Alta | El healthcheck actual indica `1.0.0`, mientras el acta histórica registra la etiqueta `v1.1.0` | Pendiente | Confirmar en Render el commit/etiqueta activa y alinear la identificación de versión |
| Alta | La salud pública está confirmada, pero no se verificó en el panel la separación efectiva de variables por ambiente | Pendiente de evidencia | Adjuntar captura del proveedor ocultando valores sensibles |
| Alta | No se obtuvo evidencia del estado de las migraciones en producción | Pendiente de acceso | Adjuntar historial o salida de migraciones del proveedor, sin exponer credenciales |
| Alta | El documento de condiciones de uso y datos requiere revisión del responsable legal o administrativo | Pendiente de aprobación responsable | Registrar persona revisora, fecha, decisión y observaciones |
| Media | Los manuales no contienen capturas nuevas vinculadas a la aplicación activa | Pendiente | Capturar la versión actual y anexar imágenes en ambos manuales |
| Media | Render free tier tiene registrada una limitación de SMTP saliente | Aceptada como limitación conocida por el responsable del proyecto, 2026-12-09 | Mantener la observación en la entrega; migrar a un proveedor por API si se requiere correo funcional |
| Media | Staging independiente para la demostración | Decidido: no se requiere, según responsable del proyecto, 2026-12-09 | Mantener separados los datos/configuración local y producción; no declarar staging desplegado |
| Media | La ejecución remota CI más reciente terminó correctamente, pero ejecutó el job de construcción y prueba de humo, no el nuevo job local de calidad | Evidencia parcial | Publicar el cambio del workflow con autorización y conservar una ejecución que incluya análisis y cobertura |

## 8. Defectos resueltos y controles añadidos

- Se añadieron pruebas para flujos de registro/verificación, acceso a sesiones, catálogo, configuración de tienda, notificaciones y envío de correo simulado.
- Se corrigieron hallazgos de Ruff: imports no utilizados y lambdas asignadas.
- Se corrigieron hallazgos de ESLint en elementos JSX y dependencias de `useMemo`.
- Se configuraron cobertura, Ruff, ESLint, build y pruebas como puertas del workflow de CI.
- El workflow exige un mínimo de 80 % de cobertura backend.
- La [ejecución remota CI #11](https://github.com/ismaelochoa35/Districarnes-v1/actions/runs/48408684413) terminó correctamente para el commit `56354a65f09c9e091e4a28a04c9b53a61fa2b3dc` (2026-12-09); sus jobs corresponden a construcción y prueba de humo. No se considera evidencia remota del job de calidad añadido en el árbol local de trabajo.

## 9. Conclusión

Los controles locales de calidad cumplen el umbral acordado: **94 pruebas aprobadas, 80.4 % de cobertura de líneas, Ruff y ESLint aprobados y build frontend exitoso**. La publicación tiene disponibilidad HTTPS, conexión a MySQL y una ruta pública de lectura frontend-API verificadas en la fecha indicada. Para cerrar la evidencia de los ítems tratados faltan la revisión responsable del documento de datos, la evidencia del panel y migraciones, la reconciliación de versión, la decisión sobre staging, una ejecución remota del job de calidad actualizado y la aceptación o corrección de SMTP.
