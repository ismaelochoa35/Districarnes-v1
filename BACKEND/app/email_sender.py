import os
import smtplib
import ssl
from email.message import EmailMessage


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
