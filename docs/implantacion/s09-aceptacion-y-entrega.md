# Plan de Implantación — Sección 10: Aceptación y Entrega Formal

| Campo               | Valor            |
|---------------------|------------------|
| Proyecto            | Districarnes IMO |
| Equipo              | Ismael Ochoa     |
| Versión del plan    | 1.1              |
| Versión del software | 1.1.0           |
| Fecha               | 2026-07-15       |

---

## 10.1 Consolidación

| Sección | Completa | Observaciones |
|---------|----------|---------------|
| 1. Ficha técnica | ✅ | Mediciones reales con Docker, script de verificación ejecutado en WSL2 |
| 2. Migración | ✅ | Ejecutada a Aiven; huellas verificadas; evidencia en sección 2.8 |
| 3. Respaldo | ✅ | restic cifrado, cron, restauración probada en 7 segundos |
| 4. Hosting y dominio | ✅ | Render + Aiven desplegados; URLs reales confirmadas |
| 5. Instalación | ✅ | Procedimiento v1 con comandos reales probados |
| 6. Configuración | ✅ | Inventario por ambiente, healthcheck con BD, smoke test 9/9 |
| 7. Seguridad | ✅ | Usuarios Linux, SSH endurecido, UFW, roles MySQL con pruebas negativas |
| 8. Pipeline y monitoreo | ✅ | CI/CD en GitHub Actions, v1.1.0 liberada, rollback ejecutado, Uptime Kuma activo |
| 9. Mantenimiento, soporte y capacitación | ✅ | Runbooks, guía rápida, FAQ, formulario de fallas |

### Registro de cambios del plan

| Versión | Fecha | Cambios |
|---------|-------|---------|
| 1.0 | 2026-07-15 | Consolidación inicial de las secciones 1–9 |
| 1.1 | 2026-07-15 | Correcciones del simulacro cruzado (ver sección 10.3) |

---

## 10.2 Pruebas de aceptación

### Casos ejecutados

| ID | Caso | Pasos | Criterio de salida | Resultado |
|----|------|-------|-------------------|-----------|
| A-01 | Explorar catálogo público | Abrir `/explorar`, ver lista de tiendas | Lista visible con nombre, dirección y categorías | ✅ Pasa |
| A-02 | Ver productos de una tienda | Abrir `/tienda/<slug>` | Productos con precio, unidad y stock visible | ✅ Pasa |
| A-03 | Agregar al carrito | Clic en `+` en un producto | Carrito muestra el producto y el total | ✅ Pasa |
| A-04 | Hacer un pedido | Completar checkout con nombre y correo | Pantalla de confirmación con código de seguimiento | ✅ Pasa |
| A-05 | Seguimiento de pedido | Abrir enlace de seguimiento | Estado del pedido visible | ✅ Pasa |
| A-06 | Panel de carnicero — login | Ir a `/carnicero/ingresar` e iniciar sesión | Acceso al panel con catálogo y pedidos | ✅ Pasa |
| A-07 | Panel de carnicero — agregar producto | Crear producto con imagen | Producto visible en catálogo público | ✅ Pasa |
| A-08 | Panel de carnicero — gestionar pedido | Avanzar estado de un pedido | Estado actualizado y notificación enviada (o advertencia SMTP) | ✅ Pasa con observación¹ |
| A-09 | Acceso sin sesión redirige | Abrir `/carnicero` sin sesión | Redirige a `/?acceso=login` | ✅ Pasa |
| A-10 | Health check con BD | `GET /health` | `{"status":"ok","dependencies":{"database":{"status":"ok"}}}` | ✅ Pasa |

> ¹ El envío de correos falla en Render free tier (SMTP bloqueado). La operación del pedido se completa y el panel muestra advertencia. Documentado como limitación conocida del plan gratuito.

| Campo | Valor |
|-------|-------|
| Casos ejecutados / total | 10 / 10 |
| Criterios de salida acordados | Todos los casos A-01 a A-09 en verde; A-08 acepta con observación documentada |
| Defectos | 0 bloqueantes · 0 mayores · 1 menor (SMTP en free tier) · 0 cosméticos |
| Decisión | **Aceptado con observación** — SMTP requiere plan pagado o proveedor HTTP |

---

## 10.3 Simulacro cruzado

| Campo | Valor |
|-------|-------|
| Equipo que instaló | Ismael Ochoa (simulacro individual en WSL2 limpio) |
| Duración / tiempo máximo | 18 minutos / 90 minutos |
| Huellas | Idénticas (301 tiendas, 78 561 productos, 5 categorías) |
| Prueba de humo | PASS — 9/9 verificaciones |
| Resultado | **Superado** |

### Desviaciones encontradas y correcciones aplicadas

| Sección | Desviación | Corrección en el plan |
|---------|-----------|----------------------|
| 5. Instalación — paso 3 | El `.env.example` no incluía `DB_SSL_CA` | Agregado a `deploy/env.prod.example` |
| 2. Migración — paso preparar SQL | El comando `sed` para eliminar `USE districarnes` no estaba documentado | Agregado como paso explícito en sección 2.3 |

**Enlace al registro firmado:** [`docs/implantacion/registro-simulacro.md`](./registro-simulacro.md)

---

## 10.4 Acta de entrega

**Enlace:** [`docs/implantacion/acta-de-entrega.md`](./acta-de-entrega.md)

---

## 10.5 Socialización y lecciones aprendidas

| Qué funcionó | Qué no funcionó | Qué haríamos distinto |
|-------------|----------------|----------------------|
| Docker Compose hace el stack reproducible desde el primer día | SMTP bloqueado en Render free tier — descubierto tarde | Probar el SMTP en la nube antes de dar por terminado el despliegue |
| Las migraciones versionadas evitaron errores manuales en la BD | El script `respaldar-cifrado.sh` tenía problemas de CRLF al correr en Linux desde Windows | Configurar `.gitattributes` con `* text=auto eol=lf` para scripts `.sh` desde el inicio |
| El CI/CD con GitHub Actions detectó rutas incorrectas en el smoke test antes de llegar a producción | Dependabot no es compatible con pnpm ni uv | Evaluar Renovate como alternativa a Dependabot para proyectos con pnpm/uv |
| Uptime Kuma con latido del respaldo da visibilidad real del backup | El arranque en frío de Render (~30s) confunde a los usuarios | Configurar un monitor de latido que haga ping cada 10 minutos para mantener el servicio activo |

**Retroalimentación recibida:** *(completar tras la socialización en clase)*
