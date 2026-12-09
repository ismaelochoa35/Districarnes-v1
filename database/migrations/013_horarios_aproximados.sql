-- Inserta horarios para tiendas sin registros; la migracion 014 los deja permanentes.
SET @hours_estimate_column_exists = (
    SELECT COUNT(*)
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'tiendas'
      AND column_name = 'horarios_aproximados'
);

SET @hours_estimate_ddl = IF(
    @hours_estimate_column_exists = 0,
    'ALTER TABLE tiendas ADD COLUMN horarios_aproximados BOOLEAN NOT NULL DEFAULT FALSE AFTER localidad',
    'SELECT 1'
);
PREPARE add_hours_estimate_column FROM @hours_estimate_ddl;
EXECUTE add_hours_estimate_column;
DEALLOCATE PREPARE add_hours_estimate_column;

UPDATE tiendas AS t
SET horarios_aproximados = TRUE
WHERE t.estado = 'activa'
  AND NOT EXISTS (
      SELECT 1
      FROM horarios_tienda AS existing_hours
      WHERE existing_hours.tienda_id = t.id
  );

INSERT INTO horarios_tienda
    (tienda_id, dia_semana, hora_apertura, hora_cierre, cerrado)
SELECT t.id,
       days.weekday,
       CASE
           WHEN (
               (MOD(CRC32(t.slug), 4) = 0 AND days.weekday IN (0, 6))
               OR (MOD(CRC32(t.slug), 4) = 1 AND days.weekday = 0)
               OR (MOD(CRC32(t.slug), 4) = 3 AND days.weekday = 1)
           ) THEN NULL
           WHEN days.weekday = 0 THEN
               CASE MOD(CRC32(CONCAT(t.slug, '-open-', days.weekday)), 2)
                   WHEN 0 THEN '09:00:00'
                   ELSE '10:00:00'
               END
           WHEN days.weekday = 6 THEN
               CASE MOD(CRC32(CONCAT(t.slug, '-open-', days.weekday)), 2)
                   WHEN 0 THEN '08:00:00'
                   ELSE '09:00:00'
               END
           ELSE
               CASE MOD(CRC32(CONCAT(t.slug, '-open-', days.weekday)), 4)
                   WHEN 0 THEN '07:00:00'
                   WHEN 1 THEN '08:00:00'
                   WHEN 2 THEN '09:00:00'
                   ELSE '08:30:00'
               END
       END,
       CASE
           WHEN (
               (MOD(CRC32(t.slug), 4) = 0 AND days.weekday IN (0, 6))
               OR (MOD(CRC32(t.slug), 4) = 1 AND days.weekday = 0)
               OR (MOD(CRC32(t.slug), 4) = 3 AND days.weekday = 1)
           ) THEN NULL
           WHEN days.weekday = 0 THEN
               CASE MOD(CRC32(CONCAT(t.slug, '-close-', days.weekday)), 3)
                   WHEN 0 THEN '14:00:00'
                   WHEN 1 THEN '15:00:00'
                   ELSE '16:00:00'
               END
           WHEN days.weekday = 6 THEN
               CASE MOD(CRC32(CONCAT(t.slug, '-close-', days.weekday)), 4)
                   WHEN 0 THEN '14:00:00'
                   WHEN 1 THEN '15:00:00'
                   WHEN 2 THEN '16:00:00'
                   ELSE '17:00:00'
               END
           ELSE
               CASE MOD(CRC32(CONCAT(t.slug, '-close-', days.weekday)), 4)
                   WHEN 0 THEN '17:00:00'
                   WHEN 1 THEN '18:00:00'
                   WHEN 2 THEN '19:00:00'
                   ELSE '20:00:00'
               END
       END,
       CASE
           WHEN (
               (MOD(CRC32(t.slug), 4) = 0 AND days.weekday IN (0, 6))
               OR (MOD(CRC32(t.slug), 4) = 1 AND days.weekday = 0)
               OR (MOD(CRC32(t.slug), 4) = 3 AND days.weekday = 1)
           ) THEN TRUE
           ELSE FALSE
       END
FROM tiendas AS t
CROSS JOIN (
    SELECT 0 AS weekday
    UNION ALL SELECT 1
    UNION ALL SELECT 2
    UNION ALL SELECT 3
    UNION ALL SELECT 4
    UNION ALL SELECT 5
    UNION ALL SELECT 6
) AS days
WHERE t.estado = 'activa'
  AND NOT EXISTS (
      SELECT 1
      FROM horarios_tienda AS existing_hours
      WHERE existing_hours.tienda_id = t.id
  );
