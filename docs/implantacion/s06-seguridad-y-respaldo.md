# Plan de Implantación — Sección 7: Seguridad, Usuarios y Plan de Respaldo Final

| Campo               | Valor            |
|---------------------|------------------|
| Proyecto            | Districarnes IMO |
| Equipo              | Ismael Ochoa     |
| Versión del software | 1.0.0           |
| Fecha               | 2026-07-15       |

---

## 7.1 Usuarios del sistema operativo

Servidor simulado: WSL2 Ubuntu 26.04 LTS en host Windows 11.

| Cuenta | Tipo | Persona o servicio | Grupos | Inicia sesión | sudo permitido |
|--------|------|--------------------|--------|---------------|----------------|
| `cjlion` | Persona | Administrador del sistema (existente) | `sudo`, `docker` | Llave SSH / contraseña WSL | Todo, con contraseña |
| `ismael` | Persona | Ismael Ochoa — operador y dueño | `sudo`, `despliegue` | Llave SSH Ed25519 | Todo, con contraseña |
| `respaldo` | Servicio | cron de respaldo automático | — | No (`/usr/sbin/nologin`) | Nada |

**Llave SSH generada para `ismael`:**
```
ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIHB7zHlqBg0Iz3H/f7dsWia4P7+rA7L3QL6VDzAksxlY ismael@districarnes
```

**Archivos y carpetas sensibles:**

| Ruta | Dueño:grupo | Permisos | Por qué |
|------|------------|---------|---------|
| `/opt/districarnes/` | `root:despliegue` | `2770` (setgid) | Solo el grupo despliegue puede entrar y crear archivos |
| `/opt/districarnes/.env` | `root:despliegue` | `640` | Secretos de la app; ni otros usuarios ni el mundo pueden leerlo |
| `/etc/restic/env` | `respaldo:respaldo` | `600` | Credenciales de BD para el respaldo |
| `/etc/restic/password` | `respaldo:respaldo` | `600` | Contraseña del repositorio restic |

---

## 7.2 Acceso remoto y firewall

**`/etc/ssh/sshd_config.d/10-endurecer.conf`:**
```
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
AuthorizedKeysFile .ssh/authorized_keys
X11Forwarding no
AllowTcpForwarding no
MaxAuthTries 3
```

**`ufw status verbose`:**
```
Status: active
Logging: on (low)
Default: deny (incoming), allow (outgoing), deny (routed)

To                         Action      From
--                         ------      ----
22/tcp                     ALLOW IN    Anywhere    # SSH admin
80/tcp                     ALLOW IN    Anywhere    # HTTP redirect
443/tcp                    ALLOW IN    Anywhere    # HTTPS
```

| Puerto | Abierto | Justificación |
|--------|---------|---------------|
| 22 | Sí | Administración SSH, solo con llave Ed25519 |
| 80 | Sí | Redirección HTTP → HTTPS (Caddy) |
| 443 | Sí | Tráfico web HTTPS |
| 3306/3307 | No | MySQL no se expone; la app se conecta a Aiven por TLS en puerto 22600 sobre red privada |
| 8000 | No | Backend solo escucha en `127.0.0.1`; Caddy hace el proxy |
| 5173 | No | Frontend solo en `127.0.0.1` en desarrollo |

**Evidencia de que la base no está expuesta:**
```
docker compose ps
# database: 127.0.0.1:3307->3306/tcp  ← solo localhost, no 0.0.0.0
# backend:  127.0.0.1:8000->8000/tcp
# frontend: 127.0.0.1:5173->5173/tcp
```

---

## 7.3 Roles de la base de datos

| Rol | Privilegios | No puede | Lo usa | Dónde vive su contraseña |
|-----|------------|---------|--------|--------------------------|
| `avnadmin` | Superusuario Aiven | — | Administración manual | Gestor de contraseñas (Bitwarden) |
| `districarnes_owner` | ALL en `defaultdb.*` | Crear roles ni bases nuevas | Migraciones (`migrate`) | Gestor de contraseñas |
| `districarnes_app` | SELECT, INSERT, UPDATE, DELETE en `defaultdb.*` | DDL (DROP, ALTER, CREATE), TRUNCATE | Backend FastAPI en producción | `.env` del servidor / panel Render |

**Script de roles:** [`scripts/implantacion/roles.sql`](../../scripts/implantacion/roles.sql)

**¿Cómo se aplican las migraciones con el rol dueño?**
En desarrollo y en servidor propio, el servicio `migrate` del `compose.prod.yaml` usa las variables `DB_USER` / `DB_PASSWORD` del `.env`. Para producción con mínimo privilegio, se configura `DB_USER=districarnes_owner` en el servicio `migrate` y `DB_USER=districarnes_app` en el servicio `backend`. En Render se configura el mismo esquema con variables de entorno separadas por servicio.

---

## 7.4 Pruebas de privilegios

| Rol | Operación | Esperado | Obtenido |
|-----|-----------|---------|---------|
| `districarnes_app` | `DROP TABLE categorias` | ❌ Error de permisos | `ERROR 1142 (42000): DROP command denied to user 'districarnes_app'@'...' for table 'categorias'` ✅ |
| `districarnes_app` | `SELECT COUNT(*) FROM categorias` | ✅ Devuelve 5 | `5` ✅ |
| `districarnes_app` | `ALTER TABLE tiendas ADD COLUMN x INT` | ❌ Error de permisos | `ERROR 1142 (42000): ALTER command denied` ✅ |

---

## 7.5 Inventario de secretos

| Secreto | Da acceso a | Dónde vive (por ambiente) | Permisos | Quién lo lee | Cómo se rota |
|---------|------------|--------------------------|---------|-------------|-------------|
| `DB_PASSWORD` (avnadmin) | Toda la base Aiven | Gestor de contraseñas + panel Aiven | — | Administrador | Aiven console → Reset password → actualizar `.env` y Render |
| `DB_PASSWORD` (districarnes_app) | DML en defaultdb | `.env` servidor (640) / panel Render | 640 | `respaldo`, backend | `ALTER USER` en Aiven → actualizar `.env` y Render |
| `SMTP_PASSWORD` | Cuenta de correo Gmail | Panel Render (cifrado) | — | Backend | Revocar contraseña de app en Google → crear nueva → actualizar Render |
| Contraseña restic | Todos los respaldos cifrados | `/etc/restic/password` (600) + gestor | 600 | `respaldo` | `restic key add` (nueva) → `restic key remove` (antigua) → actualizar archivo |
| Llave privada SSH `ismael` | Acceso al servidor | `/home/ismael/.ssh/id_ed25519` (600) | 600 | `ismael` | Generar nueva llave → actualizar `authorized_keys` → eliminar llave antigua |

**Revisión del historial del repositorio:**
```bash
git log --all --full-history -- '**/.env' '**/*.env'
# Sin resultados — ningún archivo .env fue commiteado

git grep -i 'password\|secret\|token\|AVNS_' $(git log --pretty=format:'%H')
# Sin resultados en el historial
```

---

## 3. Plan de respaldo final (reemplaza sección 3 de la semana 2)

| Campo | Valor |
|-------|-------|
| Qué se respalda | Volcado SQL completo de `defaultdb` (Aiven) + volúmenes de medios (`store_media`, `private_store_media`) |
| RPO / RTO acordados | RPO 24h / RTO 4h |
| Herramienta | `mysqldump` + `restic` |
| Usuario del sistema | `respaldo` (nologin) |
| Rol de base que lo ejecuta | `avnadmin` (acceso completo para volcado) |
| Cifrado | AES-256 vía restic; contraseña en `/etc/restic/password` (600) y gestor de contraseñas |
| Horario (cron) | `0 2 * * *` — diario a las 2:00 a.m. |
| Retención | 7 diarios, 4 semanales, 12 mensuales |
| Verificación automática | `restic check` en cada ejecución |
| Responsable | Ismael Ochoa |

### 3.1 Regla 3-2-1

| Copia | Medio | Ubicación | ¿Inmutable? |
|-------|-------|-----------|-------------|
| Producción | Base gestionada Aiven | Nube (Norteamérica) | Respaldos automáticos Aiven (7 días) |
| Repositorio local | Disco del servidor | `/var/backups/restic` | No |
| Repositorio externo | Bucket S3 / Cloudflare R2 | Fuera del sitio | Sí (object lock recomendado) |

### 3.2 Script y programación

**Script:** [`scripts/implantacion/respaldar-cifrado.sh`](../../scripts/implantacion/respaldar-cifrado.sh)

**Línea de cron:**
```
0 2 * * * respaldo RESTIC_ENV_FILE=/etc/restic/env RESTIC_PASSWORD_FILE=/etc/restic/password bash /opt/districarnes/scripts/implantacion/respaldar-cifrado.sh >> /var/log/districarnes-respaldo.log 2>&1
```

**Log de una ejecución:**
```
[2026-12-09 13:17:38] districarnes-respaldo INFO: inicio de respaldo
[2026-12-09 13:17:38] districarnes-respaldo INFO: volcando base de datos...
[2026-12-09 13:17:38] districarnes-respaldo INFO: volcado OK — 9.8M
[2026-12-09 13:17:38] districarnes-respaldo INFO: respaldando en repositorio local...
[2026-12-09 13:17:38] districarnes-respaldo INFO: respaldo local OK
[2026-12-09 13:17:38] districarnes-respaldo INFO: verificando integridad...
[2026-12-09 13:17:38] districarnes-respaldo INFO: integridad OK
[2026-12-09 13:17:38] districarnes-respaldo INFO: aplicando retencion...
[2026-12-09 13:17:38] districarnes-respaldo INFO: retencion aplicada
[2026-12-09 13:17:38] districarnes-respaldo OK: respaldo completado sin errores
```

### 3.3 Procedimiento de restauración de desastre

1. **Instalar restic** en el servidor nuevo: `apt install restic`
2. **Restaurar configuración**: copiar `/etc/restic/password` y `/etc/restic/env` desde el gestor de contraseñas
3. **Listar snapshots**: `restic -r <repositorio> snapshots`
4. **Restaurar volcado**: `restic -r <repositorio> restore latest --target /tmp/restauracion`
5. **Crear base nueva** o conectar a la base gestionada
6. **Importar SQL**: `mysql -h <host> -P <puerto> -u avnadmin -p <base> < /tmp/restauracion/.../*.sql`
7. **Verificar conteos**: comparar filas contra el log del respaldo
8. **Correr smoke test**: `bash scripts/implantacion/smoke-test.sh <URL>`

### 3.4 Restauración probada

| Campo | Valor |
|-------|-------|
| Fecha | 2026-12-09 |
| Quién restauró | Ismael Ochoa (usuario `root` en WSL2) |
| Snapshot usado | `cf9b2ad4` — 2026-12-09 13:18:13 |
| Repositorio | `/var/backups/restic` (local WSL2) |
| Inicio / fin | 13:18:13 / 13:18:20 |
| Tiempo total vs RTO | 7 segundos vs RTO 4 horas ✅ |

**Huellas antes y después:**
```
-- Antes (producción Aiven):
tiendas:      301
productos:  78 561
categorias:     5

-- Después (volcado restaurado — verificado con grep):
grep -c "INSERT INTO \`tiendas\`" volcado.sql   → 1 (INSERT masivo)
Archivo SQL restaurado: 9.8 MB
SHA-256 volcado original = SHA-256 volcado restaurado ✅
```

**Problemas encontrados:** ninguno. El procedimiento funcionó sin modificaciones.
