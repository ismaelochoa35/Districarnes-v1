import argparse
import csv
import os
import secrets
import tempfile
from pathlib import Path

from mysql.connector import Error

from app.auth import hash_password
from app.database import get_connection

FIRST_NAMES = (
    "Juan", "María", "Andrés", "Laura", "Carlos", "Sofía", "Jorge", "Valentina",
    "Felipe", "Camila", "David", "Daniela", "Miguel", "Natalia", "José", "Paula",
    "Luis", "Carolina", "Santiago", "Adriana", "Diego", "Isabella",
)
LAST_NAMES = (
    "González", "Rodríguez", "Gómez", "Martínez", "López", "Hernández",
    "García", "Pérez", "Sánchez", "Ramírez", "Torres", "Díaz", "Vargas",
    "Castro",
)
EXPECTED_ACTIVE_STORES = 301


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Crea cuentas demo de propietario con credenciales temporales únicas."
    )
    parser.add_argument(
        "--output",
        required=True,
        type=Path,
        help="Ruta privada fuera del repositorio para el CSV de credenciales.",
    )
    return parser.parse_args()


def write_credentials_temp(output: Path, rows: list[dict[str, str]]) -> Path:
    output.parent.mkdir(parents=True, exist_ok=True)
    if output.exists():
        raise FileExistsError(f"El archivo de destino ya existe: {output}")

    descriptor, temp_name = tempfile.mkstemp(
        prefix=f".{output.name}.",
        suffix=".tmp",
        dir=output.parent,
        text=True,
    )
    temp_path = Path(temp_name)
    try:
        with os.fdopen(descriptor, "w", encoding="utf-8-sig", newline="") as file:
            writer = csv.DictWriter(
                file,
                fieldnames=(
                    "store_name",
                    "store_slug",
                    "administrator_name",
                    "email",
                    "temporary_password",
                ),
            )
            writer.writeheader()
            writer.writerows(rows)
            file.flush()
            os.fsync(file.fileno())
        try:
            os.chmod(temp_path, 0o600)
        except OSError:
            pass
        return temp_path
    except Exception:
        temp_path.unlink(missing_ok=True)
        raise


def main() -> None:
    args = parse_args()
    output = args.output.expanduser().resolve()
    repository_root = Path(__file__).resolve().parents[2]
    if output == repository_root or repository_root in output.parents:
        raise SystemExit("El CSV de credenciales debe guardarse fuera del repositorio.")

    connection = get_connection()
    cursor = None
    temp_path = None
    committed = False
    try:
        connection.start_transaction()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            "SELECT id, slug, nombre FROM tiendas WHERE estado = 'activa' ORDER BY id"
        )
        stores = cursor.fetchall()
        if len(stores) != EXPECTED_ACTIVE_STORES:
            raise RuntimeError(
                f"Se esperaban {EXPECTED_ACTIVE_STORES} tiendas activas; "
                f"se encontraron {len(stores)}."
            )

        rows = []
        issued_passwords = set()
        for index, store in enumerate(stores):
            cursor.execute(
                """
                SELECT id FROM administradores
                WHERE tienda_id = %s AND rol = 'propietario'
                LIMIT 1
                """,
                (store["id"],),
            )
            if cursor.fetchone() is not None:
                continue

            name = (
                f"{FIRST_NAMES[index % len(FIRST_NAMES)]} "
                f"{LAST_NAMES[(index // len(FIRST_NAMES)) % len(LAST_NAMES)]}"
            )
            email = f"propietario+{store['slug']}@demo.districarnes.invalid"
            cursor.execute("SELECT id FROM administradores WHERE email = %s", (email,))
            if cursor.fetchone() is not None:
                raise RuntimeError(f"El correo demo ya está asignado: {email}")

            password = secrets.token_urlsafe(24)
            while password in issued_passwords:
                password = secrets.token_urlsafe(24)
            issued_passwords.add(password)
            cursor.execute(
                """
                INSERT INTO administradores (
                    tienda_id, nombre, email, password_hash, rol, activo,
                    password_change_required
                )
                VALUES (%s, %s, %s, %s, 'propietario', TRUE, TRUE)
                """,
                (store["id"], name, email, hash_password(password)),
            )
            rows.append(
                {
                    "store_name": store["nombre"],
                    "store_slug": store["slug"],
                    "administrator_name": name,
                    "email": email,
                    "temporary_password": password,
                }
            )

        if not rows:
            connection.rollback()
            print("Las 301 tiendas ya tienen propietario; no se modificó la base.")
            return

        temp_path = write_credentials_temp(output, rows)
        connection.commit()
        committed = True
        try:
            os.rename(temp_path, output)
            temp_path = None
        except OSError as error:
            raise RuntimeError(
                "Las cuentas se crearon, pero no se pudo finalizar el CSV. "
                f"Las credenciales temporales siguen en: {temp_path}"
            ) from error
        print(f"Cuentas creadas: {len(rows)} de {len(stores)} tiendas.")
        print(f"Credenciales guardadas fuera del repositorio: {output}")
        print("El archivo contiene contraseñas temporales; no lo compartas públicamente.")
    except Exception:
        if connection is not None:
            connection.rollback()
        if temp_path is not None and not committed:
            temp_path.unlink(missing_ok=True)
        raise
    finally:
        if cursor is not None:
            cursor.close()
        connection.close()


if __name__ == "__main__":
    try:
        main()
    except (Error, RuntimeError, OSError, csv.Error) as error:
        raise SystemExit(str(error)) from error
