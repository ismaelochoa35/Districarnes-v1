# Changelog — Districarnes IMO

Todas las versiones siguen [Versionado Semántico](https://semver.org/lang/es/).

**MAYOR** — cambio incompatible con la versión anterior  
**MENOR** — funcionalidad nueva compatible hacia atrás  
**PARCHE** — corrección de errores compatible hacia atrás

---

## [1.0.0] — 2026-07-15

Primera versión estable del sistema. Cubre el flujo completo de carnicerías,
catálogo público, pedidos y panel de administración.

### Añadido
- Catálogo público por tienda: exploración de productos con filtros por categoría
- Registro de carnicerías con verificación por correo (código de 6 dígitos)
- Panel de propietario: gestión de catálogo, productos con imagen, horarios y perfil
- Flujo completo de pedidos: creación, estados, cancelación y seguimiento por código
- Inventario transaccional: descuento al confirmar pedido, devolución al cancelar
- Pagos: registro de pago con medio y soporte de imagen adjunto
- Historial de pedidos del cliente recuperable por correo con código de un solo uso
- Notificaciones por correo al cliente en cada cambio de estado
- Autenticación de propietarios con sesión HttpOnly, PBKDF2-SHA256 y cambio de clave obligatorio
- Migraciones versionadas con registro en `schema_migrations`
- Stack Docker Compose: backend (FastAPI), frontend (React + Vite), base de datos (MySQL 8.4)
- Reverse proxy local con Caddy (`compose.caddy.yaml`)
- Scripts de verificación de requisitos y respaldo (`scripts/implantacion/`)
- Plan de implantación secciones 1–4 (`docs/implantacion/`)

### Infraestructura
- Backend: FastAPI 0.165.0, Uvicorn 0.55.0, Python 3.12
- Frontend: React 19.3.0, React Router 7.18.7, Vite 8.4.0
- Base de datos: MySQL 8.4 (local) / Aiven for MySQL (producción)
- Hosting: Render (backend + frontend) + Aiven (base de datos)
