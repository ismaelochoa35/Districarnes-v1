import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from app.migrations import run_migrations


class FakeCursor:
    def __init__(self, connection):
        self.connection = connection
        self.result = None
        self.with_rows = False

    def execute(self, statement, parameters=None):
        normalized = statement.strip().upper()
        if normalized.startswith("SELECT VERSION FROM SCHEMA_MIGRATIONS"):
            version = parameters[0]
            self.result = (version,) if version in self.connection.applied else None
        elif normalized.startswith("INSERT INTO SCHEMA_MIGRATIONS"):
            self.connection.applied.add(parameters[0])
        elif statement.startswith("SELECT "):
            self.connection.migration_statements.append(statement)

    def fetchone(self):
        result = self.result
        self.result = None
        return result

    def fetchall(self):
        return []

    def close(self):
        pass


class FakeConnection:
    def __init__(self):
        self.applied = set()
        self.migration_statements = []
        self.commits = 0
        self.closed = False

    def cursor(self):
        return FakeCursor(self)

    def commit(self):
        self.commits += 1

    def close(self):
        self.closed = True


class MigrationRunnerTests(unittest.TestCase):
    def test_migrations_run_in_order_and_are_skipped_after_first_application(self):
        connection = FakeConnection()
        with tempfile.TemporaryDirectory() as directory:
            migrations_dir = Path(directory)
            (migrations_dir / "002_second.sql").write_text(
                "SELECT second;",
                encoding="utf-8",
            )
            (migrations_dir / "001_first.sql").write_text(
                "SELECT first;",
                encoding="utf-8",
            )

            with patch("app.migrations.get_connection", return_value=connection):
                run_migrations(migrations_dir)
                connection.closed = False
                run_migrations(migrations_dir)

        self.assertEqual(
            connection.migration_statements,
            ["SELECT first", "SELECT second"],
        )
        self.assertEqual(
            connection.applied,
            {"001_first.sql", "002_second.sql"},
        )
        self.assertEqual(connection.commits, 2)
        self.assertTrue(connection.closed)


if __name__ == "__main__":
    unittest.main()
