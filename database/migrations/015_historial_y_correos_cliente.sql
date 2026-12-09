CREATE TABLE IF NOT EXISTS codigos_acceso_pedidos_cliente (
    correo varchar(254) NOT NULL,
    codigo_hash varchar(255) NOT NULL,
    intentos_fallidos tinyint unsigned NOT NULL DEFAULT 0,
    expira_en datetime NOT NULL,
    reenviar_despues datetime NOT NULL,
    usado_en datetime DEFAULT NULL,
    fecha_actualizacion timestamp NOT NULL DEFAULT current_timestamp()
        ON UPDATE current_timestamp(),
    PRIMARY KEY (correo),
    KEY idx_codigo_acceso_cliente_expira (expira_en)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @customer_email_index_exists = (
    SELECT COUNT(*)
    FROM information_schema.statistics
    WHERE table_schema = DATABASE()
      AND table_name = 'pedidos'
      AND index_name = 'idx_pedidos_cliente_correo_fecha'
);

SET @customer_email_index_ddl = IF(
    @customer_email_index_exists = 0,
    'ALTER TABLE pedidos ADD KEY idx_pedidos_cliente_correo_fecha (cliente_correo, fecha_creacion)',
    'SELECT 1'
);
PREPARE add_customer_email_index FROM @customer_email_index_ddl;
EXECUTE add_customer_email_index;
DEALLOCATE PREPARE add_customer_email_index;
