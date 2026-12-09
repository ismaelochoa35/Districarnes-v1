from decimal import Decimal

from pydantic import BaseModel, Field


class StoreHours(BaseModel):
    weekday: int
    opens_at: str | None
    closes_at: str | None
    closed: bool


class StoreSummary(BaseModel):
    slug: str
    name: str
    slogan: str | None = None
    description: str | None = None
    address: str | None = None
    locality: str | None = None
    city: str | None = None
    region: str | None = None
    latitude: Decimal | None = None
    longitude: Decimal | None = None
    logo_url: str | None = None
    banner_url: str | None = None
    hours_are_estimates: bool = False
    created_at: str | None = None
    categories: list[str] = Field(default_factory=list)
    hours: list[StoreHours] = Field(default_factory=list)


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
