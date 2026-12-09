import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.routes.catalog import router as catalog_router
from app.api.routes.customer import router as customer_router
from app.api.routes.merchant import router as merchant_router
from app.api.routes.orders import router as orders_router
from app.media import MEDIA_DIRECTORY

app = FastAPI(title="Districarnes IMO API", version="0.1.0")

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
    return {"status": "ok"}
