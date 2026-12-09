# Plan de Implantación — Sección 4: Hosting y Dominio

| Campo    | Valor                        |
|----------|------------------------------|
| Proyecto | Districarnes IMO             |
| Equipo   | Ismael Ochoa                 |
| Fecha    | 2026-07-15                   |

> ⚠️ Los nombres de dominio son placeholders (`districarnes.com`). Las URLs de Render ya están confirmadas:
> - Frontend: `https://districarnes-frontend.onrender.com`
> - Backend: `https://districarnes-backend.onrender.com`

---

## 4. Estrategia de Hosting y Dominio

### 4.1 Tipo de hosting por componente

Districarnes IMO es un SaaS: Ismael Ochoa opera la plataforma y las carnicerías se registran como clientes. No hay servidor propio; todo corre en servicios administrados.

| Componente | Tipo de hosting | Proveedor elegido | Justificación |
|------------|----------------|-------------------|---------------|
| Frontend (build estático de React + Vite) | Estático (CDN) | Render Static Site | Solo archivos estáticos; Render construye desde el repositorio, sirve desde CDN con HTTPS automático y sin costo base |
| Backend (FastAPI + Uvicorn) | PaaS — contenedor | Render Web Service | Despliega la imagen Docker del backend sin administrar servidor; escala horizontal si el tráfico crece |
| Base de datos (MySQL) | DBaaS | Aiven for MySQL | Free tier de 5 GB con respaldos automáticos diarios, cifrado en reposo y réplica de alta disponibilidad opcional |
| Volúmenes de medios (`store_media`, `private_store_media`) | Almacenamiento de objetos | Render Disk o Cloudflare R2 | Las imágenes de perfil y soportes de pago deben persistir entre despliegues; un disco persistente en Render o un bucket R2 reemplaza los volúmenes Docker |

**Alternativa en servidor propio:** si el cliente prefiriera alojar en sus instalaciones, se usaría un VPS Ubuntu 24.04 LTS con Docker Compose y Caddy como reverse proxy (ver sección 4.5).

---

### 4.2 Dominio

| Campo | Valor |
|-------|-------|
| Nombre de dominio | `districarnes.com` *(placeholder — actualizar tras compra)* |
| Tipo | Propio |
| Registrador | Porkbun *(candidato — precio ~$9/año, renovación transparente)* |
| Responsable de pago y renovación | Ismael Ochoa |
| Fecha de vencimiento | *(completar al registrar)* |

---

### 4.3 Registros DNS

Una vez apuntado el dominio al proveedor, se configuran estos registros en el panel DNS de Porkbun:

| Nombre | Tipo | Valor | TTL | Propósito |
|--------|------|-------|-----|-----------|
| `@` | CNAME | `<proyecto>.onrender.com` | 3600 | Sitio frontend principal |
| `api` | CNAME | `districarnes-backend.onrender.com` | 3600 | API backend |
| `www` | CNAME | `districarnes.com` | 3600 | Redirige www al dominio raíz |
| `@` | TXT | `v=spf1 include:_spf.render.com ~all` | 3600 | SPF para correos transaccionales |

> Render no admite registros A con IP fija en sus servicios estáticos; usa CNAME hacia su CDN. Algunos registradores no permiten CNAME en el apex (`@`); en ese caso usar el registro ALIAS o ANAME que ofrece Porkbun.

---

### 4.4 Camino de una petición

```
Usuario escribe https://districarnes.com en el navegador
        │
        ▼
DNS resuelve districarnes.com
→ CNAME → <proyecto>.onrender.com
→ A     → IP del CDN de Render
        │
        ▼
Render CDN (HTTPS, certificado Let's Encrypt automático)
        │
        ├─ Ruta /api/* → Render Web Service (backend FastAPI)
        │                       │
        │                       ▼
        │               Aiven for MySQL (conexión TLS interna)
        │
        └─ Resto        → Render Static Site (archivos React compilados)
```

**Puertos abiertos a Internet:**

| Puerto | Servicio | ¿Por qué debe estar abierto? |
|--------|----------|------------------------------|
| 443 | HTTPS | Todo el tráfico web del frontend y la API |
| 80 | HTTP | Solo para redirigir a 443; Render lo maneja automáticamente |

Ningún otro puerto (MySQL, SSH interno) queda expuesto a Internet. Aiven expone MySQL únicamente a las IPs de los servicios de Render mediante lista de control de acceso.

---

### 4.5 Reverse proxy

En el modelo PaaS con Render, el reverse proxy lo gestiona Render internamente y no requiere Caddyfile propio. Sin embargo, para desarrollo local y para la alternativa en servidor propio, se incluye un `Caddyfile` en el repositorio.

**Archivo en el repositorio:** `Caddyfile`

**Evidencia de prueba local:**

```
# Iniciar el stack con Caddy
docker compose -f compose.yaml -f compose.caddy.yaml up -d

# Prueba frontend
curl -sk --resolve "districarnes.local:443:127.0.0.1" https://districarnes.local/ -o NUL -w "HTTP %{http_code} - %{size_download} bytes - via %{remote_ip}:%{remote_port}"
HTTP 200 - 852 bytes - via 127.0.0.1:443

# Prueba API
curl -sk --resolve "api.districarnes.local:443:127.0.0.1" https://api.districarnes.local/health
{"status":"ok"}
curl -sk --resolve "api.districarnes.local:443:127.0.0.1" https://api.districarnes.local/health -o NUL -w "HTTP %{http_code} - %{size_download} bytes - via %{remote_ip}:%{remote_port}"
HTTP 200 - 15 bytes - via 127.0.0.1:443
```

Ambos servicios responden HTTP 200 a través del reverse proxy Caddy con TLS interno (`tls internal`), sin pasar por los puertos directos 5173 y 8000.

---

### 4.6 Transferencia de archivos

| Qué se transfiere | Método | Autenticación | Frecuencia |
|-------------------|--------|---------------|------------|
| Respaldos de base de datos (`scripts/implantacion/respaldar.sh`) | SFTP / `scp` hacia almacenamiento externo | Llave SSH Ed25519, usuario de solo SFTP sin shell | Diaria (automatizada con cron en semana 6) |
| Imágenes de perfil de tiendas (`store_media`) | Render Disk o `rclone` hacia Cloudflare R2 | Token de API del bucket, nunca credenciales en texto | En cada despliegue |
| Código fuente | `git push` al repositorio remoto + Render deploy hook | Llave SSH de deploy (read-only) | En cada release |
| Variables de entorno y secretos | Panel web de Render (cifrado en reposo) | Acceso con cuenta Render (2FA recomendado) | Solo al configurar o rotar |

**Por qué no FTP plano:** FTP transmite credenciales y datos en texto claro; cualquier interceptación de red expone contraseñas y archivos. SFTP usa el canal SSH cifrado y admite autenticación por llave, eliminando ambos riesgos.
