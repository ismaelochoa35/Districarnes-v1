import asyncio
import hashlib
import io
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from fastapi import HTTPException, Response
from PIL import Image
from starlette.requests import Request

from app.api.routes.merchant import (
    change_password,
    login,
    request_password_reset,
    reset_merchant_password,
    require_completed_password_change,
    normalize_store_logo,
    update_store_hours,
    update_merchant_order,
    update_store_location,
    upload_store_logo,
)
from app.auth import hash_password, verify_password
from app.schemas.merchant import (
    MerchantLogin,
    MerchantOrderUpdate,
    MerchantPasswordChange,
    MerchantPasswordReset,
    MerchantPasswordResetRequest,
    MerchantRegistration,
    MerchantStoreHour,
    MerchantStoreHoursUpdate,
    MerchantStoreLocationUpdate,
    MerchantVerificationCode,
)


class FakeCursor:
    def __init__(self, merchant):
        self.merchant = merchant
        self.query = ""
        self.parameters = None
        self.executed = []

    def execute(self, query, parameters=None):
        self.query = query
        self.parameters = parameters
        self.executed.append((query, parameters))

    def fetchone(self):
        if "FROM administradores a" in self.query:
            return self.merchant
        return None

    def close(self):
        pass


class FakeConnection:
    def __init__(self, merchant):
        self.fake_cursor = FakeCursor(merchant)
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


class ScriptedCursor:
    def __init__(self, results):
        self.results = list(results)
        self.executed = []
        self.lastrowid = 73

    def execute(self, query, parameters=None):
        self.executed.append((query, parameters))

    def fetchone(self):
        return self.results.pop(0)

    def close(self):
        pass


class PasswordHashTests(unittest.TestCase):
    def test_password_hash_uses_salt_and_verifies_password(self):
        first_hash = hash_password("very-secure-password")
        second_hash = hash_password("very-secure-password")

        self.assertNotEqual(first_hash, second_hash)
        self.assertTrue(verify_password("very-secure-password", first_hash))
        self.assertFalse(verify_password("wrong-password", first_hash))

    def test_legacy_sha256_password_hash_can_be_verified(self):
        old_hash = hashlib.sha256(b"legacy-password").hexdigest()

        self.assertTrue(verify_password("legacy-password", old_hash))
        self.assertFalse(verify_password("wrong-password", old_hash))


class MerchantLoginTests(unittest.TestCase):
    def setUp(self):
        self.password = "correct-horse-battery"
        self.merchant = {
            "id": 8,
            "name": "Propietaria IMO",
            "email": "owner@example.com",
            "password_hash": hash_password(self.password),
            "role": "propietario",
            "must_change_password": True,
            "store_id": 1,
            "store_slug": "districarnes-imo",
            "store_name": "Districarnes IMO",
        }

    def test_login_stores_only_hashed_session_and_returns_public_identity(self):
        connection = FakeConnection(self.merchant)
        response = Response()

        with patch(
            "app.api.routes.merchant.get_connection",
            return_value=connection,
        ):
            result = login(
                MerchantLogin(email=" OWNER@example.com ", password=self.password),
                response,
            )

        self.assertEqual(result["store_slug"], "districarnes-imo")
        self.assertTrue(result["must_change_password"])
        self.assertNotIn("password_hash", result)
        login_query = next(
            query
            for query, _ in connection.fake_cursor.executed
            if "FROM administradores a" in query
        )
        self.assertNotIn("t.slug = 'districarnes-imo'", login_query)
        self.assertIn("HttpOnly", response.headers["set-cookie"])
        session_insert = next(
            parameters
            for query, parameters in connection.fake_cursor.executed
            if "INSERT INTO sesiones_administrador" in query
        )
        self.assertEqual(session_insert[0], self.merchant["id"])
        self.assertNotEqual(session_insert[1], response.headers["set-cookie"].split("=", 1)[1].split(";", 1)[0])
        self.assertTrue(connection.committed)
        self.assertTrue(connection.closed)

    def test_invalid_password_is_rejected_without_creating_session(self):
        connection = FakeConnection(self.merchant)

        with patch(
            "app.api.routes.merchant.get_connection",
            return_value=connection,
        ):
            with self.assertRaises(HTTPException) as error:
                login(
                    MerchantLogin(email="owner@example.com", password="wrong-password"),
                    Response(),
                )

        self.assertEqual(error.exception.status_code, 401)
        self.assertTrue(connection.rolled_back)
        self.assertFalse(
            any(
                "INSERT INTO sesiones_administrador" in query
                for query, _ in connection.fake_cursor.executed
            )
        )

    def test_password_change_requires_a_distinct_password_of_twelve_characters(self):
        with self.assertRaises(ValueError):
            MerchantPasswordChange(
                current_password="temporary-password",
                new_password="short",
            )
        with self.assertRaises(ValueError):
            MerchantPasswordChange(
                current_password="same-password-123",
                new_password="same-password-123",
            )

    def test_temporary_password_blocks_merchant_features(self):
        with self.assertRaises(HTTPException) as error:
            require_completed_password_change({"must_change_password": True})

        self.assertEqual(error.exception.status_code, 403)

    def test_change_password_clears_forced_change_flag(self):
        current_password = "temporary-password-123"
        cursor = FakeCursor(
            {
                "password_hash": hash_password(current_password),
            }
        )
        cursor.fetchone = lambda: {"password_hash": hash_password(current_password)}
        connection = FakeConnection({})
        connection.fake_cursor = cursor
        request = Request(
            {
                "type": "http",
                "method": "POST",
                "path": "/api/v1/merchant/auth/change-password",
                "headers": [(b"cookie", b"merchant_session=token-value")],
                "query_string": b"",
                "server": ("testserver", 80),
                "client": ("testclient", 50000),
                "scheme": "http",
                "root_path": "",
                "http_version": "1.1",
            }
        )
        merchant = {
            "id": 8,
            "store_id": 1,
            "name": "Propietaria demo",
            "email": "owner@example.com",
            "role": "propietario",
            "store_slug": "tienda-demo",
            "store_name": "Tienda demo",
            "must_change_password": True,
        }

        with patch(
            "app.api.routes.merchant.get_connection",
            return_value=connection,
        ):
            result = change_password(
                MerchantPasswordChange(
                    current_password=current_password,
                    new_password="my-new-secure-password",
                ),
                request,
                merchant,
            )

        self.assertFalse(result["must_change_password"])
        password_update = next(
            parameters
            for query, parameters in cursor.executed
            if "SET password_hash = %s" in query
        )
        self.assertTrue(verify_password("my-new-secure-password", password_update[0]))
        self.assertTrue(connection.committed)

    def test_paid_order_requires_payment_method(self):
        with self.assertRaises(ValueError):
            MerchantOrderUpdate(mark_paid=True)

        update = MerchantOrderUpdate(
            mark_paid=True,
            payment_method="efectivo",
        )
        self.assertEqual(update.payment_method, "efectivo")

    def test_registration_normalizes_email_and_rejects_short_password(self):
        registration = MerchantRegistration(
            store_name="Carnes del Barrio",
            name="Ana Pérez",
            email=" ANA@EXAMPLE.COM ",
            password="secure-password-123",
            address="Calle 10 # 20-30",
            locality="Suba",
            latitude=4.711,
            longitude=-74.0721,
        )
        self.assertEqual(registration.email, "ana@example.com")
        self.assertEqual(registration.city, "Bogotá")
        self.assertEqual(registration.department, "Bogotá D.C.")

        with self.assertRaises(ValueError):
            MerchantRegistration(
                store_name="Carnes del Barrio",
                name="Ana Pérez",
                email="ana@example.com",
                password="short",
                address="Calle 10 # 20-30",
                locality="Suba",
                latitude=4.711,
                longitude=-74.0721,
            )

        with self.assertRaises(ValueError):
            MerchantRegistration(
                store_name="Carnes del Barrio",
                name="Ana Pérez",
                email="ana@example.com",
                password="secure-password-123",
                address="Calle 10 # 20-30",
                locality="Suba",
            )

    def test_registration_accepts_a_complete_location_and_rejects_partial_coordinates(self):
        registration = MerchantRegistration(
            store_name="Carnes del Barrio",
            name="Ana Pérez",
            email="ana@example.com",
            password="secure-password-123",
            address="Calle 10 # 20-30",
            locality="Suba",
            city="Bogotá",
            department="Bogotá D.C.",
            latitude=4.711,
            longitude=-74.0721,
        )
        self.assertEqual(float(registration.latitude), 4.711)
        self.assertEqual(float(registration.longitude), -74.0721)

        with self.assertRaises(ValueError):
            MerchantRegistration(
                store_name="Carnes del Barrio",
                name="Ana Pérez",
                email="ana@example.com",
                password="secure-password-123",
                address="Calle 10 # 20-30",
                locality="Suba",
                latitude=4.711,
            )

        with self.assertRaises(ValueError):
            MerchantRegistration(
                store_name="Carnes del Barrio",
                name="Ana Pérez",
                email="ana@example.com",
                password="secure-password-123",
                address="Calle 10 # 20-30",
                locality="Suba",
                latitude=91,
                longitude=0,
            )

    def test_owner_can_update_their_store_coordinates(self):
        merchant = {"store_id": 42, "must_change_password": False}
        location = MerchantStoreLocationUpdate(
            latitude="4.570900",
            longitude="-74.297300",
        )
        connection = FakeConnection(merchant)

        with patch(
            "app.api.routes.merchant.get_connection",
            return_value=connection,
        ):
            result = update_store_location(location, merchant)

        self.assertEqual(result["latitude"], location.latitude)
        self.assertEqual(result["longitude"], location.longitude)
        self.assertIn("UPDATE tiendas", connection.fake_cursor.executed[0][0])
        self.assertEqual(
            connection.fake_cursor.executed[0][1],
            (location.latitude, location.longitude, merchant["store_id"]),
        )
        self.assertTrue(connection.committed)
        self.assertTrue(connection.closed)

    def test_store_location_rejects_out_of_range_coordinates(self):
        with self.assertRaises(ValueError):
            MerchantStoreLocationUpdate(latitude=91, longitude=-74)

    def test_verification_code_requires_six_digits(self):
        with self.assertRaises(ValueError):
            MerchantVerificationCode(email="ana@example.com", code="abc123")
        with self.assertRaises(ValueError):
            MerchantPasswordReset(
                email="ana@example.com",
                code="123",
                new_password="new-password-secure",
            )
        with self.assertRaises(ValueError):
            MerchantPasswordReset(
                email="ana@example.com",
                code="123456",
                new_password="short",
            )

    def test_password_reset_sends_a_hashed_six_digit_code(self):
        connection = FakeConnection({})
        cursor = ScriptedCursor([{"id": 8}, None])
        connection.fake_cursor = cursor
        with (
            patch("app.api.routes.merchant.get_connection", return_value=connection),
            patch("app.api.routes.merchant.send_password_reset_code") as send_code,
        ):
            result = request_password_reset(
                MerchantPasswordResetRequest(email=" OWNER@example.com ")
            )

        self.assertIn("Si el correo está asociado", result["message"])
        send_code.assert_called_once()
        self.assertEqual(send_code.call_args.args[0], "owner@example.com")
        code = send_code.call_args.args[1]
        self.assertEqual(len(code), 6)
        insert_values = next(
            values
            for query, values in cursor.executed
            if "INSERT INTO tokens_recuperacion" in query
        )
        self.assertTrue(verify_password(code, insert_values[1]))
        self.assertTrue(connection.committed)

    def test_password_reset_changes_password_and_revokes_sessions(self):
        old_password = "old-password-secure"
        connection = FakeConnection({})
        cursor = ScriptedCursor([{
            "id": 24,
            "token_hash": hash_password("123456"),
            "intentos_fallidos": 0,
            "administrador_id": 8,
            "password_hash": hash_password(old_password),
        }])
        connection.fake_cursor = cursor

        with patch(
            "app.api.routes.merchant.get_connection",
            return_value=connection,
        ):
            result = reset_merchant_password(
                MerchantPasswordReset(
                    email="OWNER@example.com",
                    code="123456",
                    new_password="new-password-secure",
                )
            )

        password_update = next(
            values
            for query, values in cursor.executed
            if "SET password_hash = %s, password_change_required = FALSE" in query
        )
        self.assertTrue(verify_password("new-password-secure", password_update[0]))
        self.assertEqual(password_update[1], 8)
        self.assertTrue(
            any(
                "DELETE FROM sesiones_administrador" in query
                for query, _ in cursor.executed
            )
        )
        self.assertIn("Contraseña actualizada", result["message"])
        self.assertTrue(connection.committed)

    def test_password_reset_rejects_bad_codes_and_counts_attempts(self):
        connection = FakeConnection({})
        cursor = ScriptedCursor([{
            "id": 24,
            "token_hash": hash_password("123456"),
            "intentos_fallidos": 0,
            "administrador_id": 8,
            "password_hash": hash_password("old-password-secure"),
        }])
        connection.fake_cursor = cursor

        with patch(
            "app.api.routes.merchant.get_connection",
            return_value=connection,
        ):
            with self.assertRaises(HTTPException) as error:
                reset_merchant_password(
                    MerchantPasswordReset(
                        email="owner@example.com",
                        code="000000",
                        new_password="new-password-secure",
                    )
                )

        self.assertEqual(error.exception.status_code, 400)
        attempt_update = next(
            values
            for query, values in cursor.executed
            if "SET intentos_fallidos = %s" in query
        )
        self.assertEqual(attempt_update[0], 1)
        self.assertTrue(connection.committed)


class MerchantOrderUpdateTests(unittest.TestCase):
    class OrderCursor:
        def __init__(self, status):
            self.status = status
            self.queries = []
            self.rowcount = 1

        def execute(self, query, parameters=None):
            self.queries.append((query, parameters))

        def fetchone(self):
            return {"status": self.status, "payment_status": "pendiente"}

        def close(self):
            pass

    class OrderConnection:
        def __init__(self, status):
            self.fake_cursor = MerchantOrderUpdateTests.OrderCursor(status)
            self.committed = False
            self.rolled_back = False

        def start_transaction(self):
            pass

        def cursor(self, dictionary=False):
            return self.fake_cursor

        def commit(self):
            self.committed = True

        def rollback(self):
            self.rolled_back = True

        def close(self):
            pass

    def test_order_status_advances_and_records_history(self):
        connection = self.OrderConnection("recibido")
        merchant = {"id": 8, "store_id": 1}

        with patch(
            "app.api.routes.merchant.get_connection",
            return_value=connection,
        ):
            result = update_merchant_order(
                42,
                MerchantOrderUpdate(status="confirmado"),
                merchant,
            )

        self.assertEqual(result["status"], "confirmado")
        self.assertTrue(connection.committed)
        self.assertTrue(
            any("INSERT INTO historial_pedido" in query for query, _ in connection.fake_cursor.queries)
        )

    def test_invalid_order_status_transition_is_rejected(self):
        connection = self.OrderConnection("recibido")

        with patch(
            "app.api.routes.merchant.get_connection",
            return_value=connection,
        ):
            with self.assertRaises(HTTPException) as error:
                update_merchant_order(
                    42,
                    MerchantOrderUpdate(status="entregado"),
                    {"id": 8, "store_id": 1},
                )

        self.assertEqual(error.exception.status_code, 409)
        self.assertTrue(connection.rolled_back)
        self.assertFalse(
            any(
                query.lstrip().startswith("UPDATE pedidos")
                for query, _ in connection.fake_cursor.queries
            )
        )

    def test_paid_order_cannot_be_cancelled_without_refund_workflow(self):
        connection = self.OrderConnection("preparando")
        connection.fake_cursor.fetchone = lambda: {
            "status": "preparando",
            "payment_status": "pagado",
        }

        with patch(
            "app.api.routes.merchant.get_connection",
            return_value=connection,
        ):
            with self.assertRaises(HTTPException) as error:
                update_merchant_order(
                    42,
                    MerchantOrderUpdate(status="cancelado"),
                    {"id": 8, "store_id": 1},
                )

        self.assertEqual(error.exception.status_code, 409)
        self.assertTrue(connection.rolled_back)


class MerchantStoreSettingsTests(unittest.TestCase):
    class Upload:
        def __init__(self, content):
            self.content = content
            self.closed = False

        async def read(self, size):
            return self.content[:size]

        async def close(self):
            self.closed = True

    def create_png(self):
        image_buffer = io.BytesIO()
        Image.new("RGB", (8, 6), color=(150, 40, 35)).save(image_buffer, format="PNG")
        return image_buffer.getvalue()

    def test_store_hours_require_a_valid_entry_for_every_weekday(self):
        hours = [
            MerchantStoreHour(
                weekday=weekday,
                closed=weekday != 1,
                opens_at="09:00" if weekday == 1 else None,
                closes_at="18:00" if weekday == 1 else None,
            )
            for weekday in range(7)
        ]
        schedule = MerchantStoreHoursUpdate(hours=hours)

        self.assertEqual(len(schedule.hours), 7)
        with self.assertRaises(ValueError):
            MerchantStoreHoursUpdate(hours=hours[:-1])
        with self.assertRaises(ValueError):
            MerchantStoreHour(
                weekday=1,
                closed=False,
                opens_at="09:00",
                closes_at="09:00",
            )

    def test_store_hours_are_saved_for_all_days_in_one_transaction(self):
        connection = FakeConnection({})
        cursor = ScriptedCursor([])
        connection.fake_cursor = cursor
        schedule = MerchantStoreHoursUpdate(
            hours=[
                MerchantStoreHour(
                    weekday=weekday,
                    closed=True,
                    opens_at=None,
                    closes_at=None,
                )
                for weekday in range(7)
            ]
        )

        with patch(
            "app.api.routes.merchant.get_connection",
            return_value=connection,
        ):
            result = update_store_hours(
                schedule,
                {"store_id": 42, "must_change_password": False},
            )

        self.assertEqual(len(result), 7)
        self.assertEqual(len(cursor.executed), 7)
        self.assertTrue(all("ON DUPLICATE KEY UPDATE" in query for query, _ in cursor.executed))
        self.assertEqual(cursor.executed[0][1], (42, 0, None, None, True))
        self.assertTrue(connection.committed)

    def test_store_logo_is_reencoded_and_saved_for_the_store(self):
        uploaded_file = self.Upload(self.create_png())
        connection = FakeConnection({})
        cursor = FakeCursor({})
        cursor.fetchone = lambda: {"logo_url": None}
        connection.fake_cursor = cursor
        merchant = {"store_id": 42, "must_change_password": False}

        with TemporaryDirectory() as directory:
            with (
                patch("app.api.routes.merchant.STORE_LOGO_DIRECTORY", Path(directory)),
                patch("app.api.routes.merchant.get_connection", return_value=connection),
            ):
                result = asyncio.run(upload_store_logo(uploaded_file, merchant))
                saved_image = Path(directory) / Path(result["logo_url"]).name

            self.assertTrue(saved_image.is_file())
            with Image.open(saved_image) as stored_image:
                self.assertEqual(stored_image.format, "WEBP")
                self.assertLessEqual(max(stored_image.size), 1200)

        self.assertTrue(uploaded_file.closed)
        self.assertTrue(connection.committed)
        self.assertEqual(
            cursor.executed[-1][1],
            (result["logo_url"], merchant["store_id"]),
        )

    def test_invalid_store_logo_is_rejected_before_touching_storage(self):
        with self.assertRaises(HTTPException) as error:
            normalize_store_logo(b"not an image")

        self.assertEqual(error.exception.status_code, 400)

    def test_upload_rejects_non_images_without_database_access(self):
        uploaded_file = self.Upload(b"invalid")
        with patch("app.api.routes.merchant.get_connection") as get_connection:
            with self.assertRaises(HTTPException) as error:
                asyncio.run(
                    upload_store_logo(
                        uploaded_file,
                        {"store_id": 42, "must_change_password": False},
                    )
                )

        self.assertEqual(error.exception.status_code, 400)
        get_connection.assert_not_called()
        self.assertTrue(uploaded_file.closed)

    def test_upload_rejects_oversized_images_without_database_access(self):
        uploaded_file = self.Upload(b"12345")
        with (
            patch("app.api.routes.merchant.MAX_STORE_LOGO_SIZE", 4),
            patch("app.api.routes.merchant.get_connection") as get_connection,
        ):
            with self.assertRaises(HTTPException) as error:
                asyncio.run(
                    upload_store_logo(
                        uploaded_file,
                        {"store_id": 42, "must_change_password": False},
                    )
                )

        self.assertEqual(error.exception.status_code, 413)
        get_connection.assert_not_called()
        self.assertTrue(uploaded_file.closed)


if __name__ == "__main__":
    unittest.main()
