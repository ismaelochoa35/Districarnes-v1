from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
import unittest
from unittest.mock import patch

from fastapi import HTTPException

from app.api.routes.customer import (
    request_order_access_code,
    verify_order_access_code,
)
from app.schemas.orders import (
    CustomerOrderAccessRequest,
    CustomerOrderAccessVerify,
    CustomerOrderHistory,
)


class CustomerAccessCursor:
    def __init__(
        self,
        *,
        has_orders=True,
        has_recoverable_orders=False,
        access_code_row=None,
        history_rows=None,
    ):
        self.has_orders = has_orders
        self.has_recoverable_orders = has_recoverable_orders
        self.access_code_row = access_code_row
        self.history_rows = history_rows or []
        self.query = ""
        self.queries = []

    def execute(self, query, parameters=None):
        self.query = query
        self.queries.append((query, parameters))

    def fetchone(self):
        if "FROM pedidos" in self.query:
            if "codigo_publico IN" in self.query:
                return {"id": 18} if self.has_recoverable_orders else None
            return {"id": 18} if self.has_orders else None
        if "FROM codigos_acceso_pedidos_cliente" in self.query:
            return self.access_code_row
        return None

    def fetchall(self):
        if "LEFT JOIN detalle_pedido" in self.query:
            return self.history_rows
        return []

    def close(self):
        pass


class CustomerAccessConnection:
    def __init__(self, cursor):
        self.fake_cursor = cursor
        self.committed = False
        self.rolled_back = False
        self.closed = False

    def start_transaction(self):
        pass

    def cursor(self, dictionary=False):
        return self.fake_cursor

    def commit(self):
        self.committed = True

    def rollback(self):
        self.rolled_back = True

    def close(self):
        self.closed = True


class CustomerOrderAccessTests(unittest.TestCase):
    def test_request_code_uses_generic_response_and_sends_one_time_code(self):
        cursor = CustomerAccessCursor(access_code_row={
            "reenviar_despues": datetime.now(timezone.utc).replace(tzinfo=None)
            - timedelta(seconds=1),
        })
        connection = CustomerAccessConnection(cursor)
        request = CustomerOrderAccessRequest(email=" Ana@Example.COM ")

        with (
            patch("app.api.routes.customer.get_connection", return_value=connection),
            patch("app.api.routes.customer.hash_password", return_value="hashed-code"),
            patch("app.api.routes.customer.secrets.randbelow", return_value=12345),
            patch("app.api.routes.customer.send_customer_order_access_code") as send_code,
        ):
            result = request_order_access_code(request)

        self.assertIn("Si encontramos pedidos", result["message"])
        send_code.assert_called_once_with("ana@example.com", "012345")
        update = next(
            values
            for query, values in cursor.queries
            if "SET codigo_hash = %s" in query
        )
        self.assertEqual(update[0], "hashed-code")
        self.assertTrue(connection.committed)
        self.assertTrue(connection.closed)

    def test_request_for_unknown_email_does_not_send_code(self):
        connection = CustomerAccessConnection(
            CustomerAccessCursor(has_orders=False)
        )
        with (
            patch("app.api.routes.customer.get_connection", return_value=connection),
            patch("app.api.routes.customer.send_customer_order_access_code") as send_code,
        ):
            result = request_order_access_code(
                CustomerOrderAccessRequest(email="unknown@example.com")
            )

        self.assertIn("Si encontramos pedidos", result["message"])
        send_code.assert_not_called()
        self.assertTrue(connection.committed)

    def test_request_respects_code_resend_cooldown(self):
        cursor = CustomerAccessCursor(access_code_row={
            "reenviar_despues": datetime.now(timezone.utc).replace(tzinfo=None)
            + timedelta(seconds=30),
        })
        connection = CustomerAccessConnection(cursor)

        with (
            patch("app.api.routes.customer.get_connection", return_value=connection),
            patch("app.api.routes.customer.send_customer_order_access_code") as send_code,
        ):
            result = request_order_access_code(
                CustomerOrderAccessRequest(email="ana@example.com")
            )

        self.assertIn("Si encontramos pedidos", result["message"])
        send_code.assert_not_called()
        self.assertFalse(any(
            "SET codigo_hash = %s" in query for query, _ in cursor.queries
        ))
        self.assertTrue(connection.committed)

    def test_request_can_send_code_for_unclaimed_local_tracking_code(self):
        cursor = CustomerAccessCursor(
            has_orders=False,
            has_recoverable_orders=True,
            access_code_row={
                "reenviar_despues": datetime.now(timezone.utc).replace(tzinfo=None)
                - timedelta(seconds=1),
            },
        )
        connection = CustomerAccessConnection(cursor)
        tracking_code = "a1b2c3d4-e5f6-4789-8abc-0123456789ab"

        with (
            patch("app.api.routes.customer.get_connection", return_value=connection),
            patch("app.api.routes.customer.hash_password", return_value="hashed-code"),
            patch("app.api.routes.customer.secrets.randbelow", return_value=12345),
            patch("app.api.routes.customer.send_customer_order_access_code") as send_code,
        ):
            result = request_order_access_code(
                CustomerOrderAccessRequest(
                    email="ana@example.com",
                    tracking_codes=[tracking_code],
                )
            )

        self.assertIn("Si encontramos pedidos", result["message"])
        send_code.assert_called_once_with("ana@example.com", "012345")
        lookup = next(
            values for query, values in cursor.queries if "codigo_publico IN" in query
        )
        self.assertEqual(lookup, (tracking_code, "ana@example.com"))
        self.assertTrue(connection.committed)

    def test_wrong_code_increments_attempt_count(self):
        cursor = CustomerAccessCursor(access_code_row={
            "codigo_hash": "hashed-code",
            "intentos_fallidos": 0,
            "expira_en": datetime.now(timezone.utc).replace(tzinfo=None)
            + timedelta(minutes=5),
            "usado_en": None,
        })
        connection = CustomerAccessConnection(cursor)

        with (
            patch("app.api.routes.customer.get_connection", return_value=connection),
            patch("app.api.routes.customer.verify_password", return_value=False),
        ):
            with self.assertRaises(HTTPException) as error:
                verify_order_access_code(
                    CustomerOrderAccessVerify(
                        email="ana@example.com",
                        code="000000",
                    )
                )

        self.assertEqual(error.exception.status_code, 400)
        self.assertTrue(any(
            "intentos_fallidos = intentos_fallidos + 1" in query
            for query, _ in cursor.queries
        ))
        self.assertTrue(connection.committed)

    def test_expired_code_is_rejected(self):
        connection = CustomerAccessConnection(CustomerAccessCursor(
            access_code_row={
                "codigo_hash": "hashed-code",
                "intentos_fallidos": 0,
                "expira_en": datetime.now(timezone.utc).replace(tzinfo=None)
                - timedelta(seconds=1),
                "usado_en": None,
            },
        ))

        with (
            patch("app.api.routes.customer.get_connection", return_value=connection),
            patch("app.api.routes.customer.verify_password") as verify,
        ):
            with self.assertRaises(HTTPException) as error:
                verify_order_access_code(
                    CustomerOrderAccessVerify(
                        email="ana@example.com",
                        code="123456",
                    )
                )

        self.assertEqual(error.exception.status_code, 400)
        verify.assert_not_called()
        self.assertTrue(connection.rolled_back)

    def test_valid_code_returns_orders_from_all_stores(self):
        cursor = CustomerAccessCursor(
            access_code_row={
                "codigo_hash": "hashed-code",
                "intentos_fallidos": 0,
                "expira_en": datetime.now(timezone.utc).replace(tzinfo=None)
                + timedelta(minutes=5),
                "usado_en": None,
            },
            history_rows=[{
                "tracking_code": "a1b2c3d4-e5f6-4789-8abc-0123456789ab",
                "turn_number": "A01",
                "turn_date": date(2026, 12, 1),
                "status": "confirmado",
                "payment_status": "pendiente",
                "cancellation_reason": None,
                "payment_method": None,
                "payment_proof_file": None,
                "estimated_total": Decimal("37000.00"),
                "store_slug": "carniceria-centro",
                "store_name": "Carnicería Centro",
                "item_name": "Punta de anca",
                "item_quantity": Decimal("1.000"),
                "item_unit": "kg",
                "item_subtotal": Decimal("37000.00"),
            }],
        )
        connection = CustomerAccessConnection(cursor)

        with (
            patch("app.api.routes.customer.get_connection", return_value=connection),
            patch("app.api.routes.customer.verify_password", return_value=True),
        ):
            orders = verify_order_access_code(
                CustomerOrderAccessVerify(
                    email="ana@example.com",
                    code="123456",
                    tracking_codes=["a1b2c3d4-e5f6-4789-8abc-0123456789ab"],
                )
            )

        validated_order = CustomerOrderHistory.model_validate(orders[0])
        self.assertEqual(validated_order.store_slug, "carniceria-centro")
        self.assertEqual(validated_order.items[0].name, "Punta de anca")
        self.assertTrue(any(
            "SET usado_en = %s" in query for query, _ in cursor.queries
        ))
        self.assertTrue(any(
            "UPDATE pedidos" in query and "SET cliente_correo = %s" in query
            for query, _ in cursor.queries
        ))
        self.assertTrue(connection.committed)
