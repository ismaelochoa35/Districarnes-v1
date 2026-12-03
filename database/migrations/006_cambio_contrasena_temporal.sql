ALTER TABLE administradores
    ADD COLUMN password_change_required BOOLEAN NOT NULL DEFAULT FALSE
    AFTER activo;
