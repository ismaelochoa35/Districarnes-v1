import logging
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.api.routes.catalog import router as catalog_router
from app.api.routes.customer import router as customer_router
from app.api.routes.merchant import router as merchant_router
from app.api.routes.orders import router as orders_router
from app.database import get_connection
from app.media import MEDIA_DIRECTORY

logger = logging.getLogger(__name__)

# ── Validación de configuración obligatoria al arrancar ───────────────────────
_REQUIRED_ENV = ("DB_HOST", "DB_PORT", "DB_USER", "DB_PASSWORD", "DB_NAME")
_missing = [v for v in _REQUIRED_ENV if not os.getenv(v)]
if _missing:
    raise RuntimeError(
        f"Faltan variables de entorno obligatorias: {', '.join(_missing)}. "
        "Revisa el archivo .env o las variables del entorno de despliegue."
    )

app = FastAPI(title="Districarnes IMO API", version="1.0.0")

origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8080,http://127.0.0.1:8080",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH"],
    allow_headers=["*"],
)

app.include_router(catalog_router)
app.include_router(customer_router)
app.include_router(merchant_router)
app.include_router(orders_router)
app.mount(
    "/media",
    StaticFiles(directory=str(MEDIA_DIRECTORY), check_dir=False),
    name="media",
)


@app.get("/health")
def health_check():
    """
    Verifica que el servidor esté en pie y que la base de datos sea alcanzable.
    Devuelve 200 si todo está bien, 503 si la base no responde.
    """
    db_status = "ok"
    db_error = None
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT 1")
        cursor.fetchone()
        cursor.close()
        conn.close()
    except Exception as exc:
        db_status = "error"
        db_error = str(exc)
        logger.error("Health check — base de datos no disponible: %s", exc)

    overall = "ok" if db_status == "ok" else "degraded"
    payload = {
        "status": overall,
        "version": "1.0.0",
        "dependencies": {
            "database": {"status": db_status},
        },
    }
    if db_error:
        payload["dependencies"]["database"]["error"] = db_error

    status_code = 200 if overall == "ok" else 503
    return JSONResponse(content=payload, status_code=status_code)
