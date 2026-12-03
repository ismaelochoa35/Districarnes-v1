import os
from pathlib import Path

from app.database import get_connection


def split_sql_statements(script: str) -> list[str]:
    uncommented = "\n".join(
        line for line in script.splitlines() if not line.lstrip().startswith("--")
    )
    return [statement.strip() for statement in uncommented.split(";") if statement.strip()]


def run_migrations(migrations_dir: Path | None = None) -> None:
    if migrations_dir is None:
        configured_dir = os.getenv("MIGRATIONS_DIR")
        migrations_dir = (
            Path(configured_dir)
            if configured_dir
            else Path(__file__).resolve().parents[2] / "database" / "migrations"
        )

    if not migrations_dir.is_dir():
        raise RuntimeError(f"Migration directory not found: {migrations_dir}")

    migrations = sorted(migrations_dir.glob("*.sql"))
    if not migrations:
        raise RuntimeError(f"No SQL migrations found in {migrations_dir}")

    connection = get_connection()
    cursor = None
    try:
        cursor = connection.cursor()
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS schema_migrations (
                version varchar(255) NOT NULL PRIMARY KEY,
                applied_at timestamp NOT NULL DEFAULT current_timestamp()
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
            """
        )

        for migration in migrations:
            cursor.execute(
                "SELECT version FROM schema_migrations WHERE version = %s",
                (migration.name,),
            )
            if cursor.fetchone() is not None:
                continue

            statements = split_sql_statements(migration.read_text(encoding="utf-8"))
            if not statements:
                raise RuntimeError(f"Migration is empty: {migration.name}")

            for statement in statements:
                cursor.execute(statement)
                if cursor.with_rows:
                    cursor.fetchall()

            cursor.execute(
                "INSERT INTO schema_migrations (version) VALUES (%s)",
                (migration.name,),
            )
            connection.commit()
            print(f"Applied migration: {migration.name}")
    finally:
        if cursor is not None:
            cursor.close()
        connection.close()


if __name__ == "__main__":
    run_migrations()
