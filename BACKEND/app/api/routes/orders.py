import logging
import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal, ROUND_HALF_UP
from uuid import UUID

from fastapi import APIRouter, HTTPException
from mysql.connector import Error

from app.database import get_connection
from app.schemas.orders import OrderCreate, OrderReceipt

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/stores", tags=["orders"])
CENT = Decimal("0.01")
BOGOTA_TIMEZONE = timezone(timedelta(hours=-5))


def format_turn_number(number: int) -> str:
    if number < 1:
        raise ValueError("Turn number must be positive")

    letter_index, daily_index = divmod(number - 1, 99)
    letters = ""
    while letter_index >= 0:
        letter_index, remainder = divmod(letter_index, 26)
        letters = chr(ord("A") + remainder) + letters
        letter_index -= 1

    return f"{letters}{daily_index + 1:02d}"


@router.post("/{store_slug}/orders", response_model=OrderReceipt, status_code=201)
def create_order(store_slug: str, order: OrderCreate):
    connection = None
    cursor = None
    try:
        turn_date = datetime.now(BOGOTA_TIMEZONE).date()
        connection = get_connection()
        connection.start_transaction()
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            "SELECT id FROM tiendas WHERE slug = %s AND estado = 'activa'",
            (store_slug,),
        )
        store = cursor.fetchone()
        if store is None:
            raise HTTPException(status_code=404, detail="Carnicería no encontrada")

        cursor.execute(
            """
            INSERT INTO turnos_diarios (tienda_id, fecha, ultimo_numero)
            VALUES (%s, %s, 0)
            ON DUPLICATE KEY UPDATE ultimo_numero = ultimo_numero
            """,
            (store["id"], turn_date),
        )
        cursor.execute(
            """
            SELECT fecha, ultimo_numero
            FROM turnos_diarios
            WHERE tienda_id = %s AND fecha = %s
            FOR UPDATE
            """,
            (store["id"], turn_date),
        )
        daily_turn = cursor.fetchone()
        next_number = daily_turn["ultimo_numero"] + 1
        turn_number = format_turn_number(next_number)

        product_ids = [item.product_id for item in order.items]
        placeholders = ", ".join(["%s"] * len(product_ids))
        cursor.execute(
            f"""
            SELECT p.id, p.nombre AS name, p.tipo_corte AS cut,
                   p.unidad_medida AS unit, p.precio AS price, p.stock,
                   c.nombre AS category
            FROM productos p
            INNER JOIN categorias c ON c.id = p.categoria_id
            WHERE p.tienda_id = %s AND p.activo = TRUE AND p.stock > 0
              AND p.id IN ({placeholders})
            """,
            (store["id"], *product_ids),
        )
        products = {product["id"]: product for product in cursor.fetchall()}

        if len(products) != len(product_ids):
            raise HTTPException(
                status_code=409,
                detail="Uno o más productos ya no están disponibles en esta carnicería",
            )

        line_items = []
        total = Decimal("0.00")
        for item in order.items:
            product = products[item.product_id]
            if item.quantity > product["stock"]:
                raise HTTPException(
                    status_code=409,
                    detail=f"No hay suficiente inventario de {product['name']}",
                )

            line_total = (product["price"] * item.quantity).quantize(
                CENT, rounding=ROUND_HALF_UP
            )
            total += line_total
            line_items.append((item, product, line_total))

        cursor.execute(
            """
            UPDATE turnos_diarios
            SET ultimo_numero = %s
            WHERE tienda_id = %s AND fecha = %s
            """,
            (next_number, store["id"], daily_turn["fecha"]),
        )
        tracking_code = str(uuid.uuid4())
        cursor.execute(
            """
            INSERT INTO pedidos (
                codigo_publico, tienda_id, fecha_turno, numero_turno,
                cliente_nombre, cliente_telefono, cliente_correo,
                notas_cliente, subtotal_estimado
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                tracking_code,
                store["id"],
                daily_turn["fecha"],
                turn_number,
                order.customer_name.strip(),
                None,
                None,
                order.notes.strip() if order.notes else None,
                total,
            ),
        )
        order_id = cursor.lastrowid

        for item, product, line_total in line_items:
            cursor.execute(
                """
                INSERT INTO detalle_pedido (
                    pedido_id, producto_id, nombre_producto, categoria_nombre,
                    tipo_corte, unidad_medida, cantidad_solicitada,
                    precio_unitario, subtotal_estimado
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    order_id,
                    product["id"],
                    product["name"],
                    product["category"],
                    product["cut"],
                    product["unit"],
                    item.quantity,
                    product["price"],
                    line_total,
                ),
            )

        connection.commit()
        return {
            "tracking_code": tracking_code,
            "turn_number": turn_number,
            "items": [
                {
                    "name": product["name"],
                    "quantity": item.quantity,
                    "unit": product["unit"],
                    "subtotal": line_total,
                }
                for item, product, line_total in line_items
            ],
            "estimated_total": total,
            "status": "recibido",
            "payment_status": "pendiente",
        }
    except HTTPException:
        if connection is not None:
            connection.rollback()
        raise
    except (Error, RuntimeError) as error:
        if connection is not None:
            connection.rollback()
        logger.exception("Could not create public store order")
        raise HTTPException(
            status_code=503,
            detail="No pudimos registrar el pedido. Inténtalo de nuevo.",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


@router.get(
    "/{store_slug}/orders/{tracking_code}",
    response_model=OrderReceipt,
)
def read_public_order(store_slug: str, tracking_code: UUID):
    connection = None
    cursor = None
    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT p.id, p.codigo_publico AS tracking_code,
                   p.numero_turno AS turn_number,
                   p.estado AS status, p.estado_pago AS payment_status,
                   COALESCE(p.total_final, p.subtotal_estimado) AS estimated_total
            FROM pedidos p
            INNER JOIN tiendas t ON t.id = p.tienda_id
            WHERE t.slug = %s AND t.estado = 'activa'
              AND p.codigo_publico = %s
            """,
            (store_slug, str(tracking_code)),
        )
        order = cursor.fetchone()
        if order is None:
            raise HTTPException(status_code=404, detail="No se encontró el pedido")

        cursor.execute(
            """
            SELECT nombre_producto AS name,
                   cantidad_solicitada AS quantity,
                   unidad_medida AS unit,
                   COALESCE(subtotal_final, subtotal_estimado) AS subtotal
            FROM detalle_pedido
            WHERE pedido_id = %s
            ORDER BY id
            """,
            (order["id"],),
        )
        order["items"] = cursor.fetchall()
        order["tracking_code"] = str(order["tracking_code"])
        return order
    except HTTPException:
        raise
    except (Error, RuntimeError) as error:
        logger.exception("Could not load public order status")
        raise HTTPException(
            status_code=503,
            detail="No se pudo consultar el estado del pedido",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()
