import os
from pathlib import Path

import mysql.connector
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")


def get_connection():
    required_settings = ("DB_HOST", "DB_PORT", "DB_USER", "DB_PASSWORD", "DB_NAME")
    missing_settings = [name for name in required_settings if name not in os.environ]
    if missing_settings:
        raise RuntimeError(
            f"Missing database settings: {', '.join(missing_settings)}"
        )

    try:
        port = int(os.environ["DB_PORT"])
    except ValueError as error:
        raise RuntimeError("DB_PORT must be an integer") from error

    ssl_ca = os.environ.get("DB_SSL_CA")
    ssl_disabled = os.environ.get("DB_SSL_DISABLED", "false").strip().lower() in {
        "1", "true", "yes",
    }

    connect_args = dict(
        host=os.environ["DB_HOST"],
        port=port,
        user=os.environ["DB_USER"],
        password=os.environ["DB_PASSWORD"],
        database=os.environ["DB_NAME"],
    )

    if ssl_disabled:
        connect_args["ssl_disabled"] = True
    elif ssl_ca:
        connect_args["ssl_ca"] = ssl_ca
    else:
        # SSL requerido sin certificado CA personalizado (Aiven, PlanetScale, etc.)
        connect_args["ssl_disabled"] = False

    return mysql.connector.connect(**connect_args)
