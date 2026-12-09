-- roles.sql — Districarnes IMO
-- Crea los roles de base de datos con mínimo privilegio.
-- Ejecutar con el usuario administrador (avnadmin en Aiven).
-- Las contraseñas reales van en el gestor de contraseñas, NO aquí.
--
-- Uso:
--   mysql -h <host> -P <puerto> -u avnadmin -p defaultdb < scripts/implantacion/roles.sql

-- ── Rol dueño: ejecuta migraciones y DDL ─────────────────────────────────────
CREATE USER IF NOT EXISTS 'districarnes_owner'@'%' IDENTIFIED BY 'REEMPLAZAR_OWNER';
GRANT ALL PRIVILEGES ON defaultdb.* TO 'districarnes_owner'@'%';

-- ── Rol app: solo DML, sin DDL ni TRUNCATE ────────────────────────────────────
-- La aplicación (backend FastAPI) usa este rol en producción.
-- No puede DROP, ALTER, TRUNCATE ni CREATE.
CREATE USER IF NOT EXISTS 'districarnes_app'@'%' IDENTIFIED BY 'REEMPLAZAR_APP';
GRANT SELECT, INSERT, UPDATE, DELETE ON defaultdb.* TO 'districarnes_app'@'%';

FLUSH PRIVILEGES;

-- ── Verificación ──────────────────────────────────────────────────────────────
-- Ejecutar después para confirmar los permisos:
-- SHOW GRANTS FOR 'districarnes_app'@'%';
-- SHOW GRANTS FOR 'districarnes_owner'@'%';
