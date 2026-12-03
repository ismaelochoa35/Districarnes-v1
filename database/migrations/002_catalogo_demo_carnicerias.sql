-- Copia el catalogo de Districarnes IMO como datos de demostracion.
-- Los precios y el stock copiados no representan inventarios reales.
USE districarnes;

INSERT INTO productos (
    tienda_id,
    nombre,
    tipo_corte,
    categoria_id,
    imagen_url,
    unidad_medida,
    precio,
    stock,
    activo,
    fecha_registro,
    fecha_actualizacion
)
SELECT
    tiendas_destino.id,
    producto_imo.nombre,
    producto_imo.tipo_corte,
    producto_imo.categoria_id,
    producto_imo.imagen_url,
    producto_imo.unidad_medida,
    producto_imo.precio,
    producto_imo.stock,
    producto_imo.activo,
    producto_imo.fecha_registro,
    producto_imo.fecha_actualizacion
FROM tiendas AS tienda_imo
INNER JOIN productos AS producto_imo
    ON producto_imo.tienda_id = tienda_imo.id
INNER JOIN tiendas AS tiendas_destino
    ON tiendas_destino.id <> tienda_imo.id
   AND tiendas_destino.estado = 'activa'
WHERE tienda_imo.slug = 'districarnes-imo'
  AND NOT EXISTS (
      SELECT 1
      FROM productos AS producto_existente
      WHERE producto_existente.tienda_id = tiendas_destino.id
        AND producto_existente.nombre = producto_imo.nombre
        AND producto_existente.tipo_corte <=> producto_imo.tipo_corte
        AND producto_existente.categoria_id = producto_imo.categoria_id
        AND producto_existente.unidad_medida = producto_imo.unidad_medida
  );
