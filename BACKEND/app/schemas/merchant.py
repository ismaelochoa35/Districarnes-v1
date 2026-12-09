from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator


class MerchantLogin(BaseModel):
    email: str = Field(min_length=3, max_length=100)
    password: str = Field(min_length=1, max_length=1024)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str):
        value = value.strip().lower()
        if (
            "@" not in value
            or value.startswith("@")
            or value.endswith("@")
            or "." not in value.rsplit("@", 1)[-1]
            or any(character.isspace() for character in value)
        ):
            raise ValueError("Ingresa un correo válido")
        return value


class MerchantRegistration(BaseModel):
    store_name: str = Field(min_length=2, max_length=120)
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=3, max_length=100)
    password: str = Field(min_length=12, max_length=1024)
    address: str = Field(min_length=3, max_length=200)
    locality: str = Field(min_length=2, max_length=100)
    city: str = Field(default="Bogotá", min_length=2, max_length=100)
    department: str = Field(default="Bogotá D.C.", min_length=2, max_length=100)
    latitude: Decimal = Field(ge=-90, le=90, max_digits=9, decimal_places=6)
    longitude: Decimal = Field(ge=-180, le=180, max_digits=9, decimal_places=6)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str):
        return MerchantLogin.normalize_email(value)

    @field_validator("store_name", "name", "address", "locality", "city", "department")
    @classmethod
    def trim_required_text(cls, value: str):
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Completa este campo")
        return value

class MerchantStoreLocationUpdate(BaseModel):
    latitude: Decimal = Field(ge=-90, le=90, max_digits=9, decimal_places=6)
    longitude: Decimal = Field(ge=-180, le=180, max_digits=9, decimal_places=6)


class MerchantStoreProfileUpdate(BaseModel):
    store_name: str = Field(min_length=2, max_length=120)
    slogan: str | None = Field(default=None, max_length=160)
    description: str | None = Field(default=None, max_length=500)
    address: str = Field(min_length=3, max_length=200)
    locality: str = Field(min_length=2, max_length=100)
    city: str = Field(min_length=2, max_length=100)
    department: str = Field(min_length=2, max_length=100)

    @field_validator("store_name", "address", "locality", "city", "department")
    @classmethod
    def trim_required_profile_text(cls, value: str):
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Completa este campo")
        return value

    @field_validator("slogan", "description")
    @classmethod
    def trim_optional_profile_text(cls, value: str | None):
        if value is None:
            return None
        return value.strip() or None


class MerchantStoreProfile(MerchantStoreProfileUpdate):
    latitude: Decimal | None = None
    longitude: Decimal | None = None
    hours_are_estimates: bool = False
    logo_url: str | None
    banner_url: str | None


class MerchantStoreHour(BaseModel):
    weekday: int = Field(ge=0, le=6)
    opens_at: str | None = Field(
        default=None,
        pattern=r"^(?:[01]\d|2[0-3]):[0-5]\d$",
    )
    closes_at: str | None = Field(
        default=None,
        pattern=r"^(?:[01]\d|2[0-3]):[0-5]\d$",
    )
    closed: bool = False

    @model_validator(mode="after")
    def validate_opening_hours(self):
        if self.closed:
            if self.opens_at is not None or self.closes_at is not None:
                raise ValueError("Un día cerrado no puede tener horario")
        elif (
            self.opens_at is None
            or self.closes_at is None
            or self.opens_at == self.closes_at
        ):
            raise ValueError("Indica una hora de apertura y otra de cierre")
        return self


class MerchantStoreHoursUpdate(BaseModel):
    hours: list[MerchantStoreHour] = Field(min_length=7, max_length=7)

    @field_validator("hours")
    @classmethod
    def require_all_weekdays(cls, hours: list[MerchantStoreHour]):
        if {hour.weekday for hour in hours} != set(range(7)):
            raise ValueError("Incluye un horario para cada día de la semana")
        return hours


class MerchantStoreLogo(BaseModel):
    logo_url: str


class MerchantStoreBanner(BaseModel):
    banner_url: str


class MerchantVerificationCode(BaseModel):
    email: str = Field(min_length=3, max_length=100)
    code: str = Field(pattern=r"^\d{6}$")

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str):
        return MerchantLogin.normalize_email(value)


class MerchantPasswordResetRequest(BaseModel):
    email: str = Field(min_length=3, max_length=100)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str):
        return MerchantLogin.normalize_email(value)


class MerchantPasswordReset(BaseModel):
    email: str = Field(min_length=3, max_length=100)
    code: str = Field(pattern=r"^\d{6}$")
    new_password: str = Field(min_length=12, max_length=1024)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str):
        return MerchantLogin.normalize_email(value)


class MerchantResendCode(BaseModel):
    email: str = Field(min_length=3, max_length=100)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str):
        return MerchantLogin.normalize_email(value)


class MerchantIdentity(BaseModel):
    id: int
    name: str
    email: str
    role: str
    store_slug: str
    store_name: str
    must_change_password: bool


class MerchantPasswordChange(BaseModel):
    current_password: str = Field(min_length=1, max_length=1024)
    new_password: str = Field(min_length=12, max_length=1024)

    @model_validator(mode="after")
    def require_new_password(self):
        if self.current_password == self.new_password:
            raise ValueError("La nueva contraseña debe ser diferente")
        return self


class MerchantCategory(BaseModel):
    id: int
    name: str


class MerchantProductInput(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    cut: str | None = Field(default=None, max_length=100)
    category_id: int = Field(gt=0)
    unit: Literal["kg", "lb", "unidad"]
    price: Decimal = Field(ge=0, max_digits=10, decimal_places=2)
    stock: Decimal = Field(ge=0, max_digits=10, decimal_places=3)
    image_url: str | None = Field(default=None, max_length=255)
    active: bool = True

    @field_validator("name", "cut", "image_url")
    @classmethod
    def trim_optional_text(cls, value: str | None):
        if value is None:
            return None
        value = value.strip()
        return value or None

    @field_validator("name")
    @classmethod
    def product_name_must_not_be_blank(cls, value: str | None):
        if value is None:
            raise ValueError("Ingresa el nombre del producto")
        return value


class MerchantOrderItem(BaseModel):
    name: str
    cut: str | None
    category: str
    quantity: Decimal
    unit: str
    unit_price: Decimal
    subtotal: Decimal


class MerchantOrder(BaseModel):
    id: int
    turn_number: str | None
    turn_date: date | None
    customer_name: str
    notes: str | None
    cancellation_reason: str | None = None
    status: str
    payment_status: str
    payment_method: str | None
    estimated_total: Decimal
    created_at: datetime
    payment_proof_url: str | None = None
    items: list[MerchantOrderItem] = Field(default_factory=list)


class MerchantOrderUpdate(BaseModel):
    status: Literal[
        "recibido", "confirmado", "preparando", "entregado", "cancelado"
    ] | None = None
    mark_paid: bool = False
    payment_method: Literal["efectivo", "tarjeta", "transferencia"] | None = None

    @model_validator(mode="after")
    def require_an_update(self):
        if self.status is None and not self.mark_paid:
            raise ValueError("Indica el cambio que deseas realizar")
        if self.mark_paid and self.payment_method is None:
            raise ValueError("Selecciona cómo pagó el cliente")
        if not self.mark_paid and self.payment_method is not None:
            raise ValueError("El método de pago solo se envía al registrar un pago")
        return self


class MerchantOrderSummary(BaseModel):
    date: date
    total: int
    pending: int
    in_progress: int
