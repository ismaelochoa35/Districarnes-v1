CREATE TABLE IF NOT EXISTS sesiones_administrador (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    administrador_id INT(10) UNSIGNED NOT NULL,
    token_hash CHAR(64) NOT NULL,
    expira_en DATETIME NOT NULL,
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_sesiones_administrador_token_hash (token_hash),
    KEY idx_sesiones_administrador_usuario_expira (administrador_id, expira_en),
    CONSTRAINT fk_sesiones_administrador_usuario
        FOREIGN KEY (administrador_id) REFERENCES administradores (id)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
