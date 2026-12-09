# Plan de despliegue y ambientes — Districarnes IMO

**Estado:** documento de preparación; requiere evidencias reales para aprobar D3.

## 1. Objetivo

Dejar el sistema disponible fuera del equipo local, con ambientes diferenciados y configuración reproducible.

## 2. Ambientes

| Ambiente | URL o puerto | Rama | Base de datos | Uso |
|---|---|---|---|---|
| Desarrollo local | `localhost:5173` y `localhost:8000` | Rama de trabajo | Contenedor local | Desarrollo y depuración |
| Pruebas/Staging | No se habilitará para esta demostración | — | No aplica | No requerido según decisión del responsable del proyecto, 2026-12-09 |
| Producción | [Frontend en Render](https://districarnes-frontend.onrender.com/) y [API en Render](https://districarnes-backend.onrender.com/) | Despliegue activo; confirmar etiqueta/commit en Render | Aiven for MySQL | Uso público |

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

Esta comprobación demuestra disponibilidad pública, conexión de lectura del catálogo desde el frontend hacia la API y conexión de la API con MySQL en el momento de la consulta. No demuestra el envío de correo ni un recorrido de compra que escriba datos. No se enviaron pedidos de prueba a producción.

La separación local/producción está descrita mediante variables propias por ambiente. Falta adjuntar una captura actual de la configuración del proveedor con los valores secretos ocultos y confirmar en Render el commit o etiqueta que está activo. El endpoint de salud reporta `1.0.0`; debe reconciliarse con la etiqueta `v1.1.0` consignada en el acta histórica antes de identificar la versión de entrega.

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

El despliegue público tiene evidencia de salud HTTP; la aceptación de ambiente todavía requiere completar o adjuntar:

- [x] URL pública del frontend y del backend.
- [x] HTTPS válido en ambas URLs.
- [x] Recorrido público de lectura: bundle frontend, CORS, lista de tiendas y catálogo.
- [ ] Captura de variables separadas por ambiente, con secretos ocultos.
- [ ] Confirmación del commit o etiqueta activa en Render.
- [x] Decisión: staging independiente no requerido para esta demostración (responsable del proyecto, 2026-12-09).
- [ ] Evidencia de migraciones aplicadas en producción.
- [x] Healthcheck aprobado y MySQL responde.
- [ ] Prueba completa de recorridos de negocio contra la API publicada; no se ejecutaron operaciones de escritura en producción.
- [ ] Prueba de correo real.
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
