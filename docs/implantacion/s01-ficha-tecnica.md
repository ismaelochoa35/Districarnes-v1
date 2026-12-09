# Plan de Implantación — Districarnes IMO

| Campo    | Valor                        |
|----------|------------------------------|
| Proyecto | Districarnes IMO             |
| Equipo   | Ismael Ochoa                 |
| Fecha    | 2026-07-15                   |

---

## Sección 1 — Ficha Técnica y Matriz de Requisitos

### 1.1 Descripción técnica

Districarnes IMO es una plataforma web para carnicerías que permite a clientes explorar catálogos públicos, hacer pedidos y hacer seguimiento de su estado, y a propietarios administrar su tienda, catálogo, pedidos e inventario desde un panel protegido por sesión. El sistema está compuesto por cuatro servicios que corren en contenedores Docker y se comunican en una red interna.

| Servicio  | Rol                                                                 | Puerto expuesto |
|-----------|---------------------------------------------------------------------|-----------------|
| frontend  | Servidor de desarrollo Vite (React 19); sirve la interfaz web       | 5173            |
| backend   | API REST FastAPI + Uvicorn; lógica de negocio y acceso a datos      | 8000            |
| database  | MySQL 8.4; almacenamiento persistente de catálogo, pedidos y sesiones | 3307 (host)   |
| migrate   | Tarea de un solo uso; aplica migraciones SQL pendientes al iniciar y se cierra | — |

---

### 1.2 Inventario de software

| Componente              | Función                                      | Versión        | Licencia                     | ¿Genera costo? |
|-------------------------|----------------------------------------------|----------------|------------------------------|----------------|
| React                   | Librería de UI                               | 19.3.0         | MIT                          | No             |
| React Router DOM        | Enrutamiento del lado del cliente            | 7.18.7         | MIT                          | No             |
| Vite                    | Empaquetador y servidor de desarrollo        | 8.4.0          | MIT                          | No             |
| Node.js                 | Runtime del servidor de desarrollo frontend  | 22.23.5 (LTS)  | MIT                          | No             |
| FastAPI                 | Framework web API REST                       | 0.165.0        | MIT                          | No             |
| Uvicorn                 | Servidor ASGI para FastAPI                   | 0.55.0         | BSD-3-Clause                 | No             |
| Pillow                  | Procesamiento de imágenes                    | 13.0.0         | HPND (permisiva)             | No             |
| mysql-connector-python  | Driver de base de datos                      | 9.x            | GPL-2.0                      | No¹            |
| python-dotenv           | Carga de variables de entorno                | 1.x            | BSD-3-Clause                 | No             |
| python-multipart        | Recepción de formularios multipart           | 0.0.34         | Apache-2.0                   | No             |
| Python                  | Runtime del backend                          | 3.12.16        | PSF License (permisiva)      | No             |
| MySQL Community Server  | Motor de base de datos relacional            | 8.4.13         | GPL-2.0                      | No²            |
| Docker Engine           | Motor de contenedores                        | —              | Apache-2.0                   | No³            |
| Docker Compose          | Orquestación de servicios multi-contenedor   | v2             | Apache-2.0                   | No³            |

> ¹ `mysql-connector-python` bajo GPL-2.0: si el proyecto se distribuye como software propietario, se requiere licencia comercial de Oracle. Para uso interno o como SaaS no hay restricción adicional.
>
> ² MySQL Community Edition es GPL-2.0. Para uso en producción como componente de un producto propietario distribuido, se necesitaría licencia comercial. Como SaaS o uso interno, GPL-2.0 no impone obligación.
>
> ³ Docker Desktop tiene restricciones comerciales a partir de cierto tamaño de empresa, pero Docker Engine (Linux) es Apache-2.0 sin restricciones.

---

### 1.3 Sistema operativo del servidor

| Campo                      | Valor                                                                                     |
|----------------------------|-------------------------------------------------------------------------------------------|
| Distribución y versión     | Ubuntu Server 24.04 LTS (Noble Numbat)                                                    |
| Arquitectura               | x86-64 (amd64)                                                                            |
| Fin de soporte estándar    | Abril 2029 (soporte estándar) — Abril 2034 (soporte extendido ESM)                       |
| Licencia                   | Libre y gratuito (kernel Linux GPL-2.0; paquetes Ubuntu con licencias mixtas, todas libres) |
| Requisitos mínimos oficiales | [ubuntu.com/server/docs/installation](https://ubuntu.com/server/docs/installation) — 1 GHz CPU, 512 MB RAM, 2.5 GB disco |

Ubuntu Server 24.04 LTS se elige sobre Debian 12 por su mayor cadencia de paquetes actualizados, soporte de Canonical disponible comercialmente si se requiere en producción, y alineación con la mayoría de guías de despliegue de Docker y MySQL.

---

### 1.4 Medición de consumo

Medición realizada con los tres servicios permanentes corriendo (`docker stats --no-stream`) sobre el host de desarrollo (Windows 11, WSL2, 3.825 GiB asignados al entorno Docker).

**En reposo** (sin tráfico):

| Servicio                        | RAM en reposo |
|---------------------------------|---------------|
| frontend (Vite + Node.js)       | 196 MiB       |
| backend (FastAPI + Uvicorn)     | 46 MiB        |
| database (MySQL 8.4)            | 466 MiB       |
| **Total en reposo**             | **708 MiB**   |

**Con carga simulada** (40 peticiones HTTP consecutivas a `/health` y `/api/v1/catalog/stores`):

| Servicio                        | RAM pico  | CPU pico |
|---------------------------------|-----------|----------|
| frontend (Vite + Node.js)       | ~197 MiB  | ~1.2 %   |
| backend (FastAPI + Uvicorn)     | ~47 MiB   | ~0.2 %   |
| database (MySQL 8.4)            | ~466 MiB  | ~3.8 %   |
| **Total pico**                  | **~710 MiB** | **~5 %** |

> En producción, Vite se reemplaza por un servidor web estático (Nginx o similar) que consumiría menos de 10 MiB; el consumo de RAM del frontend productivo sería significativamente menor (~10 MiB vs ~196 MiB del servidor de desarrollo).

Carga simulada con: `Invoke-WebRequest` en PowerShell, 20 peticiones a `/health` + 20 peticiones a `/api/v1/catalog/stores`, desde el host.

---

### 1.5 Matriz de requisitos

| Requisito           | Mínimo              | Recomendado          | Justificación                                                                                           |
|---------------------|---------------------|----------------------|---------------------------------------------------------------------------------------------------------|
| CPU                 | 1 vCPU              | 2 vCPU               | Pico medido < 5 % con 1 vCPU; 2 vCPU añade margen para MySQL bajo carga real concurrente               |
| RAM                 | 1 GiB               | 2 GiB                | Total en reposo ~727 MiB; 1 GiB cubre el reposo con margen mínimo; 2 GiB absorbe picos y caché MySQL   |
| Disco (SO + app)    | 8 GB                | 20 GB                | Imagen MySQL ~1.1 GB, backend ~581 MB, frontend ~428 MB; 8 GB cubre instalación + SO; 20 GB da margen para logs y crecimiento |
| Disco (datos)       | 2 GB                | 10 GB                | Volumen MySQL actual ~249 MB, medios ~1 MB; 10 GB estima crecimiento de catálogo e imágenes a 2 años   |
| Tipo de disco / IOPS | HDD 7200 rpm / 100 IOPS mín. | SSD / 1 000 IOPS | MySQL es sensible a latencia de escritura; SSD elimina el cuello de botella en cargas de pedidos concurrentes |
| Red                 | 10 Mbps             | 100 Mbps             | Tráfico web + imágenes de productos; 100 Mbps evita degradación al servir imágenes en horas pico       |
| Arquitectura        | x86-64              | x86-64               | Todas las imágenes base (MySQL 8.4, Python 3.12, Node 22) están compiladas para amd64                  |
| Sistema operativo   | Ubuntu Server 22.04 LTS | Ubuntu Server 24.04 LTS | 24.04 tiene soporte hasta 2034; 22.04 vence en abril de 2027                                      |
| Docker / runtime    | Docker Engine 24+   | Docker Engine 27+    | Compose v2 integrado; versiones anteriores a 24 tienen vulnerabilidades conocidas                      |
| Puertos             | 80, 443             | 80, 443              | En producción el frontend sirve en 80/443 vía proxy inverso; los puertos internos no se exponen        |

Crecimiento estimado de datos: ~50 MB/mes asumiendo 5 carnicerías activas, 100 productos con imagen por tienda y 500 pedidos mensuales.

---

### 1.6 Plataforma física recomendada

| Decisión                                              | Elección                        | Justificación                                                                                                                              |
|-------------------------------------------------------|---------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------|
| Formato (torre / rack / blade)                        | Torre o rack 1U                 | Proyecto de escala pequeña/mediana; una torre es suficiente para un cliente que aloja en sus instalaciones. Rack 1U si el cliente tiene sala de servidores. |
| RAID del servidor de base de datos                    | RAID 1 (mínimo) o RAID 5 (recomendado) | RAID 1 protege contra fallo de un disco sin pérdida de datos; RAID 5 añade eficiencia de espacio con un disco de paridad. **RAID no reemplaza los respaldos.** |
| Plataforma de ejecución (bare metal / VM / contenedores) | Contenedores Docker sobre VM Ubuntu | Consistente con el `compose.yaml` existente; la VM aísla el proyecto del SO anfitrión y facilita migración o snapshot. Bare metal es viable si el cliente no tiene hipervisor. |

---

### 1.7 Verificación de requisitos

Script: `scripts/verificar-requisitos.sh` del repositorio del proyecto.

Servidor donde se ejecutó: `CJLION88` — WSL2 Ubuntu 26.04 LTS sobre Windows 11 (kernel 6.18.33.2-microsoft-standard-WSL2)

```
── Districarnes IMO — Verificación de requisitos ──
  Fecha  : 2026-12-09 11:02:52
  Host   : CJLION88
  Kernel : 6.18.33.2-microsoft-standard-WSL2
  OS     : Ubuntu 26.04 LTS
1. Arquitectura
  [PASS] Arquitectura x86-64 detectada (x86_64)
2. CPU
  [PASS] vCPUs: 2 (recomendado >= 2)
3. RAM
  [PASS] RAM: 3917 MiB (recomendado >= 2048 MiB)
4. Disco
  [PASS] Disco raíz disponible: 953 GB (recomendado >= 20 GB)
  [WARN] Tipo de disco: HDD (rotacional) — SSD recomendado para MySQL; rendimiento de IOPS puede ser insuficiente bajo carga
5. Sistema operativo
  [WARN] Sistema operativo: Ubuntu 26.04 — se recomienda 24.04 LTS
6. Docker Engine
  [PASS] Docker Engine: 29.9.3 (recomendado >= 27)
  [PASS] Docker Compose v2 disponible (versión 5.7.0)
  [PASS] El usuario actual puede ejecutar Docker sin sudo
7. Puertos requeridos
  [PASS] Puerto 80 disponible
  [PASS] Puerto 443 disponible
  [WARN] Puerto 5173 ya está en uso — puede conflictuar con los servicios de Districarnes
  [WARN] Puerto 8000 ya está en uso — puede conflictuar con los servicios de Districarnes
  [PASS] Puerto 3306 disponible
  [WARN] Puerto 8025 ya está en uso — puede conflictuar con los servicios de Districarnes
8. Conectividad de red
  [PASS] Conectividad de salida a Internet disponible (necesaria para descargar imágenes Docker)
── Resumen ──
  PASS: 11   WARN: 5   FAIL: 0
  Resultado: PASS con advertencias — revisar los WARN antes de producción.
```

Resultado: **PASS con advertencias**

Notas sobre los WARN:
- **Disco rotacional**: WSL2 comparte el disco físico del host; en un servidor de producción real se usaría SSD.
- **Ubuntu 26.04**: la VM de WSL2 tiene una versión más reciente que la recomendada en la ficha; no es un problema, simplemente el script está calibrado para 24.04 LTS como versión mínima recomendada.
- **Puertos 5173, 8000, 8025 en uso**: los servicios de Districarnes ya están corriendo en Docker al momento de la verificación, por lo que esos puertos aparecen ocupados. Es el comportamiento esperado en un entorno de desarrollo activo.
