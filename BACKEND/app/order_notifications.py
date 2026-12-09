import logging
import smtplib

from app.email_sender import (
    send_customer_order_confirmation,
    send_customer_order_update,
    send_merchant_new_order,
    store_order_tracking_url,
)

logger = logging.getLogger(__name__)

ORDER_STATUS_LABELS = {
    "recibido": "Recibido",
    "confirmado": "Confirmado",
    "preparando": "En preparación",
    "entregado": "Entregado",
    "cancelado": "Cancelado",
}


def notify_new_order(
    *,
    store_slug: str,
    store_name: str,
    customer_name: str,
    customer_email: str,
    turn_number: str,
    tracking_code: str,
    merchant_emails: list[str],
) -> list[str]:
    tracking_url = store_order_tracking_url(store_slug, tracking_code)
    warnings = []
    try:
        send_customer_order_confirmation(
            customer_email,
            store_name,
            turn_number,
            tracking_url,
        )
    except (OSError, RuntimeError, smtplib.SMTPException):
        logger.exception("Could not email order confirmation to customer")
        warnings.append("No se pudo enviar la confirmación al correo del cliente.")

    if not merchant_emails:
        warnings.append("La tienda no tiene un correo de propietario activo para avisos.")
    for email in merchant_emails:
        try:
            send_merchant_new_order(
                email,
                store_name,
                customer_name,
                turn_number,
            )
        except (OSError, RuntimeError, smtplib.SMTPException):
            logger.exception("Could not email new order notification to merchant")
            warnings.append("No se pudo enviar el aviso de pedido a un propietario.")
    return warnings


def notify_customer_order_update(
    *,
    store_slug: str,
    store_name: str,
    customer_email: str | None,
    turn_number: str,
    tracking_code: str,
    status: str,
    payment_status: str,
) -> list[str]:
    if not customer_email:
        return ["El pedido no tiene correo de cliente para enviar el aviso."]

    try:
        send_customer_order_update(
            customer_email,
            store_name,
            turn_number,
            ORDER_STATUS_LABELS.get(status, status),
            "Pagado" if payment_status == "pagado" else "Pendiente",
            store_order_tracking_url(store_slug, tracking_code),
        )
    except (OSError, RuntimeError, smtplib.SMTPException):
        logger.exception("Could not email customer order update")
        return ["No se pudo enviar el cambio de estado al correo del cliente."]
    return []
