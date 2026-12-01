from decimal import Decimal

from pydantic import BaseModel


class StoreSummary(BaseModel):
    slug: str
    name: str


class CatalogCategory(BaseModel):
    id: int
    name: str


class CatalogProduct(BaseModel):
    id: int
    name: str
    cut: str | None
    category_id: int
    category: str
    price: Decimal
    unit: str
    image_url: str | None


class StoreCatalog(BaseModel):
    store: StoreSummary
    categories: list[CatalogCategory]
    products: list[CatalogProduct]
