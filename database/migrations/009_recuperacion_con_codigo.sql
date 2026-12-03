ALTER TABLE tokens_recuperacion
    MODIFY COLUMN token_hash VARCHAR(255) NOT NULL,
    ADD COLUMN intentos_fallidos TINYINT UNSIGNED NOT NULL DEFAULT 0 AFTER expira_en;
