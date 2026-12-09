-- Los horarios generados en la migracion anterior son datos persistentes de la tienda.
UPDATE tiendas
SET horarios_aproximados = FALSE
WHERE horarios_aproximados = TRUE
  AND EXISTS (
      SELECT 1
      FROM horarios_tienda
      WHERE horarios_tienda.tienda_id = tiendas.id
  );
