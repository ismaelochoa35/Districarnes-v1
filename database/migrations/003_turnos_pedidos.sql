ALTER TABLE pedidos
    ADD COLUMN fecha_turno DATE DEFAULT NULL AFTER tienda_id,
    ADD COLUMN numero_turno VARCHAR(8) DEFAULT NULL AFTER fecha_turno,
    ADD UNIQUE KEY uq_pedidos_turno_diario (tienda_id, fecha_turno, numero_turno);

CREATE TABLE IF NOT EXISTS turnos_diarios (
    tienda_id INT(10) UNSIGNED NOT NULL,
    fecha DATE NOT NULL,
    ultimo_numero INT(10) UNSIGNED NOT NULL DEFAULT 0,
    PRIMARY KEY (tienda_id, fecha),
    CONSTRAINT fk_turnos_diarios_tienda
        FOREIGN KEY (tienda_id) REFERENCES tiendas (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
