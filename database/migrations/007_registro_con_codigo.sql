CREATE TABLE registros_propietario_pendientes (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    nombre_tienda VARCHAR(120) NOT NULL,
    direccion VARCHAR(200) NOT NULL,
    localidad VARCHAR(100) NOT NULL,
    nombre_propietario VARCHAR(100) NOT NULL,
    correo VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    codigo_hash VARCHAR(255) NOT NULL,
    intentos_fallidos TINYINT UNSIGNED NOT NULL DEFAULT 0,
    expira_en DATETIME NOT NULL,
    reenviar_despues DATETIME NOT NULL,
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_registro_propietario_correo (correo),
    KEY idx_registro_propietario_expira (expira_en)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
