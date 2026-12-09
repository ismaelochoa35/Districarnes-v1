from datetime import date
from decimal import Decimal
import re
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


class OrderItemCreate(BaseModel):
    product_id: int = Field(gt=0)
    quantity: Decimal = Field(gt=0, max_digits=10, decimal_places=3)


class OrderCreate(BaseModel):
    customer_name: str = Field(min_length=2, max_length=120)
    customer_email: str = Field(min_length=3, max_length=254)
    notes: str | None = Field(default=None, max_length=500)
    items: list[OrderItemCreate] = Field(min_length=1, max_length=50)

    @field_validator("customer_name")
    @classmethod
    def customer_name_must_not_be_blank(cls, value: str):
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Ingresa tu nombre")
        return value

    @field_validator("customer_email")
    @classmethod
    def customer_email_must_be_valid(cls, value: str):
        value = value.strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", value):
            raise ValueError("Ingresa un correo válido")
        return value

    @field_validator("items")
    @classmethod
    def product_ids_must_be_unique(cls, items: list[OrderItemCreate]):
        product_ids = [item.product_id for item in items]
        if len(product_ids) != len(set(product_ids)):
            raise ValueError("No se puede incluir el mismo producto más de una vez")
        return items


class OrderReceiptItem(BaseModel):
    name: str
    quantity: Decimal
    unit: str
    subtotal: Decimal


class OrderReceipt(BaseModel):
    tracking_code: str
    turn_number: str | None = None
    turn_date: date | None = None
    items: list[OrderReceiptItem]
    estimated_total: Decimal
    status: str
    payment_status: str
    payment_method: str | None = None
    cancellation_reason: str | None = None
    payment_proof_url: str | None = None
    notification_warnings: list[str] = Field(default_factory=list)


class CustomerOrderCancellation(BaseModel):
    reason: str = Field(min_length=5, max_length=300)

    @field_validator("reason")
    @classmethod
    def reason_must_not_be_blank(cls, value: str):
        value = value.strip()
        if len(value) < 5:
            raise ValueError("Explica el motivo de cancelación")
        return value


class CustomerOrderAccessRequest(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    tracking_codes: list[UUID] = Field(default_factory=list, max_length=50)

    @field_validator("email")
    @classmethod
    def email_must_be_valid(cls, value: str):
        value = value.strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", value):
            raise ValueError("Ingresa un correo válido")
        return value

    @field_validator("tracking_codes")
    @classmethod
    def tracking_codes_must_be_unique(cls, value: list[UUID]):
        if len(value) != len(set(value)):
            raise ValueError("Hay códigos de seguimiento duplicados")
        return value


class CustomerOrderAccessVerify(CustomerOrderAccessRequest):
    code: str = Field(pattern=r"^\d{6}$")


class CustomerOrderHistory(OrderReceipt):
    store_slug: str
    store_name: str
