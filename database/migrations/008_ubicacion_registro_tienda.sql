ALTER TABLE registros_propietario_pendientes
    ADD COLUMN ciudad VARCHAR(100) NOT NULL DEFAULT 'Bogotá' AFTER localidad,
    ADD COLUMN departamento VARCHAR(100) NOT NULL DEFAULT 'Bogotá D.C.' AFTER ciudad,
    ADD COLUMN latitud DECIMAL(9,6) DEFAULT NULL AFTER departamento,
    ADD COLUMN longitud DECIMAL(9,6) DEFAULT NULL AFTER latitud,
    ADD CONSTRAINT chk_registro_pendiente_latitud
        CHECK (latitud IS NULL OR latitud BETWEEN -90 AND 90),
    ADD CONSTRAINT chk_registro_pendiente_longitud
        CHECK (longitud IS NULL OR longitud BETWEEN -180 AND 180);
