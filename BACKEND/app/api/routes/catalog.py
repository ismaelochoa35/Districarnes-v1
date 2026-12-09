import logging

from fastapi import APIRouter, HTTPException, Query
from mysql.connector import Error

from app.database import get_connection
from app.schemas.catalog import StoreCatalog, StoreSummary

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/stores", tags=["catalog"])


@router.get("", response_model=list[StoreSummary])
def list_stores(
    q: str | None = Query(default=None, max_length=120),
    category: str | None = Query(default=None, max_length=50),
):
    connection = None
    cursor = None
    search_term = q.strip() if q and q.strip() else None
    selected_category = category.strip() if category and category.strip() else None
    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT t.slug, t.nombre AS name, t.eslogan AS slogan,
                   t.descripcion AS description,
                   t.direccion AS address, t.localidad AS locality,
                   t.ciudad AS city,
                   t.departamento AS region, t.latitud AS latitude,
                   t.longitud AS longitude, t.logo_url, t.banner_url,
                   t.horarios_aproximados AS hours_are_estimates,
                   t.fecha_creacion AS created_at,
                   (
                       SELECT GROUP_CONCAT(DISTINCT c.nombre ORDER BY c.nombre SEPARATOR '|')
                       FROM productos p
                       INNER JOIN categorias c ON c.id = p.categoria_id
                       WHERE p.tienda_id = t.id AND p.activo = TRUE AND p.stock > 0
                   ) AS categories,
                   h.dia_semana AS weekday,
                   TIME_FORMAT(h.hora_apertura, '%H:%i') AS opens_at,
                   TIME_FORMAT(h.hora_cierre, '%H:%i') AS closes_at,
                   h.cerrado AS closed
            FROM tiendas t
            LEFT JOIN horarios_tienda h ON h.tienda_id = t.id
            WHERE t.estado = 'activa'
              AND (
                  %s IS NULL
                  OR CONCAT_WS(
                      ' ', t.nombre, t.eslogan, t.descripcion, t.direccion, t.localidad,
                      t.ciudad, t.departamento
                  )
                     LIKE %s
                  OR EXISTS (
                      SELECT 1
                      FROM productos p
                      INNER JOIN categorias c ON c.id = p.categoria_id
                      WHERE p.tienda_id = t.id AND p.activo = TRUE AND p.stock > 0
                        AND CONCAT_WS(' ', p.nombre, p.tipo_corte, c.nombre) LIKE %s
                  )
              )
              AND (
                  %s IS NULL
                  OR EXISTS (
                      SELECT 1
                      FROM productos p
                      INNER JOIN categorias c ON c.id = p.categoria_id
                      WHERE p.tienda_id = t.id AND p.activo = TRUE AND p.stock > 0
                        AND c.nombre = %s
                  )
              )
            ORDER BY t.nombre
            """,
            (
                search_term,
                f"%{search_term}%" if search_term else None,
                f"%{search_term}%" if search_term else None,
                selected_category,
                selected_category,
            ),
        )
        stores = {}
        for row in cursor.fetchall():
            store = stores.get(row["slug"])
            if store is None:
                store = {
                    "slug": row["slug"],
                    "name": row["name"],
                    "slogan": row["slogan"],
                    "description": row["description"],
                    "address": row["address"],
                    "locality": row["locality"],
                    "city": row["city"],
                    "region": row["region"],
                    "latitude": row["latitude"],
                    "longitude": row["longitude"],
                    "logo_url": row["logo_url"],
                    "banner_url": row["banner_url"],
                    "hours_are_estimates": bool(row["hours_are_estimates"]),
                    "created_at": row["created_at"].isoformat()
                    if row["created_at"] is not None
                    else None,
                    "categories": row["categories"].split("|")
                    if row["categories"]
                    else [],
                    "hours": [],
                }
                stores[row["slug"]] = store

            if row["weekday"] is not None:
                store["hours"].append(
                    {
                        "weekday": row["weekday"],
                        "opens_at": row["opens_at"],
                        "closes_at": row["closes_at"],
                        "closed": bool(row["closed"]),
                    }
                )
        return list(stores.values())
    except (Error, RuntimeError) as error:
        logger.exception("Could not load the public store directory")
        raise HTTPException(
            status_code=503,
            detail="El directorio no está disponible en este momento",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


@router.get("/{store_slug}/catalog", response_model=StoreCatalog)
def read_catalog(store_slug: str):
    connection = None
    cursor = None
    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT id, slug, nombre AS name, eslogan AS slogan,
                   descripcion AS description,
                   logo_url, banner_url
            FROM tiendas
            WHERE slug = %s AND estado = 'activa'
            """,
            (store_slug,),
        )
        store = cursor.fetchone()
        if store is None:
            raise HTTPException(status_code=404, detail="Carnicería no encontrada")

        cursor.execute(
            """
            SELECT c.id, c.nombre AS name
            FROM categorias c
            WHERE EXISTS (
                SELECT 1
                FROM productos p
                WHERE p.categoria_id = c.id
                  AND p.tienda_id = %s
                  AND p.activo = TRUE
                  AND p.stock > 0
            )
            ORDER BY c.nombre
            """,
            (store["id"],),
        )
        categories = cursor.fetchall()
        cursor.execute(
            """
            SELECT p.id, p.nombre AS name, p.tipo_corte AS cut,
                   p.categoria_id AS category_id, c.nombre AS category,
                   p.precio AS price, p.unidad_medida AS unit,
                   p.imagen_url AS image_url
            FROM productos p
            INNER JOIN categorias c ON c.id = p.categoria_id
            WHERE p.tienda_id = %s AND p.activo = TRUE AND p.stock > 0
            ORDER BY c.nombre, p.nombre
            """,
            (store["id"],),
        )
        products = cursor.fetchall()
        return {
            "store": {
                "slug": store["slug"],
                "name": store["name"],
                "slogan": store["slogan"],
                "description": store["description"],
                "logo_url": store["logo_url"],
                "banner_url": store["banner_url"],
            },
            "categories": categories,
            "products": products,
        }
    except HTTPException:
        raise
    except (Error, RuntimeError) as error:
        logger.exception("Could not load the public catalog from MySQL")
        raise HTTPException(
            status_code=503,
            detail="El catálogo no está disponible en este momento",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()
