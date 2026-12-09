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
