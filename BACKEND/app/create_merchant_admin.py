from getpass import getpass

from mysql.connector import Error

from app.auth import hash_password
from app.database import get_connection


def main() -> None:
    name = input("Nombre del propietario: ").strip()
    email = input("Correo de acceso: ").strip().lower()
    password = getpass("Contraseña (mínimo 12 caracteres): ")
    confirmation = getpass("Confirma la contraseña: ")

    if len(name) < 2:
        raise SystemExit("El nombre debe tener al menos 2 caracteres.")
    if "@" not in email:
        raise SystemExit("Ingresa un correo válido.")
    if len(password) < 12:
        raise SystemExit("La contraseña debe tener al menos 12 caracteres.")
    if password != confirmation:
        raise SystemExit("Las contraseñas no coinciden.")

    connection = get_connection()
    cursor = None
    try:
        connection.start_transaction()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            "SELECT id FROM tiendas WHERE slug = %s AND estado = 'activa'",
            ("districarnes-imo",),
        )
        store = cursor.fetchone()
        if store is None:
            raise SystemExit("No se encontró la tienda activa Districarnes IMO.")

        cursor.execute(
            """
            SELECT id FROM administradores
            WHERE tienda_id = %s AND rol = 'propietario'
            LIMIT 1
            """,
            (store["id"],),
        )
        if cursor.fetchone() is not None:
            raise SystemExit(
                "IMO ya tiene un propietario; solicita al propietario actual que "
                "cree o habilite el acceso."
            )

        cursor.execute("SELECT id FROM administradores WHERE email = %s", (email,))
        if cursor.fetchone() is not None:
            raise SystemExit("Ese correo ya tiene una cuenta.")

        cursor.execute(
            """
            INSERT INTO administradores (
                tienda_id, nombre, email, password_hash, rol, activo
            )
            VALUES (%s, %s, %s, %s, 'propietario', TRUE)
            """,
            (store["id"], name, email, hash_password(password)),
        )
        connection.commit()
        print("Cuenta de propietario creada para Districarnes IMO.")
        print("Ingresa en http://localhost:5173/carnicero/ingresar")
    except Error as error:
        connection.rollback()
        raise RuntimeError("No se pudo crear la cuenta de propietario.") from error
    finally:
        if cursor is not None:
            cursor.close()
        connection.close()


if __name__ == "__main__":
    main()
