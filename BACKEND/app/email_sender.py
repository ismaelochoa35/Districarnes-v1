import os
import smtplib
import ssl
from email.message import EmailMessage
from urllib.parse import quote


def _send_email(recipient: str, subject: str, body: str) -> None:
    host = os.getenv("SMTP_HOST", "").strip()
    sender = os.getenv("SMTP_FROM", "").strip()
    if not host or not sender:
        raise RuntimeError("El envío de correo no está configurado")

    try:
        port = int(os.getenv("SMTP_PORT", "1025"))
    except ValueError as error:
        raise RuntimeError("SMTP_PORT debe ser un número") from error

    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = sender
    message["To"] = recipient
    message.set_content(body)

    with smtplib.SMTP(host, port, timeout=15) as smtp:
        if os.getenv("SMTP_USE_TLS", "false").strip().lower() in {
            "1",
            "true",
            "yes",
            "on",
        }:
            smtp.starttls(context=ssl.create_default_context())
        username = os.getenv("SMTP_USER", "").strip()
        password = os.getenv("SMTP_PASSWORD", "")
        if username:
            smtp.login(username, password)
        smtp.send_message(message)


def send_verification_code(recipient: str, code: str) -> None:
    _send_email(
        recipient,
        "Tu código de verificación de Districarnes",
        "Usa este código para activar tu cuenta de carnicería:\n\n"
        f"{code}\n\n"
        "El código vence en 10 minutos. Si no solicitaste esta cuenta, "
        "puedes ignorar este mensaje.",
    )


def send_password_reset_code(recipient: str, code: str) -> None:
    _send_email(
        recipient,
        "Código para recuperar tu cuenta de Districarnes",
        "Usa este código para restablecer la contraseña de tu cuenta:\n\n"
        f"{code}\n\n"
        "El código vence en 10 minutos. Si no solicitaste este cambio, "
        "puedes ignorar este mensaje.",
    )


def send_customer_order_access_code(recipient: str, code: str) -> None:
    _send_email(
        recipient,
        "Código para recuperar tus pedidos de Districarnes",
        "Usa este código para consultar tus pedidos desde otro dispositivo:\n\n"
        f"{code}\n\n"
        "El código vence en 10 minutos y solo se puede usar una vez. "
        "Si no solicitaste este código, puedes ignorar este mensaje.",
    )


def send_customer_order_confirmation(
    recipient: str,
    store_name: str,
    turn_number: str,
    tracking_url: str,
) -> None:
    _send_email(
        recipient,
        f"Pedido recibido - {store_name}",
        f"Tu pedido fue recibido por {store_name}.\n"
        f"Turno: {turn_number}\n\n"
        "Consulta el estado y los detalles aquí:\n"
        f"{tracking_url}\n\n"
        "Conserva este correo para volver a consultar tu pedido.",
    )


def send_merchant_new_order(
    recipient: str,
    store_name: str,
    customer_name: str,
    turn_number: str,
) -> None:
    _send_email(
        recipient,
        f"Nuevo pedido {turn_number} - {store_name}",
        f"{customer_name} acaba de crear un pedido.\n"
        f"Turno: {turn_number}\n\n"
        "Ingresa al panel de la carnicería para revisar los productos y "
        "gestionar el pedido:\n"
        f"{os.getenv('FRONTEND_URL', 'http://localhost:5173').rstrip('/')}/carnicero",
    )


def send_customer_order_update(
    recipient: str,
    store_name: str,
    turn_number: str,
    status_label: str,
    payment_label: str,
    tracking_url: str,
) -> None:
    _send_email(
        recipient,
        f"Actualización del pedido {turn_number} - {store_name}",
        f"Tu pedido en {store_name} tiene una actualización.\n"
        f"Turno: {turn_number}\n"
        f"Estado: {status_label}\n"
        f"Pago: {payment_label}\n\n"
        "Consulta los detalles aquí:\n"
        f"{tracking_url}",
    )


def store_order_tracking_url(store_slug: str, tracking_code: str) -> str:
    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/")
    return (
        f"{frontend_url}/tienda/{quote(store_slug, safe='')}"
        f"?pedido={quote(tracking_code, safe='')}"
    )
