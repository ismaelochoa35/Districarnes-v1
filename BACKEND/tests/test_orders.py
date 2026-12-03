import unittest
from datetime import date
from decimal import Decimal
from uuid import UUID, uuid4
from unittest.mock import patch

from fastapi import HTTPException

from app.api.routes.orders import create_order, format_turn_number, read_public_order
from app.schemas.orders import OrderCreate, OrderItemCreate, OrderReceipt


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
            return {"id": 7}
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
            items=[OrderItemCreate(product_id=12, quantity=Decimal("1"))],
        )

    def test_customer_details_cannot_be_blank(self):
        with self.assertRaises(ValueError):
            OrderCreate(
                customer_name="  ",
                items=[OrderItemCreate(product_id=12, quantity=Decimal("1"))],
            )

    def test_order_can_be_created_with_only_name_and_note(self):
        order = OrderCreate(
            customer_name="Ana Pérez",
            notes="Sin sal",
            items=[OrderItemCreate(product_id=12, quantity=Decimal("1"))],
        )
        self.assertEqual(order.customer_name, "Ana Pérez")
        self.assertEqual(order.notes, "Sin sal")

    def test_order_gets_next_daily_turn_and_is_saved_as_pending_payment(self):
        connection = FakeConnection()
        with patch(
            "app.api.routes.orders.get_connection",
            return_value=connection,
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
        self.assertIsNone(order_insert[6])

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
            "payment_status": "pendiente",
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


if __name__ == "__main__":
    unittest.main()
