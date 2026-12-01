import os
import unittest
from unittest.mock import patch

from app.database import get_connection


class DatabaseConfigurationTests(unittest.TestCase):
    def test_missing_database_settings_are_rejected(self):
        with patch.dict(os.environ, {}, clear=True):
            with self.assertRaisesRegex(RuntimeError, "Missing database settings"):
                get_connection()

    def test_non_numeric_database_port_is_rejected(self):
        settings = {
            "DB_HOST": "localhost",
            "DB_PORT": "invalid",
            "DB_USER": "test",
            "DB_PASSWORD": "",
            "DB_NAME": "districarnes",
        }
        with patch.dict(os.environ, settings, clear=True):
            with self.assertRaisesRegex(RuntimeError, "DB_PORT must be an integer"):
                get_connection()


if __name__ == "__main__":
    unittest.main()
