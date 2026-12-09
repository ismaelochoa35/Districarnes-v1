import unittest
from datetime import date
from decimal import Decimal
from pathlib import Path
from tempfile import TemporaryDirectory
from uuid import UUID, uuid4
from unittest.mock import patch

from fastapi import HTTPException

from app.api.routes.orders import (
    cancel_public_order,
    create_order,
    format_turn_number,
    read_public_order,
    read_public_order_payment_proof,
)
from app.schemas.orders import (
    CustomerOrderCancellation,
    OrderCreate,
    OrderItemCreate,
    OrderReceipt,
)


class FakeCursor:
    def __init__(self, stock=10):
        self.query = ""
        self.parameters = None
        self.lastrowid = 123
        self.stock = Decimal(str(stock))
        self.executed = []

    def execute(self, query, parameters=None):
        self.query = query
        self.parameters = parameters
        self.executed.append((query, parameters))

    def fetchone(self):
        if "FROM tiendas" in self.query:
            return {"id": 7, "store_name": "Districarnes IMO"}
        if "FROM turnos_diarios" in self.query:
            return {"fecha": date(2026, 12, 2), "ultimo_numero": 99}
        return None

    def fetchall(self):
        if "FROM productos p" in self.query:
            return [{
                "id": 12,
                "name": "Punta de anca",
                "cut": "Filete",
                "unit": "kg",
                "price": Decimal("37000.00"),
                "stock": self.stock,
                "category": "Res",
            }]
        return []

    def close(self):
        pass


class FakeConnection:
    def __init__(self, stock=10):
        self.fake_cursor = FakeCursor(stock=stock)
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


class TurnNumberTests(unittest.TestCase):
    def test_turn_numbers_roll_over_letters_after_99(self):
        self.assertEqual(format_turn_number(1), "A01")
        self.assertEqual(format_turn_number(99), "A99")
        self.assertEqual(format_turn_number(100), "B01")
        self.assertEqual(format_turn_number(2574), "Z99")
        self.assertEqual(format_turn_number(2575), "AA01")

    def test_turn_number_must_be_positive(self):
        with self.assertRaises(ValueError):
            format_turn_number(0)


class CreateOrderTests(unittest.TestCase):
    def setUp(self):
        self.order = OrderCreate(
            customer_name="Ana Pérez",
            customer_email="ana@example.com",
            items=[OrderItemCreate(product_id=12, quantity=Decimal("1"))],
        )

    def test_customer_details_cannot_be_blank(self):
        with self.assertRaises(ValueError):
            OrderCreate(
                customer_name="  ",
                customer_email="ana@example.com",
                items=[OrderItemCreate(product_id=12, quantity=Decimal("1"))],
            )

    def test_order_requires_customer_email_and_normalizes_it(self):
        order = OrderCreate(
            customer_name="Ana Pérez",
            customer_email=" Ana@Example.COM ",
            notes="Sin sal",
            items=[OrderItemCreate(product_id=12, quantity=Decimal("1"))],
        )
        self.assertEqual(order.customer_name, "Ana Pérez")
        self.assertEqual(order.customer_email, "ana@example.com")
        self.assertEqual(order.notes, "Sin sal")

    def test_order_gets_next_daily_turn_and_is_saved_as_pending_payment(self):
        connection = FakeConnection()
        with (
            patch("app.api.routes.orders.get_connection", return_value=connection),
            patch(
                "app.api.routes.orders.notify_new_order",
                return_value=["No se pudo enviar la confirmación."],
            ),
        ):
            receipt = create_order("districarnes-imo", self.order)

        self.assertEqual(receipt["turn_number"], "B01")
        self.assertEqual(receipt["estimated_total"], Decimal("37000.00"))
        self.assertEqual(
            receipt["items"],
            [{
                "name": "Punta de anca",
                "quantity": Decimal("1"),
                "unit": "kg",
                "subtotal": Decimal("37000.00"),
            }],
        )
        self.assertEqual(
            OrderReceipt.model_validate(receipt).items[0].name,
            "Punta de anca",
        )
        self.assertTrue(connection.committed)
        self.assertFalse(connection.rolled_back)
        order_insert = next(
            parameters
            for query, parameters in connection.fake_cursor.executed
            if "INSERT INTO pedidos" in query
        )
        self.assertEqual(order_insert[0], receipt["tracking_code"])
        self.assertEqual(UUID(receipt["tracking_code"]).version, 4)
        self.assertEqual(order_insert[3], "B01")
        self.assertIsNone(order_insert[5])
        self.assertEqual(order_insert[6], "ana@example.com")
        self.assertEqual(
            receipt["notification_warnings"],
            ["No se pudo enviar la confirmación."],
        )

    def test_insufficient_stock_does_not_consume_turn(self):
        connection = FakeConnection(stock=Decimal("0.5"))
        with patch(
            "app.api.routes.orders.get_connection",
            return_value=connection,
        ):
            with self.assertRaises(HTTPException) as error:
                create_order("districarnes-imo", self.order)

        self.assertEqual(error.exception.status_code, 409)
        self.assertTrue(connection.rolled_back)
        self.assertFalse(connection.committed)
        self.assertFalse(
            any("INSERT INTO pedidos" in query for query, _ in connection.fake_cursor.executed)
        )


class PublicOrderTrackingTests(unittest.TestCase):
    class TrackingCursor:
        def __init__(self, order):
            self.order = order
            self.query = ""
            self.parameters = None
            self.items = [{
                "name": "Punta de anca",
                "quantity": Decimal("1.000"),
                "unit": "kg",
                "subtotal": Decimal("37000.00"),
            }]
            self.queries = []

        def execute(self, query, parameters=None):
            self.query = query
            self.parameters = parameters
            self.queries.append((query, parameters))

        def fetchone(self):
            return self.order if "FROM pedidos" in self.query else None

        def fetchall(self):
            return self.items if "FROM detalle_pedido" in self.query else []

        def close(self):
            pass

    class TrackingConnection:
        def __init__(self, order):
            self.fake_cursor = PublicOrderTrackingTests.TrackingCursor(order)
            self.closed = False

        def cursor(self, dictionary=False):
            return self.fake_cursor

        def close(self):
            self.closed = True

    def test_customer_can_retrieve_order_status_by_store_and_private_tracking_code(self):
        tracking_code = uuid4()
        connection = self.TrackingConnection({
            "id": 123,
            "tracking_code": str(tracking_code),
            "turn_number": "B01",
            "status": "preparando",
            "payment_status": "pagado",
            "payment_method": "transferencia",
            "payment_proof_file": "0123456789abcdef0123456789abcdef.webp",
            "estimated_total": Decimal("37000.00"),
        })

        with patch(
            "app.api.routes.orders.get_connection",
            return_value=connection,
        ):
            receipt = read_public_order("districarnes-imo", tracking_code)

        validated = OrderReceipt.model_validate(receipt)
        self.assertEqual(validated.status, "preparando")
        self.assertEqual(validated.tracking_code, str(tracking_code))
        self.assertEqual(validated.items[0].name, "Punta de anca")
        self.assertEqual(receipt["payment_method"], "transferencia")
        self.assertEqual(
            receipt["payment_proof_url"],
            f"/api/v1/stores/districarnes-imo/orders/{tracking_code}/payment-proof",
        )
        self.assertEqual(
            connection.fake_cursor.queries[0][1],
            ("districarnes-imo", str(tracking_code)),
        )
        self.assertNotIn("customer_name", receipt)
        self.assertTrue(connection.closed)

    def test_order_tracking_does_not_cross_store_boundaries(self):
        connection = self.TrackingConnection(None)

        with patch(
            "app.api.routes.orders.get_connection",
            return_value=connection,
        ):
            with self.assertRaises(HTTPException) as error:
                read_public_order("other-store", uuid4())

        self.assertEqual(error.exception.status_code, 404)
        self.assertTrue(connection.closed)

    def test_customer_can_view_payment_proof_only_through_order_tracking_code(self):
        tracking_code = uuid4()

        class ProofCursor:
            def execute(self, query, parameters=None):
                self.parameters = parameters

            def fetchone(self):
                return {"payment_proof_file": "0123456789abcdef0123456789abcdef.webp"}

            def close(self):
                pass

        class ProofConnection:
            def __init__(self):
                self.fake_cursor = ProofCursor()
                self.closed = False

            def cursor(self, dictionary=False):
                return self.fake_cursor

            def close(self):
                self.closed = True

        connection = ProofConnection()
        with TemporaryDirectory() as directory:
            proof_path = Path(directory) / "0123456789abcdef0123456789abcdef.webp"
            proof_path.write_bytes(b"webp")
            with (
                patch("app.api.routes.orders.PAYMENT_PROOF_DIRECTORY", Path(directory)),
                patch("app.api.routes.orders.get_connection", return_value=connection),
            ):
                response = read_public_order_payment_proof("districarnes-imo", tracking_code)

        self.assertEqual(Path(response.path), proof_path)
        self.assertEqual(
            connection.fake_cursor.parameters,
            ("districarnes-imo", str(tracking_code)),
        )
        self.assertEqual(response.headers["cache-control"], "private, no-store")
        self.assertTrue(connection.closed)


class PublicOrderCancellationTests(unittest.TestCase):
    class CancellationCursor:
        def __init__(self, order):
            self.order = order
            self.query = ""
            self.queries = []

        def execute(self, query, parameters=None):
            self.query = query
            self.queries.append((query, parameters))

        def fetchone(self):
            return self.order if "FROM pedidos p" in self.query else None

        def close(self):
            pass

    class CancellationConnection:
        def __init__(self, order):
            self.fake_cursor = PublicOrderCancellationTests.CancellationCursor(order)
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

    @staticmethod
    def order(status="recibido", payment_status="pendiente"):
        return {
            "order_id": 123,
            "store_id": 7,
            "status": status,
            "payment_status": payment_status,
            "tracking_code": str(uuid4()),
            "turn_number": "A01",
            "customer_email": "ana@example.com",
            "store_slug": "districarnes-imo",
            "store_name": "Districarnes IMO",
        }

    def test_customer_can_cancel_received_order_with_reason(self):
        order = self.order()
        connection = self.CancellationConnection(order)
        with (
            patch("app.api.routes.orders.get_connection", return_value=connection),
            patch("app.api.routes.orders.release_order_inventory") as release_inventory,
            patch(
                "app.api.routes.orders.notify_customer_order_update",
                return_value=[],
            ) as notify_customer,
        ):
            result = cancel_public_order(
                "districarnes-imo",
                UUID(order["tracking_code"]),
                CustomerOrderCancellation(reason="Cambio de planes"),
            )

        self.assertEqual(result["status"], "cancelado")
        self.assertEqual(result["cancellation_reason"], "Cambio de planes")
        release_inventory.assert_not_called()
        update = next(
            values
            for query, values in connection.fake_cursor.queries
            if "SET estado = 'cancelado'" in query
        )
        self.assertEqual(update, ("Cambio de planes", 123, 7))
        history = next(
            values
            for query, values in connection.fake_cursor.queries
            if "INSERT INTO historial_pedido" in query
        )
        self.assertEqual(history, (123, "recibido", "Cambio de planes"))
        notify_customer.assert_called_once()
        self.assertTrue(connection.committed)
        self.assertFalse(connection.rolled_back)
        self.assertTrue(connection.closed)

    def test_customer_cancellation_releases_confirmed_order_inventory(self):
        order = self.order(status="confirmado")
        connection = self.CancellationConnection(order)
        with (
            patch("app.api.routes.orders.get_connection", return_value=connection),
            patch("app.api.routes.orders.release_order_inventory") as release_inventory,
            patch("app.api.routes.orders.notify_customer_order_update", return_value=[]),
        ):
            cancel_public_order(
                "districarnes-imo",
                UUID(order["tracking_code"]),
                CustomerOrderCancellation(reason="El pedido fue duplicado"),
            )

        release_inventory.assert_called_once_with(
            connection.fake_cursor,
            123,
            7,
            None,
        )
        self.assertTrue(connection.committed)

    def test_customer_cannot_cancel_preparing_or_paid_order(self):
        for status, payment_status in (
            ("preparando", "pendiente"),
            ("confirmado", "pagado"),
            ("entregado", "pagado"),
        ):
            with self.subTest(status=status, payment_status=payment_status):
                order = self.order(status=status, payment_status=payment_status)
                connection = self.CancellationConnection(order)
                with (
                    patch("app.api.routes.orders.get_connection", return_value=connection),
                    patch("app.api.routes.orders.release_order_inventory") as release_inventory,
                ):
                    with self.assertRaises(HTTPException) as error:
                        cancel_public_order(
                            "districarnes-imo",
                            UUID(order["tracking_code"]),
                            CustomerOrderCancellation(reason="Cambio de planes"),
                        )

                self.assertEqual(error.exception.status_code, 409)
                self.assertFalse(connection.committed)
                self.assertTrue(connection.rolled_back)
                self.assertFalse(any(
                    "SET estado = 'cancelado'" in query
                    for query, _ in connection.fake_cursor.queries
                ))
                release_inventory.assert_not_called()

    def test_cancellation_reason_is_trimmed_and_required(self):
        request = CustomerOrderCancellation(reason="  Cambio de planes  ")
        self.assertEqual(request.reason, "Cambio de planes")
        with self.assertRaises(ValueError):
            CustomerOrderCancellation(reason="   ")


if __name__ == "__main__":
    unittest.main()
