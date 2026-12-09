# Informe final de verificación de calidad

- **Proyecto:** Districarnes IMO
- **Fecha de verificación:** 2026-12-09
- **Rama local verificada:** `develop`
- **Versión observada en producción:** `1.0.0`

## 1. Resumen

La verificación local y la ejecución CI #13 aprobaron las 94 pruebas backend, el mínimo de 80 % de cobertura, Ruff, ESLint y el build frontend. La consulta pública de solo lectura confirmó frontend y API por HTTPS, el origen CORS del frontend y las rutas públicas de tiendas/catálogo; la API reportó MySQL sano. No se escribieron datos ni se crearon pedidos en producción.

La evidencia no cierra por sí sola toda la aceptación: falta confirmar en el proveedor la configuración separada por ambiente, las migraciones aplicadas y la revisión activa, y resolver la discrepancia de versión documentada. El responsable del proyecto aprobó las condiciones de uso y tratamiento de datos; staging se declaró no requerido para esta demostración y SMTP se aceptó como limitación conocida.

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
| Alta | El documento de condiciones de uso y datos personales | Aprobado por el responsable del proyecto, 2026-12-09; no es dictamen jurídico | Conservar el registro de aprobación y realizar revisión legal si se requiere para operación comercial |
| Media | Los manuales no contienen capturas nuevas vinculadas a la aplicación activa | Pendiente | Capturar la versión actual y anexar imágenes en ambos manuales |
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

## 9. Conclusión

Los controles locales y CI cumplen el umbral acordado: **94 pruebas aprobadas, 80.4 % de cobertura de líneas, Ruff y ESLint aprobados, build frontend y prueba de humo exitosos**. La publicación tiene disponibilidad HTTPS, conexión a MySQL y una ruta pública de lectura frontend-API verificadas en la fecha indicada. Para cerrar los ítems tratados faltan la evidencia del panel y migraciones, y la reconciliación de la versión desplegada con el acta histórica. Las condiciones de uso fueron aprobadas por el responsable, staging no se requiere para esta demostración y SMTP queda aceptado como limitación conocida.
