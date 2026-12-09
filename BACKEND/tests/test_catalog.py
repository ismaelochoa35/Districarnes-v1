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
            return {
                "id": 1,
                "slug": "districarnes-imo",
                "name": "Districarnes IMO",
                "slogan": "Carnes que se disfrutan",
                "description": "Carnicería local",
                "logo_url": "/media/store-logos/profile.webp",
                "banner_url": "/media/store-banners/banner.webp",
            }
        return None

    def fetchall(self):
        if "FROM tiendas" in self.query:
            return [{
                "slug": "districarnes-imo",
                "name": "Districarnes IMO",
                "slogan": None,
                "description": "Carnicería local",
                "address": "Calle 1",
                "locality": "Usaquén",
                "city": "Bogotá",
                "region": "Cundinamarca",
                "latitude": None,
                "longitude": None,
                "logo_url": None,
                "banner_url": None,
                "hours_are_estimates": 1,
                "created_at": None,
                "categories": "Res|Cerdo",
                "weekday": 1,
                "opens_at": "08:00",
                "closes_at": "18:00",
                "closed": 0,
            }]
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
            result = list_stores(q=None, category=None)

        self.assertEqual(
            result,
            [{
                "slug": "districarnes-imo",
                "name": "Districarnes IMO",
                "slogan": None,
                "description": "Carnicería local",
                "address": "Calle 1",
                "locality": "Usaquén",
                "city": "Bogotá",
                "region": "Cundinamarca",
                "latitude": None,
                "longitude": None,
                "logo_url": None,
                "banner_url": None,
                "hours_are_estimates": True,
                "created_at": None,
                "categories": ["Res", "Cerdo"],
                "hours": [{
                    "weekday": 1,
                    "opens_at": "08:00",
                    "closes_at": "18:00",
                    "closed": False,
                }],
            }],
        )
        query, parameters = connection.fake_cursor.queries[0]
        self.assertIn("t.estado = 'activa'", query)
        self.assertIn("t.localidad", query)
        self.assertIn("t.horarios_aproximados AS hours_are_estimates", query)
        self.assertEqual(parameters, (None, None, None, None, None))
        self.assertTrue(connection.closed)

    def test_public_directory_searches_store_and_product_details_by_category(self):
        connection = FakeConnection()
        with patch(
            "app.api.routes.catalog.get_connection",
            return_value=connection,
        ):
            list_stores(q="  pollo  ", category=" Pollo ")

        self.assertEqual(
            connection.fake_cursor.queries[0][1],
            ("pollo", "%pollo%", "%pollo%", "Pollo", "Pollo"),
        )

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
        self.assertEqual(result["store"]["slogan"], "Carnes que se disfrutan")
        self.assertEqual(result["store"]["description"], "Carnicería local")
        self.assertEqual(result["store"]["logo_url"], "/media/store-logos/profile.webp")
        self.assertEqual(result["store"]["banner_url"], "/media/store-banners/banner.webp")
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
                list_stores(q=None, category=None)

        self.assertEqual(error.exception.status_code, 503)


if __name__ == "__main__":
    unittest.main()
