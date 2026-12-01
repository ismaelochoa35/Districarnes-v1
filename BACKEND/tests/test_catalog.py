import unittest
from unittest.mock import patch

from fastapi import HTTPException

from app.api.routes.catalog import list_stores, read_catalog


class FakeCursor:
    def __init__(self, store_exists=True):
        self.query = ""
        self.parameters = None
        self.queries = []
        self.store_exists = store_exists

    def execute(self, query, parameters=None):
        self.query = query
        self.parameters = parameters
        self.queries.append((query, parameters))

    def fetchone(self):
        if self.store_exists:
            return {"id": 1, "slug": "districarnes-imo", "name": "Districarnes IMO"}
        return None

    def fetchall(self):
        if "FROM tiendas" in self.query:
            return [{"slug": "districarnes-imo", "name": "Districarnes IMO"}]
        if "FROM categorias c" in self.query:
            return [{"id": 1, "name": "Res"}]
        return [
            {
                "id": 1,
                "name": "Punta de Anca",
                "cut": "Filete",
                "category_id": 1,
                "category": "Res",
                "price": 38000,
                "unit": "kg",
                "image_url": None,
            }
        ]

    def close(self):
        pass


class FakeConnection:
    def __init__(self, store_exists=True):
        self.fake_cursor = FakeCursor(store_exists=store_exists)
        self.closed = False

    def cursor(self, dictionary=False):
        return self.fake_cursor

    def close(self):
        self.closed = True


class CatalogRouteTests(unittest.TestCase):
    def test_public_directory_lists_active_stores_from_database(self):
        connection = FakeConnection()
        with patch(
            "app.api.routes.catalog.get_connection",
            return_value=connection,
        ):
            result = list_stores()

        self.assertEqual(
            result,
            [{"slug": "districarnes-imo", "name": "Districarnes IMO"}],
        )
        self.assertIn("estado = 'activa'", connection.fake_cursor.queries[0][0])
        self.assertTrue(connection.closed)

    def test_unknown_store_returns_not_found(self):
        connection = FakeConnection(store_exists=False)
        with patch(
            "app.api.routes.catalog.get_connection",
            return_value=connection,
        ):
            with self.assertRaises(HTTPException) as error:
                read_catalog("not-a-store")

        self.assertEqual(error.exception.status_code, 404)
        self.assertTrue(connection.closed)

    def test_catalog_only_returns_products_for_selected_store(self):
        connection = FakeConnection()
        with patch(
            "app.api.routes.catalog.get_connection",
            return_value=connection,
        ):
            result = read_catalog("districarnes-imo")

        self.assertEqual(result["store"]["slug"], "districarnes-imo")
        self.assertEqual(result["categories"][0]["name"], "Res")
        self.assertEqual(result["products"][0]["name"], "Punta de Anca")
        self.assertIn("p.tienda_id = %s", connection.fake_cursor.queries[2][0])
        self.assertEqual(connection.fake_cursor.queries[2][1], (1,))
        self.assertIn("p.stock > 0", connection.fake_cursor.queries[2][0])
        self.assertTrue(connection.closed)

    def test_database_failure_returns_service_unavailable(self):
        with patch(
            "app.api.routes.catalog.get_connection",
            side_effect=RuntimeError("database unavailable"),
        ):
            with self.assertRaises(HTTPException) as error:
                list_stores()

        self.assertEqual(error.exception.status_code, 503)


if __name__ == "__main__":
    unittest.main()
