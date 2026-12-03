from decimal import Decimal

from pydantic import BaseModel, Field, field_validator


class OrderItemCreate(BaseModel):
    product_id: int = Field(gt=0)
    quantity: Decimal = Field(gt=0, max_digits=10, decimal_places=3)


class OrderCreate(BaseModel):
    customer_name: str = Field(min_length=2, max_length=120)
    notes: str | None = Field(default=None, max_length=500)
    items: list[OrderItemCreate] = Field(min_length=1, max_length=50)

    @field_validator("customer_name")
    @classmethod
    def customer_name_must_not_be_blank(cls, value: str):
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Ingresa tu nombre")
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
    turn_number: str
    items: list[OrderReceiptItem]
    estimated_total: Decimal
    status: str
    payment_status: str
