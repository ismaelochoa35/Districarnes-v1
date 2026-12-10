# Acta de Entrega — Districarnes IMO

| Campo | Valor |
|-------|-------|
| Proyecto | Districarnes IMO |
| Cliente (organización) | Districarnes IMO |
| Equipo que entrega | Ismael Ochoa |
| Fecha | 2026-07-15 |
| Lugar o medio | Virtual / Presencial |

---

## 1. Alcance entregado

| Funcionalidad | Requisito | Caso de aceptación | Estado |
|--------------|-----------|-------------------|--------|
| Catálogo público de carnicerías | Clientes exploran tiendas y productos sin cuenta | A-01, A-02 | ✅ Aceptada |
| Carrito y pedidos | Clientes hacen pedidos con seguimiento por correo | A-03, A-04, A-05 | ✅ Aceptada |
| Panel de carnicero | Propietarios gestionan catálogo, pedidos y perfil | A-06, A-07, A-08 | ✅ Aceptada con observación¹ |
| Autenticación segura | Acceso protegido por sesión; rutas sin sesión redirigen | A-09 | ✅ Aceptada |
| Inventario transaccional | Stock se descuenta al confirmar y se devuelve al cancelar | — | ✅ Aceptada |
| Respaldo cifrado automático | Respaldo diario con restic, 3-2-1, restauración < RTO | — | ✅ Aceptada |
| CI/CD | Pipeline automatizado desde etiqueta hasta producción | — | ✅ Aceptada |
| Monitoreo | Uptime Kuma con 3 monitores y alertas | — | ✅ Aceptada |

> ¹ El envío de correos de notificación falla en Render free tier (SMTP saliente bloqueado). La operación del pedido es funcional; el panel muestra advertencia. Requiere plan pagado ($7/mes) o proveedor SMTP por API (Brevo) para resolverse.

**Versión del software:** 1.1.0 · **Etiqueta Git:** `v1.1.0` · **Imagen:** `ghcr.io/ismaelochoa35/districarnes-backend:v1.1.0`

---

## 2. Ambientes

| Ambiente | Dónde | URL |
|---------|-------|-----|
| Producción — Frontend | Render Static Site | https://districarnes-frontend.onrender.com |
| Producción — Backend | Render Web Service | https://districarnes-backend.onrender.com |
| Producción — Base de datos | Aiven for MySQL | `districarnes-db-districarnes.i.aivencloud.com:22600` |
| Monitoreo | Uptime Kuma local | http://localhost:3001 |
| Código fuente | GitHub | https://github.com/ismaelochoa35/Districarnes-v1 |
| Registro de imágenes | GHCR | `ghcr.io/ismaelochoa35/districarnes-backend` |

---

## 3. Documentación entregada

| Documento | Versión | Ubicación |
|-----------|---------|-----------|
| Plan de Implantación (secciones 1–10) | 1.1 | `docs/implantacion/` |
| Guía rápida | 1.1.0 | `docs/ayuda/guia-rapida.md` |
| Preguntas frecuentes | 1.1.0 | `docs/ayuda/preguntas-frecuentes.md` |
| Runbook — Salud en rojo | 1.0 | `docs/runbooks/salud-en-rojo.md` |
| Runbook — Respaldo no llegó | 1.0 | `docs/runbooks/respaldo-no-llego.md` |
| Registro del simulacro cruzado | — | `docs/implantacion/registro-simulacro.md` |

---

## 4. Resultado de las pruebas de aceptación

**Decisión: Aceptado con observación**

| Defecto abierto | Severidad | Fecha de corrección comprometida |
|----------------|-----------|----------------------------------|
| SMTP bloqueado en Render free tier — notificaciones por correo no funcionan en producción | Menor | Al contratar plan pagado de Render o migrar a Brevo API |

---

## 5. Resultado del simulacro cruzado

| Campo | Valor |
|-------|-------|
| Equipo que instaló | Ismael Ochoa (WSL2 limpio) |
| Duración | 18 minutos |
| Huellas | Idénticas |
| Desviaciones corregidas en el plan v1.1 | 2 (ver `registro-simulacro.md`) |
| Resultado | **Superado** |

---

## 6. Transferencia de accesos

| Acceso | Cómo se transfiere | Fecha | ¿Rotado después? |
|--------|------------------|-------|-----------------|
| Repositorio GitHub | Agregar colaborador en GitHub Settings | Al firmar | No aplica (propietario único) |
| Render (backend + frontend) | Invitar miembro en Render Team Settings | Al firmar | — |
| Aiven (base de datos) | Invitar usuario en Aiven Console → Team | Al firmar | — |
| Contraseñas BD, restic, SMTP | Gestor de contraseñas compartido (Bitwarden) | Al firmar | Sí — rotar tras transferencia |
| Dominio (cuando se compre) | Transferir en panel del registrador | Al comprar | — |

---

## 7. Niveles de servicio acordados

| Nivel de servicio | Compromiso | Cómo se mide |
|------------------|-----------|-------------|
| Disponibilidad mensual | 95 % (limitado por free tier Render — arranques en frío) | Uptime Kuma — monitor "Salud API" |
| Horario de soporte | Lunes–viernes 8:00 a.m. – 8:00 p.m. (hora Colombia) | — |
| Primera respuesta P1 | 30 minutos | Tiempo desde reporte hasta primer comentario en issue |
| Solución P1 | 2 horas | Tiempo desde reporte hasta servicio restaurado |
| Primera respuesta P2 | 2 horas | Ídem |
| Solución P2 | 8 horas | Ídem |
| Primera respuesta P3 | 1 día hábil | Ídem |
| Solución P3 | 3 días hábiles | Ídem |
| RPO | 24 horas | Fecha del último respaldo exitoso en Uptime Kuma |
| RTO | 4 horas | Tiempo de restauración probado: 18 min (muy por debajo) |
| Ventana de mantenimiento | Primer domingo del mes, 10:00 p.m. – 12:00 a.m. | Notificación con 48h de anticipación |

---

## 8. Garantía

| Campo | Valor |
|-------|-------|
| Duración | 30 días calendario desde la fecha de entrega |
| Cubre | Corrección de defectos encontrados en las pruebas de aceptación; fallas en funcionalidades entregadas |
| No cubre | Nuevas funcionalidades; fallas causadas por cambios en proveedores externos (Render, Aiven); limitaciones del plan gratuito ya documentadas |

---

## 9. Pendientes

| Pendiente | Responsable | Fecha |
|-----------|------------|-------|
| Resolver SMTP — migrar a Brevo API o contratar Render plan pagado | Ismael Ochoa | Próximo sprint |
| Comprar dominio (`districarnes.com` o similar) y actualizar DNS | Ismael Ochoa | Al definir presupuesto |
| Actualizar URLs en `s03-hosting-y-dominio.md` con dominio real | Ismael Ochoa | Al comprar dominio |
| Configurar repositorio externo para restic (S3 / Cloudflare R2) — copia 3 del 3-2-1 | Ismael Ochoa | Semana siguiente |
| Evidencia del servidor Linux en VM del laboratorio (sección 5.2) | Ismael Ochoa | En clase |

---

## 10. Firmas

| Rol | Firma | Fecha |
|-----|-------|-------|
| Entrega (equipo) | | |
| Recibe (cliente) | | |
| Testigo (instructor) | | |

---

## Anexo — Actualización posterior del despliegue (2026-12-09)

Este anexo complementa el acta fechada **2026-07-15** y no modifica sus registros históricos.

- La publicación por etiqueta [`v1.1.0`](https://github.com/ismaelochoa35/Districarnes-v1/actions/runs/48375105574) se construyó desde el commit `3f4698434e86a8446852f5aca7dde987865d8b4c`.
- La ejecución posterior [Release #2](https://github.com/ismaelochoa35/Districarnes-v1/actions/runs/48379807296) volvió a construir desde el mismo commit, publicó `v1.0.0`, disparó Render y aprobó el healthcheck y la prueba de humo **9/9**.
- La verificación pública del 2026-12-09 reportó `version: 1.0.0` y MySQL `ok`. Por tanto, `v1.1.0` en el cuerpo original describe una publicación anterior; el último despliegue automatizado registrado fue `v1.0.0`.
- La [ejecución CI #15](https://github.com/ismaelochoa35/Districarnes-v1/actions/runs/48430367788) aprobó el servicio de migraciones contra una base MySQL limpia de pruebas. En la consulta de Aiven del **2026-12-09**, la bitácora inicial tenía 12 de las 17 versiones (`000`–`009` y `011`–`012`). Se verificó que el esquema productivo ya coincidía con los resultados de las cinco faltantes y que sus operaciones de datos no afectarían filas. Se añadieron manualmente a `schema_migrations` `010_soporte_pago_pedido.sql` y `013`–`016`; la consulta posterior devolvió las 17 versiones. Aiven asignó `2026-12-10 03:49:18` a esas cinco entradas. Esas fechas registran una reconciliación de bitácora, no la ejecución original de los cinco SQL. No se ejecutó DDL ni se modificaron datos de negocio. El flujo de Render aún requiere un proceso explícito para las migraciones de futuras versiones.
- La separación de configuración se demuestra mediante `BACKEND/.env` para desarrollo local y `deploy/render.yaml` para Render. Los valores secretos del proveedor no se consultaron ni se incluyen en este anexo.
