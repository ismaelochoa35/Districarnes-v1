import logging
import secrets
import smtplib
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, HTTPException
from mysql.connector import Error

from app.auth import hash_password, verify_password
from app.database import get_connection
from app.email_sender import send_customer_order_access_code
from app.schemas.orders import (
    CustomerOrderAccessRequest,
    CustomerOrderAccessVerify,
    CustomerOrderHistory,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/customer", tags=["customer"])
ACCESS_CODE_TTL = timedelta(minutes=10)
ACCESS_CODE_RESEND_DELAY = timedelta(seconds=60)
ACCESS_CODE_MAX_ATTEMPTS = 5
GENERIC_ACCESS_MESSAGE = (
    "Si encontramos pedidos asociados a ese correo, te enviaremos un código."
)
INVALID_ACCESS_CODE_MESSAGE = "El código no es válido o ya venció."


@router.post("/orders/access-code", status_code=202)
def request_order_access_code(request: CustomerOrderAccessRequest):
    connection = None
    cursor = None
    try:
        connection = get_connection()
        connection.start_transaction()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT id
            FROM pedidos
            WHERE cliente_correo = %s
            LIMIT 1
            """,
            (request.email,),
        )
        has_orders = cursor.fetchone() is not None
        if not has_orders and request.tracking_codes:
            placeholders = ", ".join(["%s"] * len(request.tracking_codes))
            cursor.execute(
                f"""
                SELECT id
                FROM pedidos
                WHERE codigo_publico IN ({placeholders})
                  AND (
                      cliente_correo IS NULL
                      OR TRIM(cliente_correo) = ''
                      OR cliente_correo = %s
                  )
                LIMIT 1
                """,
                (*[str(code) for code in request.tracking_codes], request.email),
            )
            has_orders = cursor.fetchone() is not None
        if not has_orders:
            connection.commit()
            return {"message": GENERIC_ACCESS_MESSAGE}

        now = datetime.now(timezone.utc).replace(tzinfo=None)
        cursor.execute(
            """
            INSERT INTO codigos_acceso_pedidos_cliente (
                correo, codigo_hash, intentos_fallidos, expira_en,
                reenviar_despues, usado_en
            )
            VALUES (%s, 'pending', 0, %s, %s, NULL)
            ON DUPLICATE KEY UPDATE correo = VALUES(correo)
            """,
            (request.email, now, now),
        )
        cursor.execute(
            """
            SELECT reenviar_despues
            FROM codigos_acceso_pedidos_cliente
            WHERE correo = %s
            FOR UPDATE
            """,
            (request.email,),
        )
        access_code_row = cursor.fetchone()
        if access_code_row["reenviar_despues"] > now:
            connection.commit()
            return {"message": GENERIC_ACCESS_MESSAGE}

        code = f"{secrets.randbelow(1_000_000):06d}"
        cursor.execute(
            """
            UPDATE codigos_acceso_pedidos_cliente
            SET codigo_hash = %s,
                intentos_fallidos = 0,
                expira_en = %s,
                reenviar_despues = %s,
                usado_en = NULL
            WHERE correo = %s
            """,
            (
                hash_password(code),
                now + ACCESS_CODE_TTL,
                now + ACCESS_CODE_RESEND_DELAY,
                request.email,
            ),
        )
        send_customer_order_access_code(request.email, code)
        connection.commit()
        return {"message": GENERIC_ACCESS_MESSAGE}
    except HTTPException:
        if connection is not None:
            connection.rollback()
        raise
    except (OSError, RuntimeError, smtplib.SMTPException) as error:
        if connection is not None:
            connection.rollback()
        logger.exception("Could not send customer order access code")
        raise HTTPException(
            status_code=503,
            detail="No se pudo enviar el código. Inténtalo de nuevo más tarde.",
        ) from error
    except Error as error:
        if connection is not None:
            connection.rollback()
        logger.exception("Could not request customer order access code")
        raise HTTPException(
            status_code=503,
            detail="No se pudo solicitar el código de acceso",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


@router.post("/orders/verify-code", response_model=list[CustomerOrderHistory])
def verify_order_access_code(request: CustomerOrderAccessVerify):
    connection = None
    cursor = None
    try:
        connection = get_connection()
        connection.start_transaction()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT codigo_hash, intentos_fallidos, expira_en, usado_en
            FROM codigos_acceso_pedidos_cliente
            WHERE correo = %s
            FOR UPDATE
            """,
            (request.email,),
        )
        access_code_row = cursor.fetchone()
        now = datetime.now(timezone.utc).replace(tzinfo=None)
        if (
            access_code_row is None
            or access_code_row["usado_en"] is not None
            or access_code_row["expira_en"] <= now
            or access_code_row["intentos_fallidos"] >= ACCESS_CODE_MAX_ATTEMPTS
        ):
            raise HTTPException(status_code=400, detail=INVALID_ACCESS_CODE_MESSAGE)

        if not verify_password(request.code, access_code_row["codigo_hash"]):
            cursor.execute(
                """
                UPDATE codigos_acceso_pedidos_cliente
                SET intentos_fallidos = intentos_fallidos + 1
                WHERE correo = %s
                """,
                (request.email,),
            )
            connection.commit()
            raise HTTPException(status_code=400, detail=INVALID_ACCESS_CODE_MESSAGE)

        if request.tracking_codes:
            placeholders = ", ".join(["%s"] * len(request.tracking_codes))
            cursor.execute(
                f"""
                UPDATE pedidos
                SET cliente_correo = %s
                WHERE codigo_publico IN ({placeholders})
                  AND (
                      cliente_correo IS NULL
                      OR TRIM(cliente_correo) = ''
                      OR cliente_correo = %s
                  )
                """,
                (
                    request.email,
                    *[str(code) for code in request.tracking_codes],
                    request.email,
                ),
            )
        cursor.execute(
            """
            UPDATE codigos_acceso_pedidos_cliente
            SET usado_en = %s
            WHERE correo = %s
            """,
            (now, request.email),
        )
        cursor.execute(
            """
            SELECT p.codigo_publico AS tracking_code,
                   p.numero_turno AS turn_number,
                   p.fecha_turno AS turn_date,
                   p.estado AS status,
                   p.estado_pago AS payment_status,
                   p.motivo_cancelacion AS cancellation_reason,
                   p.metodo_pago AS payment_method,
                   p.comprobante_pago AS payment_proof_file,
                   COALESCE(p.total_final, p.subtotal_estimado) AS estimated_total,
                   t.slug AS store_slug,
                   t.nombre AS store_name,
                   d.nombre_producto AS item_name,
                   d.cantidad_solicitada AS item_quantity,
                   d.unidad_medida AS item_unit,
                   COALESCE(d.subtotal_final, d.subtotal_estimado) AS item_subtotal
            FROM pedidos p
            INNER JOIN tiendas t ON t.id = p.tienda_id
            LEFT JOIN detalle_pedido d ON d.pedido_id = p.id
            WHERE p.cliente_correo = %s
            ORDER BY p.fecha_creacion DESC, d.id
            """,
            (request.email,),
        )
        history_by_tracking_code = {}
        for row in cursor.fetchall():
            order = history_by_tracking_code.get(row["tracking_code"])
            if order is None:
                payment_proof_file = row["payment_proof_file"]
                order = {
                    "tracking_code": str(row["tracking_code"]),
                    "turn_number": row["turn_number"],
                    "turn_date": row["turn_date"],
                    "status": row["status"],
                    "payment_status": row["payment_status"],
                    "cancellation_reason": row["cancellation_reason"],
                    "payment_method": row["payment_method"],
                    "payment_proof_url": (
                        f"/api/v1/stores/{row['store_slug']}/orders/"
                        f"{row['tracking_code']}/payment-proof"
                        if payment_proof_file
                        else None
                    ),
                    "estimated_total": row["estimated_total"],
                    "store_slug": row["store_slug"],
                    "store_name": row["store_name"],
                    "items": [],
                }
                history_by_tracking_code[row["tracking_code"]] = order
            if row["item_name"] is not None:
                order["items"].append(
                    {
                        "name": row["item_name"],
                        "quantity": row["item_quantity"],
                        "unit": row["item_unit"],
                        "subtotal": row["item_subtotal"],
                    }
                )

        connection.commit()
        return list(history_by_tracking_code.values())
    except HTTPException:
        if connection is not None:
            connection.rollback()
        raise
    except (Error, RuntimeError) as error:
        if connection is not None:
            connection.rollback()
        logger.exception("Could not verify customer order access code")
        raise HTTPException(
            status_code=503,
            detail="No se pudo recuperar el historial de pedidos",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()
