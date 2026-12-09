import os
import unittest
from unittest.mock import MagicMock, patch

from app.database import get_connection
from app.email_sender import (
    _send_email,
    send_customer_order_access_code,
    send_customer_order_confirmation,
    send_customer_order_update,
    send_merchant_new_order,
    send_password_reset_code,
    send_verification_code,
    store_order_tracking_url,
)
from app.order_notifications import (
    notify_customer_order_update,
    notify_new_order,
)


class DatabaseConnectionTests(unittest.TestCase):
    def test_connection_uses_default_tls_configuration(self):
        settings = {
            "DB_HOST": "db.example",
            "DB_PORT": "3306",
            "DB_USER": "app",
            "DB_PASSWORD": "secret",
            "DB_NAME": "districarnes",
        }
        with (
            patch.dict(os.environ, settings, clear=True),
            patch("app.database.mysql.connector.connect") as connect,
        ):
            result = get_connection()

        self.assertIs(result, connect.return_value)
        self.assertEqual(
            connect.call_args.kwargs,
            {
                "host": "db.example",
                "port": 3306,
                "user": "app",
                "password": "secret",
                "database": "districarnes",
                "ssl_disabled": False,
            },
        )

    def test_connection_supports_custom_ca_and_explicit_tls_disable(self):
        settings = {
            "DB_HOST": "db.example",
            "DB_PORT": "22600",
            "DB_USER": "app",
            "DB_PASSWORD": "secret",
            "DB_NAME": "defaultdb",
            "DB_SSL_CA": "ca.pem",
        }
        with (
            patch.dict(os.environ, settings, clear=True),
            patch("app.database.mysql.connector.connect") as connect,
        ):
            get_connection()

        self.assertEqual(connect.call_args.kwargs["ssl_ca"], "ca.pem")
        self.assertNotIn("ssl_disabled", connect.call_args.kwargs)

        settings["DB_SSL_DISABLED"] = "true"
        with (
            patch.dict(os.environ, settings, clear=True),
            patch("app.database.mysql.connector.connect") as connect,
        ):
            get_connection()

        self.assertTrue(connect.call_args.kwargs["ssl_disabled"])


class EmailSenderTests(unittest.TestCase):
    def test_email_sender_rejects_missing_configuration_and_invalid_port(self):
        with (
            patch.dict(os.environ, {"SMTP_HOST": "", "SMTP_FROM": ""}, clear=True),
            self.assertRaisesRegex(RuntimeError, "no está configurado"),
        ):
            _send_email("client@example.com", "Pedido", "Contenido")

        settings = {
            "SMTP_HOST": "smtp.example.com",
            "SMTP_FROM": "noreply@example.com",
            "SMTP_PORT": "invalid",
        }
        with (
            patch.dict(os.environ, settings, clear=True),
            self.assertRaisesRegex(RuntimeError, "SMTP_PORT"),
        ):
            _send_email("client@example.com", "Pedido", "Contenido")

    def test_email_sender_uses_tls_authentication_and_sends_message(self):
        smtp = MagicMock()
        smtp_context = MagicMock()
        smtp_context.__enter__.return_value = smtp
        settings = {
            "SMTP_HOST": "smtp.example.com",
            "SMTP_FROM": "noreply@example.com",
            "SMTP_PORT": "587",
            "SMTP_USER": "smtp-user",
            "SMTP_PASSWORD": "smtp-password",
            "SMTP_USE_TLS": "true",
        }
        with (
            patch.dict(os.environ, settings, clear=True),
            patch("app.email_sender.smtplib.SMTP", return_value=smtp_context) as client,
        ):
            _send_email("client@example.com", "Pedido", "Contenido")

        client.assert_called_once_with("smtp.example.com", 587, timeout=15)
        smtp.starttls.assert_called_once()
        smtp.login.assert_called_once_with("smtp-user", "smtp-password")
        message = smtp.send_message.call_args.args[0]
        self.assertEqual(message["To"], "client@example.com")
        self.assertEqual(message["Subject"], "Pedido")

    def test_email_sender_can_send_without_tls_or_authentication(self):
        smtp = MagicMock()
        smtp_context = MagicMock()
        smtp_context.__enter__.return_value = smtp
        settings = {
            "SMTP_HOST": "localhost",
            "SMTP_FROM": "noreply@example.com",
            "SMTP_PORT": "1025",
            "SMTP_USER": "",
            "SMTP_USE_TLS": "false",
        }
        with (
            patch.dict(os.environ, settings, clear=True),
            patch("app.email_sender.smtplib.SMTP", return_value=smtp_context),
        ):
            _send_email("client@example.com", "Pedido", "Contenido")

        smtp.starttls.assert_not_called()
        smtp.login.assert_not_called()
        smtp.send_message.assert_called_once()

    def test_email_templates_and_tracking_url(self):
        with patch("app.email_sender._send_email") as send:
            send_verification_code("owner@example.com", "123456")
            send_password_reset_code("owner@example.com", "234567")
            send_customer_order_access_code("client@example.com", "345678")
            send_customer_order_confirmation(
                "client@example.com",
                "Carnes Ñandú",
                "A01",
                "https://example.com/seguimiento",
            )
            send_merchant_new_order(
                "owner@example.com",
                "Carnes Ñandú",
                "Ana",
                "A01",
            )
            send_customer_order_update(
                "client@example.com",
                "Carnes Ñandú",
                "A01",
                "En preparación",
                "Pendiente",
                "https://example.com/seguimiento",
            )

        self.assertEqual(send.call_count, 6)
        self.assertIn("123456", send.call_args_list[0].args[2])
        self.assertIn("A01", send.call_args_list[3].args[2])
        self.assertIn("/carnicero", send.call_args_list[4].args[2])
        self.assertEqual(
            store_order_tracking_url("carnes & más", "code/123"),
            "http://localhost:5173/tienda/carnes%20%26%20m%C3%A1s?pedido=code%2F123",
        )


class OrderNotificationTests(unittest.TestCase):
    def test_new_order_notifies_customer_and_every_active_merchant(self):
        with (
            patch("app.order_notifications.send_customer_order_confirmation") as customer,
            patch("app.order_notifications.send_merchant_new_order") as merchant,
        ):
            warnings = notify_new_order(
                store_slug="carnes-imo",
                store_name="Districarnes IMO",
                customer_name="Ana",
                customer_email="ana@example.com",
                turn_number="A01",
                tracking_code="tracking-code",
                merchant_emails=["uno@example.com", "dos@example.com"],
            )

        self.assertEqual(warnings, [])
        customer.assert_called_once()
        self.assertEqual(merchant.call_count, 2)

    def test_new_order_reports_missing_recipients_and_delivery_failures(self):
        with (
            patch(
                "app.order_notifications.send_customer_order_confirmation",
                side_effect=RuntimeError("SMTP unavailable"),
            ),
            patch(
                "app.order_notifications.send_merchant_new_order",
                side_effect=RuntimeError("SMTP unavailable"),
            ),
            self.assertLogs("app.order_notifications", level="ERROR"),
        ):
            warnings = notify_new_order(
                store_slug="carnes-imo",
                store_name="Districarnes IMO",
                customer_name="Ana",
                customer_email="ana@example.com",
                turn_number="A01",
                tracking_code="tracking-code",
                merchant_emails=["owner@example.com"],
            )
            no_owner_warnings = notify_new_order(
                store_slug="carnes-imo",
                store_name="Districarnes IMO",
                customer_name="Ana",
                customer_email="ana@example.com",
                turn_number="A02",
                tracking_code="tracking-code-2",
                merchant_emails=[],
            )

        self.assertEqual(len(warnings), 2)
        self.assertTrue(any("no tiene un correo" in warning for warning in no_owner_warnings))

    def test_customer_update_handles_missing_address_failure_and_success(self):
        missing = notify_customer_order_update(
            store_slug="carnes-imo",
            store_name="Districarnes IMO",
            customer_email=None,
            turn_number="A01",
            tracking_code="tracking-code",
            status="recibido",
            payment_status="pendiente",
        )
        self.assertTrue(missing)

        with (
            patch(
                "app.order_notifications.send_customer_order_update",
                side_effect=RuntimeError("SMTP unavailable"),
            ),
            self.assertLogs("app.order_notifications", level="ERROR"),
        ):
            failed = notify_customer_order_update(
                store_slug="carnes-imo",
                store_name="Districarnes IMO",
                customer_email="ana@example.com",
                turn_number="A01",
                tracking_code="tracking-code",
                status="estado-desconocido",
                payment_status="pagado",
            )

        self.assertTrue(failed)
        with patch("app.order_notifications.send_customer_order_update") as send:
            warnings = notify_customer_order_update(
                store_slug="carnes-imo",
                store_name="Districarnes IMO",
                customer_email="ana@example.com",
                turn_number="A01",
                tracking_code="tracking-code",
                status="entregado",
                payment_status="pagado",
            )

        self.assertEqual(warnings, [])
        self.assertEqual(send.call_args.args[3:5], ("Entregado", "Pagado"))


if __name__ == "__main__":
    unittest.main()
