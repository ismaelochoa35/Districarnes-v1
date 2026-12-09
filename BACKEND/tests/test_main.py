import importlib
import json
import os
import unittest
from unittest.mock import Mock, patch


DATABASE_SETTINGS = {
    "DB_HOST": "localhost",
    "DB_PORT": "3306",
    "DB_USER": "test",
    "DB_PASSWORD": "test",
    "DB_NAME": "districarnes",
}


class ApplicationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with patch.dict(os.environ, DATABASE_SETTINGS, clear=True):
            cls.main = importlib.import_module("app.main")

    def test_application_registers_health_endpoint_and_feature_routers(self):
        paths = {getattr(route, "path", None) for route in self.main.app.routes}

        self.assertIn("/health", paths)
        self.assertEqual(self.main.app.title, "Districarnes IMO API")

    def test_health_check_reports_database_success(self):
        cursor = Mock()
        connection = Mock()
        connection.cursor.return_value = cursor

        with patch.object(self.main, "get_connection", return_value=connection):
            response = self.main.health_check()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            json.loads(response.body),
            {
                "status": "ok",
                "version": "1.0.0",
                "dependencies": {"database": {"status": "ok"}},
            },
        )
        cursor.execute.assert_called_once_with("SELECT 1")
        cursor.fetchone.assert_called_once_with()
        cursor.close.assert_called_once_with()
        connection.close.assert_called_once_with()

    def test_health_check_reports_database_failure(self):
        with patch.object(
            self.main,
            "get_connection",
            side_effect=RuntimeError("database unavailable"),
        ):
            response = self.main.health_check()

        payload = json.loads(response.body)
        self.assertEqual(response.status_code, 503)
        self.assertEqual(payload["status"], "degraded")
        self.assertEqual(payload["dependencies"]["database"]["status"], "error")
        self.assertEqual(
            payload["dependencies"]["database"]["error"],
            "database unavailable",
        )

    def test_application_rejects_missing_database_settings(self):
        with patch.dict(os.environ, DATABASE_SETTINGS, clear=True):
            os.environ.pop("DB_PASSWORD")
            with self.assertRaisesRegex(RuntimeError, "DB_PASSWORD"):
                importlib.reload(self.main)

        with patch.dict(os.environ, DATABASE_SETTINGS, clear=True):
            importlib.reload(self.main)


if __name__ == "__main__":
    unittest.main()
