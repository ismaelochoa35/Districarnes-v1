import logging

from fastapi import APIRouter, HTTPException
from mysql.connector import Error

from app.database import get_connection
from app.schemas.catalog import StoreCatalog, StoreSummary

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/stores", tags=["catalog"])


@router.get("", response_model=list[StoreSummary])
def list_stores():
    connection = None
    cursor = None
    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT slug, nombre AS name
            FROM tiendas
            WHERE estado = 'activa'
            ORDER BY nombre
            """
        )
        return cursor.fetchall()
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
            SELECT id, slug, nombre AS name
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
            "store": {"slug": store["slug"], "name": store["name"]},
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
