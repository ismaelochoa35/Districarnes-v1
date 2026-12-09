# Plan de Implantación — Sección 2, 3 y 5

| Campo    | Valor                        |
|----------|------------------------------|
| Proyecto | Districarnes IMO             |
| Equipo   | Ismael Ochoa                 |
| Fecha    | 2026-07-15                   |

---

## 2. Plan de migración de datos

### 2.1 Objetivo medible

Migrar el 100 % de las carnicerías válidas del directorio origen (archivo SQL proporcionado por el cliente) a la tabla `tiendas`, y el 100 % de los productos válidos del catálogo Districarnes IMO a la tabla `productos`, con reporte de rechazos revisado antes de la puesta en marcha, en un tiempo máximo de 2 horas, sin modificar los registros de demostración ya existentes en la base.

### 2.2 Inventario de origen

| Origen | Formato | Volumen estimado | Responsable de entregarlo | Estado de calidad |
|--------|---------|-----------------|--------------------------|-------------------|
| Directorio de carnicerías de Bogotá (compilado manualmente) | Script SQL (`000_carnicerias_bogota.sql`) | ~302 tiendas, 18 localidades | Ismael Ochoa | Completo; sin coordenadas en algunos registros, sin teléfono ni correo |
| Catálogo de productos Districarnes IMO | Script SQL (`002_catalogo_demo_carnicerias.sql`) | ~78 000 productos distribuidos entre tiendas demo | Ismael Ochoa | Precios y stock de demostración, no representan inventario real del cliente |
| Imágenes de perfil de tiendas | Volumen Docker `store_media` | ~307 KB actuales | Ismael Ochoa | Solo las tiendas que el propietario ha personalizado |
| Soportes de pagos | Volumen Docker `private_store_media` | ~428 KB actuales | Ismael Ochoa | Privados; solo accesibles por código de seguimiento |

### 2.3 Estrategia

**Estrategia de corte:** big bang, en una sola ventana de mantenimiento.

**Justificación:** el volumen de datos es pequeño (~302 tiendas, ~78 000 productos), no hay usuarios activos en producción aún, y los scripts SQL de migración ya están versionados y probados en Docker Compose. No tiene sentido dividir en fases.

**Ventana de mantenimiento propuesta:** día no hábil (sábado), entre las 10:00 p. m. y las 12:00 a. m. (2 horas). Si supera las 2 horas se activa el rollback.

### 2.4 Tabla de mapeo

| Origen | Destino | Transformación | Regla de rechazo |
|--------|---------|----------------|-----------------|
| `nombre` (tienda) | `tiendas.nombre` | trim, máx. 120 caracteres | Vacío → rechazar |
| `slug` (tienda) | `tiendas.slug` | lowercase, espacios → guión, máx. 140 caracteres | Duplicado o vacío → rechazar |
| `direccion` | `tiendas.direccion` | trim, máx. 200 caracteres | Vacío → advertencia, no rechazar |
| `ciudad` | `tiendas.ciudad` | trim | Vacío → advertencia |
| `localidad` | `tiendas.localidad` | trim | Vacío → advertencia |
| `latitud` / `longitud` | `tiendas.latitud` / `tiendas.longitud` | validar rango (lat −90/90, lon −180/180) | Fuera de rango → NULL, registrar |
| `nombre` (producto) | `productos.nombre` | trim, máx. 100 caracteres | Vacío → rechazar |
| `precio` | `productos.precio` | decimal(10,2), ≥ 0 | Negativo o nulo → rechazar |
| `stock` | `productos.stock` | decimal(10,3), ≥ 0 | Negativo → rechazar |
| `unidad_medida` | `productos.unidad_medida` | enum: `kg`, `lb`, `unidad` | Valor fuera del enum → rechazar |
| `categoria_id` | `productos.categoria_id` | FK a `categorias` | ID inexistente → rechazar |
| `tienda_id` | `productos.tienda_id` | FK a `tiendas` | ID inexistente → rechazar |

### 2.5 Validaciones

| Validación | Consulta o método | Resultado esperado |
|------------|------------------|--------------------|
| Conciliación de tiendas | `SELECT COUNT(*) FROM tiendas` antes y después | después = antes + migradas; diferencia = rechazadas |
| Conciliación de productos | `SELECT COUNT(*) FROM productos` antes y después | después = antes + migrados; diferencia = rechazados |
| Slugs únicos | `SELECT slug, COUNT(*) FROM tiendas GROUP BY slug HAVING COUNT(*) > 1` | 0 filas |
| Precios negativos | `SELECT COUNT(*) FROM productos WHERE precio < 0` | 0 filas |
| Stock negativo | `SELECT COUNT(*) FROM productos WHERE stock < 0` | 0 filas |
| FK huérfanas productos→tienda | `SELECT COUNT(*) FROM productos p LEFT JOIN tiendas t ON p.tienda_id = t.id WHERE t.id IS NULL` | 0 filas |
| FK huérfanas productos→categoría | `SELECT COUNT(*) FROM productos p LEFT JOIN categorias c ON p.categoria_id = c.id WHERE c.id IS NULL` | 0 filas |
| Imágenes referenciadas existen | Comparar `logo_url` / `banner_url` / `imagen_url` contra archivos en `store_media` | 0 URLs rotas |

### 2.6 Rollback

**Criterio para ejecutar rollback:** alguna validación crítica falla (slugs duplicados, FK huérfanas, conteo de rechazos supera el 5 % del total) o se supera la ventana de 2 horas.

**Método principal:** restaurar el volcado completo tomado antes de iniciar la migración (`mysqldump` ejecutado como primer paso de la ventana), en una base limpia, y apuntar el backend a ella.

**Rol que decide:** Ismael Ochoa (propietario del proyecto).

### 2.7 Matriz de riesgos

| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|-------------|---------|-----------|
| Slug duplicado entre registros del origen | Media | Alto — falla la inserción | Script de pre-validación que detecta duplicados antes de migrar |
| Coordenadas fuera de rango (latitud/longitud) | Baja | Medio — el mapa no muestra la tienda | Insertar NULL y registrar en log; corregir manualmente después |
| Volumen `store_media` no copiado al servidor nuevo | Media | Alto — imágenes rotas en producción | Incluir copia del volumen en el procedimiento de instalación |
| Contraseñas en texto plano en el origen | No aplica | — | El sistema ya almacena solo hashes PBKDF2; no hay contraseñas en texto en los scripts |
| Fallo de Docker Compose durante la migración | Baja | Alto — base en estado inconsistente | El servicio `migrate` corre en transacciones; rollback automático ante error |

---

## 3. Plan de respaldo (v0)

### 3.1 Qué se respalda

| Elemento | Ubicación | Método | ¿Contiene datos personales? |
|----------|-----------|--------|-----------------------------|
| Base de datos `districarnes` | Volumen Docker `mysql_data` / servicio `database` | `mysqldump` completo | Sí — correos de administradores y clientes, historial de pedidos |
| Imágenes de perfil de tiendas | Volumen Docker `store_media` | copia de directorio (`tar`) | No |
| Soportes de pagos | Volumen Docker `private_store_media` | copia de directorio (`tar`) | Sí — comprobantes de pago con datos del cliente |
| Código fuente | Repositorio Git | `git push` al repositorio remoto | No |

### 3.2 Objetivos

| RPO | RTO | Justificación |
|-----|-----|---------------|
| 24 horas | 4 horas | El cliente pierde máximo un día de pedidos y catálogo si falla el servidor; 4 horas es el tiempo razonable para restaurar en un servidor nuevo con Docker instalado |

### 3.3 Política

| Aspecto | Decisión |
|---------|----------|
| Tipo | Completo (la base es pequeña; incrementales no justifican la complejidad) |
| Frecuencia y hora | Diario, 2:00 a. m. (hora de menor tráfico) |
| Retención | 7 respaldos diarios + 4 semanales (domingo) + 3 mensuales |
| Copia 1 — ubicación y medio | Mismo servidor, directorio `/var/backups/districarnes/` |
| Copia 2 — ubicación y medio | Equipo local del administrador (descarga manual semanal o `rsync` automático) |
| Copia 3 — fuera del sitio | Almacenamiento en nube (bucket S3 o Google Drive) — a implementar en semana 6 |
| Cifrado | A implementar en semana 6 con `gpg` o `age`; por ahora los archivos no se cifran |
| Responsable (rol) | Ismael Ochoa |

### 3.4 Procedimiento de restauración

1. **Detectar y decidir:** verificar que la falla es real (base caída, datos corruptos o servidor perdido) y autorizar la restauración. Registrar hora de inicio.
2. **Contener:** detener los servicios (`docker compose down`) para evitar escrituras adicionales sobre datos corruptos.
3. **Elegir el respaldo:** seleccionar el respaldo más reciente cuya firma SHA-256 coincida con la registrada al momento del volcado.
4. **Respaldar el estado actual:** antes de restaurar, hacer un volcado del estado corrupto como evidencia (`mysqldump > estado_previo_$(date +%F).sql`).
5. **Restaurar:** inicializar un volumen MySQL vacío, levantar solo el servicio `database`, e importar el volcado (`mysql < respaldo.sql`). Restaurar también los volúmenes de medios desde el `tar` correspondiente.
6. **Verificar:** ejecutar las consultas de validación de la sección 2.5 y comparar conteos contra el log del respaldo.
7. **Reabrir y comunicar:** levantar todos los servicios (`docker compose up -d`), verificar el healthcheck, y notificar al cliente que el servicio está restaurado.
8. **Registrar:** documentar la causa, el respaldo usado, los conteos antes y después, y las horas de inicio y fin del incidente.

### 3.5 Evidencia de restauración

Restauración ejecutada el 2026-12-09 con `mysqldump` directo desde el contenedor `database` hacia una base de prueba `districarnes_restore_test`, y eliminada al finalizar la verificación.

| Tabla | Filas en producción | Filas restauradas |
|-------|--------------------|--------------------|
| tiendas | 302 | 302 |
| productos | 78 562 | 78 562 |
| pedidos | 11 | 11 |
| administradores | 307 | 307 |
| categorias | 5 | 5 |

Tiempo de restauración medido: < 30 segundos (base de desarrollo, ~249 MB de volumen MySQL).

### 3.6 Calendario de pruebas

| Prueba | Frecuencia | Responsable |
|--------|-----------|-------------|
| Restauración completa en base aparte | Mensual | Ismael Ochoa |
| Verificación de integridad del archivo (SHA-256) | Semanal (automatizada en el script) | Script |
| Prueba de RTO (medir tiempo real de restauración) | Trimestral | Ismael Ochoa |

---

## 5. Plan de instalación (v0)

### Resumen de secciones

| # | Sección | Contenido |
|---|---------|-----------|
| 1 | Alcance | Instalación inicial de Districarnes IMO en un servidor Ubuntu 24.04 LTS, partiendo de cero hasta el primer acceso funcional al panel de carnicero |
| 2 | Ambientes | Desarrollo (Docker en portátil), Staging (VM local), Producción (servidor Ubuntu 24.04 LTS con Docker Engine) |
| 3 | Roles | Ismael Ochoa — instalación y configuración inicial; propietario de carnicería — primer acceso y cambio de clave |
| 4 | Prerrequisitos | Ver `docs/implantacion/s01-ficha-tecnica.md` — sección 1.5 (matriz de requisitos) y resultado de `scripts/implantacion/verificar-requisitos.sh` |
| 5 | Preparación | Clonar repositorio, copiar archivos `.env`, configurar credenciales SMTP y contraseñas en `.env` |
| 6 | Procedimiento | Ver tabla de pasos abajo |
| 7 | Migración de datos | Ver sección 2 de este documento |
| 8 | Verificación | Healthchecks de Docker Compose + prueba manual de registro de carnicero y creación de producto |
| 9 | Rollback | `docker compose down -v` elimina todos los volúmenes y deja el servidor limpio; restaurar desde respaldo si ya había datos |
| 10 | Cronograma | Ver tabla abajo |

### Procedimiento

| # | Acción | Comando | Resultado esperado |
|---|--------|---------|-------------------|
| 1 | Verificar requisitos del servidor | `bash scripts/implantacion/verificar-requisitos.sh` | Código de salida 0, sin FAIL |
| 2 | Clonar el repositorio | `git clone <url-del-repositorio> districarnes && cd districarnes` | Directorio `districarnes/` creado |
| 3 | Crear el archivo de variables de entorno | `cp compose.env.example .env` | Archivo `.env` creado |
| 4 | Configurar credenciales | Editar `.env`: reemplazar contraseñas de ejemplo y configurar SMTP | `.env` sin valores de ejemplo |
| 5 | Construir y levantar los servicios | `docker compose up --build -d` | 4 servicios en estado `healthy` |
| 6 | Verificar estado de los servicios | `docker compose ps` | Todos los servicios `Up (healthy)` |
| 7 | Crear el primer administrador | `docker compose exec backend python -m app.create_merchant_admin` | Cuenta creada, correo enviado |
| 8 | Verificar acceso al panel | Abrir `http://<servidor>:5173/carnicero/ingresar` | Página de acceso visible |
| 9 | Verificar API | `curl http://<servidor>:8000/health` | `{"status":"ok"}` |
| 10 | Ejecutar primer respaldo | `bash scripts/implantacion/respaldar.sh` | Archivo `.sql` y `.tar` generados en `/var/backups/districarnes/` |

### Cronograma de la ventana de instalación

| Fase | Duración | Acumulado |
|------|----------|-----------|
| Verificación de requisitos | 5 min | 0:05 |
| Clonar repositorio y configurar `.env` | 10 min | 0:15 |
| `docker compose up --build` (descarga de imágenes + build) | 20 min | 0:35 |
| Verificación de servicios y primer acceso | 10 min | 0:45 |
| Migración de datos (sección 2) | 60 min | 1:45 |
| Validaciones post-migración | 15 min | 2:00 |
| Primer respaldo | 5 min | 2:05 |

**Punto de no retorno:** inicio de la migración de datos (fase 5). Antes de ese punto se puede abortar sin consecuencias ejecutando `docker compose down -v`.
