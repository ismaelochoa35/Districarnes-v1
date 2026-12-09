import logging
import os
import re
import secrets
import smtplib
import unicodedata
from datetime import date, datetime, timedelta, timezone
from io import BytesIO
from pathlib import Path
from typing import Literal
from uuid import uuid4

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    Request,
    Response,
    UploadFile,
)
from mysql.connector import Error
from PIL import Image, ImageOps, UnidentifiedImageError

from app.auth import (
    SESSION_COOKIE,
    SESSION_MAX_AGE,
    cookie_is_secure,
    hash_password,
    session_token_hash,
    verify_password,
)
from app.database import get_connection
from app.email_sender import send_password_reset_code, send_verification_code
from app.order_inventory import release_order_inventory
from app.media import MEDIA_DIRECTORY, PAYMENT_PROOF_DIRECTORY
from app.order_notifications import notify_customer_order_update
from app.schemas.merchant import (
    MerchantCategory,
    MerchantIdentity,
    MerchantLogin,
    MerchantOrder,
    MerchantOrderItem,
    MerchantOrderSummary,
    MerchantOrderUpdate,
    MerchantPasswordChange,
    MerchantPasswordReset,
    MerchantPasswordResetRequest,
    MerchantProductInput,
    MerchantRegistration,
    MerchantResendCode,
    MerchantStoreHour,
    MerchantStoreHoursUpdate,
    MerchantStoreLocationUpdate,
    MerchantStoreBanner,
    MerchantStoreLogo,
    MerchantStoreProfile,
    MerchantStoreProfileUpdate,
    MerchantVerificationCode,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/merchant", tags=["merchant"])
BOGOTA_TIMEZONE = timezone(timedelta(hours=-5))
STATUS_TRANSITIONS = {
    "recibido": {"confirmado", "cancelado"},
    "confirmado": {"preparando", "cancelado"},
    "preparando": {"entregado", "cancelado"},
    "entregado": set(),
    "cancelado": set(),
}
STATUS_TIMESTAMPS = {
    "confirmado": "aceptado_en",
    "entregado": "entregado_en",
    "cancelado": "cancelado_en",
}
VERIFICATION_CODE_TTL = timedelta(minutes=10)
VERIFICATION_RESEND_DELAY = timedelta(seconds=60)
VERIFICATION_MAX_ATTEMPTS = 5
PASSWORD_RESET_CODE_TTL = timedelta(minutes=10)
PASSWORD_RESET_RESEND_DELAY = timedelta(seconds=60)
PASSWORD_RESET_MAX_ATTEMPTS = 5
PASSWORD_RESET_GENERIC_MESSAGE = (
    "Si el correo está asociado a una cuenta, recibirás un código para restablecer la contraseña."
)
MAX_STORE_LOGO_SIZE = 5 * 1024 * 1024
MAX_STORE_LOGO_PIXELS = 20_000_000
STORE_LOGO_DIRECTORY = MEDIA_DIRECTORY / "store-logos"
MAX_STORE_BANNER_SIZE = 5 * 1024 * 1024
MAX_STORE_BANNER_PIXELS = 20_000_000
STORE_BANNER_DIRECTORY = MEDIA_DIRECTORY / "store-banners"
MAX_PAYMENT_PROOF_SIZE = 5 * 1024 * 1024
MAX_PAYMENT_PROOF_PIXELS = 20_000_000


def normalize_store_logo(image_content: bytes) -> bytes:
    try:
        with Image.open(BytesIO(image_content)) as source:
            if source.format not in {"JPEG", "PNG", "WEBP"}:
                raise HTTPException(
                    status_code=400,
                    detail="La imagen debe ser JPG, PNG o WebP",
                )
            if source.width * source.height > MAX_STORE_LOGO_PIXELS:
                raise HTTPException(
                    status_code=413,
                    detail="La imagen supera la resolución permitida",
                )

            image = ImageOps.exif_transpose(source)
            image.thumbnail((1200, 1200))
            if image.mode not in {"RGB", "RGBA"}:
                image = image.convert("RGBA" if "A" in image.getbands() else "RGB")

            output = BytesIO()
            image.save(output, format="WEBP", quality=88, method=6)
            return output.getvalue()
    except HTTPException:
        raise
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, ValueError) as error:
        raise HTTPException(
            status_code=400,
            detail="El archivo seleccionado no es una imagen válida",
        ) from error


def normalize_store_banner(image_content: bytes) -> bytes:
    try:
        with Image.open(BytesIO(image_content)) as source:
            if source.format not in {"JPEG", "PNG", "WEBP"}:
                raise HTTPException(
                    status_code=400,
                    detail="El banner debe ser JPG, PNG o WebP",
                )
            if source.width * source.height > MAX_STORE_BANNER_PIXELS:
                raise HTTPException(
                    status_code=413,
                    detail="La imagen supera la resolución permitida",
                )

            image = ImageOps.exif_transpose(source)
            image.thumbnail((2200, 1000))
            if image.mode not in {"RGB", "RGBA"}:
                image = image.convert("RGBA" if "A" in image.getbands() else "RGB")

            output = BytesIO()
            image.save(output, format="WEBP", quality=88, method=6)
            return output.getvalue()
    except HTTPException:
        raise
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, ValueError) as error:
        raise HTTPException(
            status_code=400,
            detail="El archivo seleccionado no es una imagen válida",
        ) from error


def normalize_payment_proof(image_content: bytes) -> bytes:
    try:
        with Image.open(BytesIO(image_content)) as source:
            if source.format not in {"JPEG", "PNG", "WEBP"}:
                raise HTTPException(
                    status_code=400,
                    detail="El soporte debe ser una imagen JPG, PNG o WebP",
                )
            if source.width * source.height > MAX_PAYMENT_PROOF_PIXELS:
                raise HTTPException(
                    status_code=413,
                    detail="La imagen supera la resolución permitida",
                )

            image = ImageOps.exif_transpose(source)
            image.thumbnail((2000, 2000))
            if image.mode not in {"RGB", "RGBA"}:
                image = image.convert("RGBA" if "A" in image.getbands() else "RGB")

            output = BytesIO()
            image.save(output, format="WEBP", quality=88, method=6)
            return output.getvalue()
    except HTTPException:
        raise
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, ValueError) as error:
        raise HTTPException(
            status_code=400,
            detail="El archivo seleccionado no es una imagen válida",
        ) from error


async def read_payment_proof_upload(image: UploadFile) -> bytes:
    try:
        image_content = await image.read(MAX_PAYMENT_PROOF_SIZE + 1)
    finally:
        await image.close()
    if len(image_content) > MAX_PAYMENT_PROOF_SIZE:
        raise HTTPException(
            status_code=413,
            detail="El soporte no puede superar 5 MB",
        )
    return normalize_payment_proof(image_content)


def store_payment_proof(image_content: bytes) -> tuple[str, Path]:
    filename = f"{uuid4().hex}.webp"
    PAYMENT_PROOF_DIRECTORY.mkdir(parents=True, exist_ok=True)
    proof_path = PAYMENT_PROOF_DIRECTORY / filename
    proof_path.write_bytes(image_content)
    return filename, proof_path


def remove_store_logo_file(path: Path | None) -> None:
    if path is None:
        return
    try:
        path.unlink(missing_ok=True)
    except OSError:
        logger.exception("Could not remove merchant store logo %s", path)


def remove_store_banner_file(path: Path | None) -> None:
    if path is None:
        return
    try:
        path.unlink(missing_ok=True)
    except OSError:
        logger.exception("Could not remove merchant store banner %s", path)


def remove_payment_proof_file(path: Path | None) -> None:
    if path is None:
        return
    try:
        path.unlink(missing_ok=True)
    except OSError:
        logger.exception("Could not remove merchant order payment proof %s", path)


def stored_store_logo_path(logo_url: str | None) -> Path | None:
    if not logo_url or not logo_url.startswith("/media/store-logos/"):
        return None
    filename = Path(logo_url).name
    if not re.fullmatch(r"[a-f0-9]{32}\.webp", filename):
        return None
    return STORE_LOGO_DIRECTORY / filename


def stored_store_banner_path(banner_url: str | None) -> Path | None:
    if not banner_url or not banner_url.startswith("/media/store-banners/"):
        return None
    filename = Path(banner_url).name
    if not re.fullmatch(r"[a-f0-9]{32}\.webp", filename):
        return None
    return STORE_BANNER_DIRECTORY / filename


def send_registration_code(email: str, code: str, pending_id: int) -> None:
    try:
        send_verification_code(email, code)
    except (OSError, RuntimeError, smtplib.SMTPException) as error:
        connection = None
        cursor = None
        try:
            connection = get_connection()
            cursor = connection.cursor()
            cursor.execute(
                "DELETE FROM registros_propietario_pendientes WHERE id = %s",
                (pending_id,),
            )
            connection.commit()
        except Error:
            if connection is not None:
                connection.rollback()
            logger.exception("Could not clean up an unsent merchant registration")
        finally:
            if cursor is not None:
                cursor.close()
            if connection is not None:
                connection.close()

        logger.exception("Could not send merchant verification code")
        raise HTTPException(
            status_code=503,
            detail="No se pudo enviar el código. Intenta de nuevo más tarde.",
        ) from error


def create_store_slug(name: str) -> str:
    normalized = unicodedata.normalize("NFKD", name)
    ascii_name = normalized.encode("ascii", "ignore").decode("ascii").lower()
    base = re.sub(r"[^a-z0-9]+", "-", ascii_name).strip("-") or "carniceria"
    return f"{base[:130].rstrip('-')}-{secrets.token_hex(4)}"


def get_current_merchant(request: Request) -> dict:
    token = request.cookies.get(SESSION_COOKIE)
    if not token:
        raise HTTPException(status_code=401, detail="Inicia sesión para continuar")

    connection = None
    cursor = None
    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT a.id, a.nombre AS name, a.email, a.rol AS role,
                   a.password_change_required AS must_change_password,
                   a.tienda_id AS store_id, t.slug AS store_slug,
                   t.nombre AS store_name
            FROM sesiones_administrador s
            INNER JOIN administradores a ON a.id = s.administrador_id
            INNER JOIN tiendas t ON t.id = a.tienda_id
            WHERE s.token_hash = %s
              AND s.expira_en > UTC_TIMESTAMP()
              AND a.activo = TRUE
              AND a.rol = 'propietario'
              AND t.estado = 'activa'
            """,
            (session_token_hash(token),),
        )
        merchant = cursor.fetchone()
        if merchant is None:
            raise HTTPException(
                status_code=401,
                detail="La sesión venció. Inicia sesión de nuevo.",
            )
        return merchant
    except HTTPException:
        raise
    except (Error, RuntimeError) as error:
        logger.exception("Could not validate merchant session")
        raise HTTPException(
            status_code=503,
            detail="No se pudo validar la sesión en este momento",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


def require_catalog_editor(merchant: dict) -> None:
    require_completed_password_change(merchant)
    if merchant["role"] not in {"propietario", "administrador"}:
        raise HTTPException(
            status_code=403,
            detail="No tienes permiso para modificar el catálogo",
        )


def require_completed_password_change(merchant: dict) -> None:
    if merchant.get("must_change_password"):
        raise HTTPException(
            status_code=403,
            detail="Cambia la contraseña temporal antes de administrar la tienda",
        )


def clean_optional(value: str | None) -> str | None:
    return value.strip() if value and value.strip() else None


def reserve_order_inventory(
    cursor,
    order_id: int,
    store_id: int,
    administrator_id: int,
) -> None:
    cursor.execute(
        """
        SELECT producto_id AS product_id,
               nombre_producto AS product_name,
               cantidad_solicitada AS quantity
        FROM detalle_pedido
        WHERE pedido_id = %s
        ORDER BY producto_id
        FOR UPDATE
        """,
        (order_id,),
    )
    items = cursor.fetchall()
    if not items:
        raise HTTPException(
            status_code=409,
            detail="No se pudo reservar inventario para este pedido",
        )

    product_ids = sorted({
        item["product_id"] for item in items if item["product_id"] is not None
    })
    if len(product_ids) != len({item["product_id"] for item in items}):
        raise HTTPException(
            status_code=409,
            detail="Uno o más productos del pedido ya no están disponibles",
        )

    placeholders = ", ".join(["%s"] * len(product_ids))
    cursor.execute(
        f"""
        SELECT id, stock
        FROM productos
        WHERE tienda_id = %s AND id IN ({placeholders})
        ORDER BY id
        FOR UPDATE
        """,
        (store_id, *product_ids),
    )
    products = {product["id"]: product for product in cursor.fetchall()}
    if len(products) != len(product_ids):
        raise HTTPException(
            status_code=409,
            detail="Uno o más productos del pedido ya no están disponibles",
        )

    for item in items:
        product = products[item["product_id"]]
        stock_before = product["stock"]
        quantity = item["quantity"]
        if stock_before < quantity:
            raise HTTPException(
                status_code=409,
                detail=f"No hay suficiente inventario de {item['product_name']} para confirmar el pedido",
            )

        stock_after = stock_before - quantity
        cursor.execute(
            """
            UPDATE productos
            SET stock = %s
            WHERE id = %s AND tienda_id = %s AND stock = %s
            """,
            (stock_after, item["product_id"], store_id, stock_before),
        )
        if cursor.rowcount != 1:
            raise HTTPException(
                status_code=409,
                detail=f"No se pudo reservar inventario de {item['product_name']}",
            )
        cursor.execute(
            """
            INSERT INTO movimientos_inventario (
                tienda_id, producto_id, pedido_id, administrador_id,
                tipo, cantidad, stock_anterior, stock_nuevo, nota
            )
            VALUES (%s, %s, %s, %s, 'reserva', %s, %s, %s, %s)
            """,
            (
                store_id,
                item["product_id"],
                order_id,
                administrator_id,
                quantity,
                stock_before,
                stock_after,
                "Reserva por confirmación del pedido",
            ),
        )
        product["stock"] = stock_after


@router.post("/auth/login", response_model=MerchantIdentity)
def login(credentials: MerchantLogin, response: Response):
    connection = None
    cursor = None
    try:
        connection = get_connection()
        connection.start_transaction()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT a.id, a.nombre AS name, a.email, a.password_hash,
                   a.rol AS role,
                   a.password_change_required AS must_change_password,
                   a.tienda_id AS store_id,
                   t.slug AS store_slug, t.nombre AS store_name
            FROM administradores a
            INNER JOIN tiendas t ON t.id = a.tienda_id
            WHERE LOWER(a.email) = %s
              AND a.activo = TRUE
              AND a.rol = 'propietario'
              AND t.estado = 'activa'
            """,
            (credentials.email,),
        )
        merchant = cursor.fetchone()
        if merchant is None or not verify_password(
            credentials.password, merchant["password_hash"]
        ):
            connection.rollback()
            raise HTTPException(
                status_code=401,
                detail="Correo o contraseña incorrectos",
            )

        if len(merchant["password_hash"]) == 64:
            cursor.execute(
                "UPDATE administradores SET password_hash = %s WHERE id = %s",
                (hash_password(credentials.password), merchant["id"]),
            )

        token = secrets.token_urlsafe(32)
        expires_at = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(
            seconds=SESSION_MAX_AGE
        )
        cursor.execute(
            """
            DELETE FROM sesiones_administrador
            WHERE administrador_id = %s AND expira_en <= UTC_TIMESTAMP()
            """,
            (merchant["id"],),
        )
        cursor.execute(
            """
            INSERT INTO sesiones_administrador (
                administrador_id, token_hash, expira_en
            )
            VALUES (%s, %s, %s)
            """,
            (merchant["id"], session_token_hash(token), expires_at),
        )
        connection.commit()
        response.set_cookie(
            key=SESSION_COOKIE,
            value=token,
            max_age=SESSION_MAX_AGE,
            httponly=True,
            secure=cookie_is_secure(),
            samesite="lax",
            path="/api/v1/merchant",
        )
        return {
            key: merchant[key]
            for key in (
                "id",
                "name",
                "email",
                "role",
                "store_slug",
                "store_name",
                "must_change_password",
            )
        }
    except HTTPException:
        if connection is not None:
            connection.rollback()
        raise
    except (Error, RuntimeError) as error:
        if connection is not None:
            connection.rollback()
        logger.exception("Could not sign in merchant")
        raise HTTPException(
            status_code=503,
            detail="No se pudo iniciar sesión en este momento",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


@router.post("/auth/forgot-password", status_code=202)
def request_password_reset(request: MerchantPasswordResetRequest):
    connection = None
    cursor = None
    try:
        connection = get_connection()
        connection.start_transaction()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT a.id
            FROM administradores a
            INNER JOIN tiendas t ON t.id = a.tienda_id
            WHERE LOWER(a.email) = %s
              AND a.activo = TRUE
              AND a.rol = 'propietario'
              AND t.estado = 'activa'
            LIMIT 1
            """,
            (request.email,),
        )
        administrator = cursor.fetchone()
        if administrator is None:
            connection.commit()
            return {"message": PASSWORD_RESET_GENERIC_MESSAGE}

        cursor.execute(
            """
            SELECT id FROM tokens_recuperacion
            WHERE administrador_id = %s
              AND fecha_creacion > UTC_TIMESTAMP() - INTERVAL %s SECOND
            LIMIT 1
            """,
            (
                administrator["id"],
                int(PASSWORD_RESET_RESEND_DELAY.total_seconds()),
            ),
        )
        if cursor.fetchone() is not None:
            connection.commit()
            return {"message": PASSWORD_RESET_GENERIC_MESSAGE}

        cursor.execute(
            """
            UPDATE tokens_recuperacion
            SET usado_en = UTC_TIMESTAMP()
            WHERE administrador_id = %s AND usado_en IS NULL
            """,
            (administrator["id"],),
        )
        code = f"{secrets.randbelow(1_000_000):06d}"
        expires_at = datetime.now(timezone.utc).replace(tzinfo=None) + PASSWORD_RESET_CODE_TTL
        cursor.execute(
            """
            INSERT INTO tokens_recuperacion (
                administrador_id, token_hash, expira_en, intentos_fallidos
            )
            VALUES (%s, %s, %s, 0)
            """,
            (administrator["id"], hash_password(code), expires_at),
        )
        token_id = cursor.lastrowid
        connection.commit()

        try:
            send_password_reset_code(request.email, code)
        except (OSError, RuntimeError, smtplib.SMTPException) as error:
            cursor.execute(
                "UPDATE tokens_recuperacion SET usado_en = UTC_TIMESTAMP() WHERE id = %s",
                (token_id,),
            )
            connection.commit()
            logger.exception("Could not send merchant password recovery code")
            raise HTTPException(
                status_code=503,
                detail="No se pudo enviar el código. Intenta de nuevo más tarde.",
            ) from error
        return {"message": PASSWORD_RESET_GENERIC_MESSAGE}
    except HTTPException:
        if connection is not None:
            connection.rollback()
        raise
    except (Error, RuntimeError) as error:
        if connection is not None:
            connection.rollback()
        logger.exception("Could not create merchant password recovery request")
        raise HTTPException(
            status_code=503,
            detail="No se pudo procesar la solicitud en este momento.",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


@router.post("/auth/reset-password")
def reset_merchant_password(reset: MerchantPasswordReset):
    connection = None
    cursor = None
    try:
        connection = get_connection()
        connection.start_transaction()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT tr.id, tr.token_hash, tr.intentos_fallidos,
                   a.id AS administrador_id, a.password_hash
            FROM tokens_recuperacion tr
            INNER JOIN administradores a ON a.id = tr.administrador_id
            INNER JOIN tiendas t ON t.id = a.tienda_id
            WHERE LOWER(a.email) = %s
              AND a.activo = TRUE
              AND a.rol = 'propietario'
              AND t.estado = 'activa'
              AND tr.usado_en IS NULL
              AND tr.expira_en > UTC_TIMESTAMP()
            ORDER BY tr.fecha_creacion DESC
            LIMIT 1
            FOR UPDATE
            """,
            (reset.email,),
        )
        recovery = cursor.fetchone()
        if recovery is None:
            raise HTTPException(
                status_code=400,
                detail="El código no es válido o venció. Solicita uno nuevo.",
            )
        if recovery["intentos_fallidos"] >= PASSWORD_RESET_MAX_ATTEMPTS:
            raise HTTPException(
                status_code=429,
                detail="Superaste los intentos. Solicita un nuevo código.",
            )
        if not verify_password(reset.code, recovery["token_hash"]):
            attempts = recovery["intentos_fallidos"] + 1
            cursor.execute(
                """
                UPDATE tokens_recuperacion
                SET intentos_fallidos = %s,
                    usado_en = CASE
                        WHEN %s >= %s THEN UTC_TIMESTAMP()
                        ELSE usado_en
                    END
                WHERE id = %s
                """,
                (
                    attempts,
                    attempts,
                    PASSWORD_RESET_MAX_ATTEMPTS,
                    recovery["id"],
                ),
            )
            connection.commit()
            if attempts >= PASSWORD_RESET_MAX_ATTEMPTS:
                raise HTTPException(
                    status_code=429,
                    detail="Superaste los intentos. Solicita un nuevo código.",
                )
            raise HTTPException(
                status_code=400,
                detail="El código no coincide.",
            )
        if verify_password(reset.new_password, recovery["password_hash"]):
            raise HTTPException(
                status_code=400,
                detail="La nueva contraseña debe ser diferente a la actual.",
            )

        cursor.execute(
            """
            UPDATE administradores
            SET password_hash = %s, password_change_required = FALSE
            WHERE id = %s
            """,
            (hash_password(reset.new_password), recovery["administrador_id"]),
        )
        cursor.execute(
            """
            UPDATE tokens_recuperacion
            SET usado_en = UTC_TIMESTAMP()
            WHERE administrador_id = %s AND usado_en IS NULL
            """,
            (recovery["administrador_id"],),
        )
        cursor.execute(
            "DELETE FROM sesiones_administrador WHERE administrador_id = %s",
            (recovery["administrador_id"],),
        )
        connection.commit()
        return {"message": "Contraseña actualizada. Inicia sesión con tu nueva contraseña."}
    except HTTPException:
        if connection is not None:
            connection.rollback()
        raise
    except (Error, RuntimeError) as error:
        if connection is not None:
            connection.rollback()
        logger.exception("Could not reset merchant password")
        raise HTTPException(
            status_code=503,
            detail="No se pudo cambiar la contraseña en este momento.",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


@router.post("/auth/register", status_code=202)
def register_merchant(registration: MerchantRegistration):
    connection = None
    cursor = None
    try:
        connection = get_connection()
        connection.start_transaction()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            "DELETE FROM registros_propietario_pendientes WHERE expira_en <= UTC_TIMESTAMP()"
        )
        cursor.execute(
            "SELECT id FROM administradores WHERE LOWER(email) = %s LIMIT 1",
            (registration.email,),
        )
        if cursor.fetchone() is not None:
            raise HTTPException(
                status_code=409,
                detail="Este correo ya tiene una cuenta. Inicia sesión.",
            )
        cursor.execute(
            "SELECT id FROM registros_propietario_pendientes WHERE correo = %s LIMIT 1",
            (registration.email,),
        )
        if cursor.fetchone() is not None:
            raise HTTPException(
                status_code=409,
                detail="Ya hay un código pendiente para este correo. Solicita otro.",
            )

        code = f"{secrets.randbelow(1_000_000):06d}"
        expires_at = datetime.now(timezone.utc).replace(tzinfo=None) + VERIFICATION_CODE_TTL
        resend_at = datetime.now(timezone.utc).replace(tzinfo=None) + VERIFICATION_RESEND_DELAY
        cursor.execute(
            """
            INSERT INTO registros_propietario_pendientes (
                nombre_tienda, direccion, localidad, ciudad, departamento,
                latitud, longitud, nombre_propietario, correo, password_hash,
                codigo_hash, expira_en, reenviar_despues
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                registration.store_name,
                registration.address,
                registration.locality,
                registration.city,
                registration.department,
                registration.latitude,
                registration.longitude,
                registration.name,
                registration.email,
                hash_password(registration.password),
                hash_password(code),
                expires_at,
                resend_at,
            ),
        )
        pending_id = cursor.lastrowid
        connection.commit()
        send_registration_code(registration.email, code, pending_id)
        return {
            "message": "Enviamos un código de seis dígitos a tu correo electrónico."
        }
    except HTTPException:
        if connection is not None:
            connection.rollback()
        raise
    except (Error, RuntimeError) as error:
        if connection is not None:
            connection.rollback()
        logger.exception("Could not start merchant registration")
        raise HTTPException(
            status_code=503,
            detail="No se pudo iniciar el registro en este momento.",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


@router.post("/auth/resend-code")
def resend_registration_code(request: MerchantResendCode):
    connection = None
    cursor = None
    try:
        connection = get_connection()
        connection.start_transaction()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT id FROM registros_propietario_pendientes
            WHERE correo = %s
              AND expira_en > UTC_TIMESTAMP()
              AND reenviar_despues <= UTC_TIMESTAMP()
            FOR UPDATE
            """,
            (request.email,),
        )
        pending = cursor.fetchone()
        if pending is None:
            cursor.execute(
                "SELECT id FROM registros_propietario_pendientes WHERE correo = %s",
                (request.email,),
            )
            if cursor.fetchone() is not None:
                raise HTTPException(
                    status_code=429,
                    detail="Espera un minuto antes de solicitar otro código.",
                )
            raise HTTPException(
                status_code=404,
                detail="No encontramos un registro pendiente para este correo.",
            )

        code = f"{secrets.randbelow(1_000_000):06d}"
        now = datetime.now(timezone.utc).replace(tzinfo=None)
        cursor.execute(
            """
            UPDATE registros_propietario_pendientes
            SET codigo_hash = %s, expira_en = %s, reenviar_despues = %s,
                intentos_fallidos = 0
            WHERE id = %s
            """,
            (
                hash_password(code),
                now + VERIFICATION_CODE_TTL,
                now + VERIFICATION_RESEND_DELAY,
                pending["id"],
            ),
        )
        connection.commit()
        send_registration_code(request.email, code, pending["id"])
        return {"message": "Enviamos un nuevo código a tu correo."}
    except HTTPException:
        if connection is not None:
            connection.rollback()
        raise
    except (Error, RuntimeError) as error:
        if connection is not None:
            connection.rollback()
        logger.exception("Could not resend merchant verification code")
        raise HTTPException(
            status_code=503,
            detail="No se pudo reenviar el código en este momento.",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


@router.post("/auth/verify-email")
def verify_merchant_email(verification: MerchantVerificationCode):
    connection = None
    cursor = None
    try:
        connection = get_connection()
        connection.start_transaction()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT id, nombre_tienda, direccion, localidad,
                   ciudad, departamento, latitud, longitud,
                   nombre_propietario, correo, password_hash,
                   codigo_hash, intentos_fallidos, expira_en
            FROM registros_propietario_pendientes
            WHERE correo = %s
            FOR UPDATE
            """,
            (verification.email,),
        )
        pending = cursor.fetchone()
        if pending is None:
            raise HTTPException(
                status_code=400,
                detail="El código no es válido o ya venció. Regístrate de nuevo.",
            )
        if pending["intentos_fallidos"] >= VERIFICATION_MAX_ATTEMPTS:
            raise HTTPException(
                status_code=429,
                detail="Superaste los intentos. Solicita un nuevo código.",
            )
        if pending["expira_en"] <= datetime.now(timezone.utc).replace(tzinfo=None):
            cursor.execute(
                "DELETE FROM registros_propietario_pendientes WHERE id = %s",
                (pending["id"],),
            )
            connection.commit()
            raise HTTPException(
                status_code=400,
                detail="El código venció. Inicia el registro de nuevo.",
            )
        if not verify_password(verification.code, pending["codigo_hash"]):
            cursor.execute(
                """
                UPDATE registros_propietario_pendientes
                SET intentos_fallidos = intentos_fallidos + 1
                WHERE id = %s
                """,
                (pending["id"],),
            )
            connection.commit()
            raise HTTPException(
                status_code=400,
                detail="El código ingresado no coincide.",
            )

        cursor.execute(
            "SELECT id FROM administradores WHERE LOWER(email) = %s LIMIT 1",
            (pending["correo"],),
        )
        if cursor.fetchone() is not None:
            raise HTTPException(
                status_code=409,
                detail="Este correo ya tiene una cuenta. Inicia sesión.",
            )

        store_slug = create_store_slug(pending["nombre_tienda"])
        cursor.execute(
            """
            INSERT INTO tiendas (
                nombre, slug, correo_contacto, direccion, ciudad,
                departamento, localidad, latitud, longitud, estado
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, 'activa')
            """,
            (
                pending["nombre_tienda"],
                store_slug,
                pending["correo"],
                pending["direccion"],
                pending["ciudad"],
                pending["departamento"],
                pending["localidad"],
                pending["latitud"],
                pending["longitud"],
            ),
        )
        store_id = cursor.lastrowid
        cursor.execute(
            """
            INSERT INTO administradores (
                tienda_id, nombre, email, password_hash, rol, activo,
                password_change_required
            )
            VALUES (%s, %s, %s, %s, 'propietario', TRUE, FALSE)
            """,
            (
                store_id,
                pending["nombre_propietario"],
                pending["correo"],
                pending["password_hash"],
            ),
        )
        cursor.execute(
            "DELETE FROM registros_propietario_pendientes WHERE id = %s",
            (pending["id"],),
        )
        connection.commit()
        return {"verified": True, "message": "Correo verificado. Tu tienda está activa."}
    except HTTPException:
        if connection is not None:
            connection.rollback()
        raise
    except (Error, RuntimeError) as error:
        if connection is not None:
            connection.rollback()
        logger.exception("Could not verify merchant email")
        raise HTTPException(
            status_code=503,
            detail="No se pudo verificar el correo en este momento.",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


@router.post("/auth/logout", status_code=204)
def logout(request: Request, response: Response):
    token = request.cookies.get(SESSION_COOKIE)
    if token:
        connection = None
        cursor = None
        try:
            connection = get_connection()
            cursor = connection.cursor()
            cursor.execute(
                "DELETE FROM sesiones_administrador WHERE token_hash = %s",
                (session_token_hash(token),),
            )
            connection.commit()
        except (Error, RuntimeError) as error:
            if connection is not None:
                connection.rollback()
            logger.exception("Could not sign out merchant")
            raise HTTPException(
                status_code=503,
                detail="No se pudo cerrar sesión en este momento",
            ) from error
        finally:
            if cursor is not None:
                cursor.close()
            if connection is not None:
                connection.close()

    response.delete_cookie(
        key=SESSION_COOKIE,
        path="/api/v1/merchant",
        httponly=True,
        secure=cookie_is_secure(),
        samesite="lax",
    )
    response.status_code = 204
    return response


@router.get("/auth/me", response_model=MerchantIdentity)
def read_session(merchant: dict = Depends(get_current_merchant)):
    return {
        key: merchant[key]
        for key in (
            "id",
            "name",
            "email",
            "role",
            "store_slug",
            "store_name",
            "must_change_password",
        )
    }


@router.patch("/store/location")
def update_store_location(
    location: MerchantStoreLocationUpdate,
    merchant: dict = Depends(get_current_merchant),
):
    require_completed_password_change(merchant)
    connection = None
    cursor = None
    try:
        connection = get_connection()
        connection.start_transaction()
        cursor = connection.cursor()
        cursor.execute(
            """
            UPDATE tiendas
            SET latitud = %s, longitud = %s
            WHERE id = %s AND estado = 'activa'
            """,
            (location.latitude, location.longitude, merchant["store_id"]),
        )
        connection.commit()
        return {
            "latitude": location.latitude,
            "longitude": location.longitude,
        }
    except (Error, RuntimeError) as error:
        if connection is not None:
            connection.rollback()
        logger.exception("Could not update merchant store location")
        raise HTTPException(
            status_code=503,
            detail="No se pudo guardar la ubicación de la carnicería",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


@router.get("/store/profile", response_model=MerchantStoreProfile)
def read_store_profile(
    merchant: dict = Depends(get_current_merchant),
):
    require_completed_password_change(merchant)
    connection = None
    cursor = None
    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT nombre AS store_name, eslogan AS slogan,
                   descripcion AS description,
                   direccion AS address, localidad AS locality,
                   ciudad AS city, departamento AS department,
                   latitud AS latitude, longitud AS longitude,
                   horarios_aproximados AS hours_are_estimates,
                   logo_url, banner_url
            FROM tiendas
            WHERE id = %s AND estado = 'activa'
            """,
            (merchant["store_id"],),
        )
        profile = cursor.fetchone()
        if profile is None:
            raise HTTPException(status_code=404, detail="No se encontró la carnicería")
        return profile
    except Error as error:
        logger.exception("Could not load merchant store profile")
        raise HTTPException(
            status_code=503,
            detail="No se pudo cargar el perfil de la carnicería",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


@router.put("/store/profile", response_model=MerchantStoreProfile)
def update_store_profile(
    profile: MerchantStoreProfileUpdate,
    merchant: dict = Depends(get_current_merchant),
):
    require_completed_password_change(merchant)
    connection = None
    cursor = None
    try:
        connection = get_connection()
        connection.start_transaction()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            UPDATE tiendas
            SET nombre = %s, eslogan = %s, descripcion = %s, direccion = %s,
                localidad = %s, ciudad = %s, departamento = %s
            WHERE id = %s AND estado = 'activa'
            """,
            (
                profile.store_name,
                profile.slogan,
                profile.description,
                profile.address,
                profile.locality,
                profile.city,
                profile.department,
                merchant["store_id"],
            ),
        )
        cursor.execute(
            """
            SELECT nombre AS store_name, eslogan AS slogan,
                   descripcion AS description,
                   direccion AS address, localidad AS locality,
                   ciudad AS city, departamento AS department,
                   latitud AS latitude, longitud AS longitude,
                   horarios_aproximados AS hours_are_estimates,
                   logo_url, banner_url
            FROM tiendas
            WHERE id = %s AND estado = 'activa'
            """,
            (merchant["store_id"],),
        )
        updated_profile = cursor.fetchone()
        if updated_profile is None:
            raise HTTPException(status_code=404, detail="No se encontró la carnicería")
        connection.commit()
        return updated_profile
    except HTTPException:
        if connection is not None:
            connection.rollback()
        raise
    except (Error, RuntimeError) as error:
        if connection is not None:
            connection.rollback()
        logger.exception("Could not update merchant store profile")
        raise HTTPException(
            status_code=503,
            detail="No se pudo guardar el perfil de la carnicería",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


@router.post("/store/logo", response_model=MerchantStoreLogo)
async def upload_store_logo(
    image: UploadFile = File(...),
    merchant: dict = Depends(get_current_merchant),
):
    require_completed_password_change(merchant)
    try:
        image_content = await image.read(MAX_STORE_LOGO_SIZE + 1)
    finally:
        await image.close()
    if len(image_content) > MAX_STORE_LOGO_SIZE:
        raise HTTPException(status_code=413, detail="La imagen no puede superar 5 MB")
    normalized_image = normalize_store_logo(image_content)

    connection = None
    cursor = None
    logo_path = None
    old_logo_url = None
    logo_url = f"/media/store-logos/{uuid4().hex}.webp"
    try:
        connection = get_connection()
        connection.start_transaction()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT logo_url
            FROM tiendas
            WHERE id = %s AND estado = 'activa'
            FOR UPDATE
            """,
            (merchant["store_id"],),
        )
        store = cursor.fetchone()
        if store is None:
            raise HTTPException(status_code=404, detail="No se encontró la carnicería")

        old_logo_url = store["logo_url"]
        STORE_LOGO_DIRECTORY.mkdir(parents=True, exist_ok=True)
        logo_path = STORE_LOGO_DIRECTORY / Path(logo_url).name
        logo_path.write_bytes(normalized_image)
        cursor.execute(
            "UPDATE tiendas SET logo_url = %s WHERE id = %s",
            (logo_url, merchant["store_id"]),
        )
        connection.commit()
    except HTTPException:
        if connection is not None:
            connection.rollback()
        remove_store_logo_file(logo_path)
        raise
    except OSError as error:
        if connection is not None:
            connection.rollback()
        remove_store_logo_file(logo_path)
        logger.exception("Could not store merchant store logo")
        raise HTTPException(
            status_code=503,
            detail="No se pudo guardar la imagen de la carnicería",
        ) from error
    except (Error, RuntimeError) as error:
        if connection is not None:
            connection.rollback()
        remove_store_logo_file(logo_path)
        logger.exception("Could not update merchant store logo")
        raise HTTPException(
            status_code=503,
            detail="No se pudo guardar la imagen de la carnicería",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()

    old_logo_path = stored_store_logo_path(old_logo_url)
    if old_logo_path != logo_path:
        remove_store_logo_file(old_logo_path)
    return {"logo_url": logo_url}


@router.post("/store/banner", response_model=MerchantStoreBanner)
async def upload_store_banner(
    image: UploadFile = File(...),
    merchant: dict = Depends(get_current_merchant),
):
    require_completed_password_change(merchant)
    try:
        image_content = await image.read(MAX_STORE_BANNER_SIZE + 1)
    finally:
        await image.close()
    if len(image_content) > MAX_STORE_BANNER_SIZE:
        raise HTTPException(status_code=413, detail="El banner no puede superar 5 MB")
    normalized_image = normalize_store_banner(image_content)

    connection = None
    cursor = None
    banner_path = None
    old_banner_url = None
    banner_url = f"/media/store-banners/{uuid4().hex}.webp"
    try:
        connection = get_connection()
        connection.start_transaction()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT banner_url
            FROM tiendas
            WHERE id = %s AND estado = 'activa'
            FOR UPDATE
            """,
            (merchant["store_id"],),
        )
        store = cursor.fetchone()
        if store is None:
            raise HTTPException(status_code=404, detail="No se encontró la carnicería")

        old_banner_url = store["banner_url"]
        STORE_BANNER_DIRECTORY.mkdir(parents=True, exist_ok=True)
        banner_path = STORE_BANNER_DIRECTORY / Path(banner_url).name
        banner_path.write_bytes(normalized_image)
        cursor.execute(
            "UPDATE tiendas SET banner_url = %s WHERE id = %s",
            (banner_url, merchant["store_id"]),
        )
        connection.commit()
    except HTTPException:
        if connection is not None:
            connection.rollback()
        remove_store_banner_file(banner_path)
        raise
    except OSError as error:
        if connection is not None:
            connection.rollback()
        remove_store_banner_file(banner_path)
        logger.exception("Could not store merchant store banner")
        raise HTTPException(
            status_code=503,
            detail="No se pudo guardar el banner de la carnicería",
        ) from error
    except (Error, RuntimeError) as error:
        if connection is not None:
            connection.rollback()
        remove_store_banner_file(banner_path)
        logger.exception("Could not update merchant store banner")
        raise HTTPException(
            status_code=503,
            detail="No se pudo guardar el banner de la carnicería",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()

    old_banner_path = stored_store_banner_path(old_banner_url)
    if old_banner_path != banner_path:
        remove_store_banner_file(old_banner_path)
    return {"banner_url": banner_url}


@router.get("/store/hours", response_model=list[MerchantStoreHour])
def read_store_hours(
    merchant: dict = Depends(get_current_merchant),
):
    require_completed_password_change(merchant)
    connection = None
    cursor = None
    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT dia_semana AS weekday,
                   TIME_FORMAT(hora_apertura, '%H:%i') AS opens_at,
                   TIME_FORMAT(hora_cierre, '%H:%i') AS closes_at,
                   cerrado AS closed
            FROM horarios_tienda
            WHERE tienda_id = %s
            ORDER BY dia_semana
            """,
            (merchant["store_id"],),
        )
        stored_hours = {
            row["weekday"]: {
                **row,
                "closed": bool(row["closed"]),
            }
            for row in cursor.fetchall()
        }
        return [
            stored_hours.get(
                weekday,
                {
                    "weekday": weekday,
                    "opens_at": None,
                    "closes_at": None,
                    "closed": True,
                },
            )
            for weekday in range(7)
        ]
    except Error as error:
        logger.exception("Could not load merchant store hours")
        raise HTTPException(
            status_code=503,
            detail="No se pudieron cargar los horarios de la carnicería",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


@router.put("/store/hours", response_model=list[MerchantStoreHour])
def update_store_hours(
    schedule: MerchantStoreHoursUpdate,
    merchant: dict = Depends(get_current_merchant),
):
    require_completed_password_change(merchant)
    connection = None
    cursor = None
    try:
        connection = get_connection()
        connection.start_transaction()
        cursor = connection.cursor()
        for hour in schedule.hours:
            cursor.execute(
                """
                INSERT INTO horarios_tienda
                    (tienda_id, dia_semana, hora_apertura, hora_cierre, cerrado)
                VALUES (%s, %s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE
                    hora_apertura = VALUES(hora_apertura),
                    hora_cierre = VALUES(hora_cierre),
                    cerrado = VALUES(cerrado)
                """,
                (
                    merchant["store_id"],
                    hour.weekday,
                    hour.opens_at,
                    hour.closes_at,
                    hour.closed,
                ),
            )
        cursor.execute(
            """
            UPDATE tiendas
            SET horarios_aproximados = FALSE
            WHERE id = %s AND estado = 'activa'
            """,
            (merchant["store_id"],),
        )
        connection.commit()
        return schedule.hours
    except (Error, RuntimeError) as error:
        if connection is not None:
            connection.rollback()
        logger.exception("Could not update merchant store hours")
        raise HTTPException(
            status_code=503,
            detail="No se pudieron guardar los horarios de la carnicería",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


@router.post("/auth/change-password", response_model=MerchantIdentity)
def change_password(
    passwords: MerchantPasswordChange,
    request: Request,
    merchant: dict = Depends(get_current_merchant),
):
    connection = None
    cursor = None
    try:
        connection = get_connection()
        connection.start_transaction()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT password_hash
            FROM administradores
            WHERE id = %s AND tienda_id = %s AND activo = TRUE
            FOR UPDATE
            """,
            (merchant["id"], merchant["store_id"]),
        )
        account = cursor.fetchone()
        if account is None or not verify_password(
            passwords.current_password, account["password_hash"]
        ):
            raise HTTPException(
                status_code=401,
                detail="La contraseña actual es incorrecta",
            )

        cursor.execute(
            """
            UPDATE administradores
            SET password_hash = %s, password_change_required = FALSE
            WHERE id = %s AND tienda_id = %s
            """,
            (hash_password(passwords.new_password), merchant["id"], merchant["store_id"]),
        )
        current_token = request.cookies.get(SESSION_COOKIE)
        if current_token:
            cursor.execute(
                """
                DELETE FROM sesiones_administrador
                WHERE administrador_id = %s AND token_hash <> %s
                """,
                (merchant["id"], session_token_hash(current_token)),
            )
        connection.commit()
        identity = {
            key: merchant[key]
            for key in (
                "id",
                "name",
                "email",
                "role",
                "store_slug",
                "store_name",
            )
        }
        identity["must_change_password"] = False
        return identity
    except HTTPException:
        if connection is not None:
            connection.rollback()
        raise
    except (Error, RuntimeError) as error:
        if connection is not None:
            connection.rollback()
        logger.exception("Could not change merchant password")
        raise HTTPException(
            status_code=503,
            detail="No se pudo cambiar la contraseña en este momento",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


@router.get("/categories", response_model=list[MerchantCategory])
def list_categories(merchant: dict = Depends(get_current_merchant)):
    require_completed_password_change(merchant)
    connection = None
    cursor = None
    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute("SELECT id, nombre AS name FROM categorias ORDER BY nombre")
        return cursor.fetchall()
    except (Error, RuntimeError) as error:
        logger.exception("Could not load merchant product categories")
        raise HTTPException(
            status_code=503,
            detail="No se pudieron cargar las categorías",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


@router.get("/products")
def list_merchant_products(merchant: dict = Depends(get_current_merchant)):
    require_completed_password_change(merchant)
    connection = None
    cursor = None
    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT p.id, p.nombre AS name, p.tipo_corte AS cut,
                   p.categoria_id AS category_id, c.nombre AS category,
                   p.unidad_medida AS unit, p.precio AS price,
                   p.stock, p.imagen_url AS image_url, p.activo AS active
            FROM productos p
            INNER JOIN categorias c ON c.id = p.categoria_id
            WHERE p.tienda_id = %s
            ORDER BY c.nombre, p.nombre
            """,
            (merchant["store_id"],),
        )
        return cursor.fetchall()
    except (Error, RuntimeError) as error:
        logger.exception("Could not load merchant products")
        raise HTTPException(
            status_code=503,
            detail="No se pudo cargar el catálogo",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


def validate_category(cursor, category_id: int) -> None:
    cursor.execute("SELECT id FROM categorias WHERE id = %s", (category_id,))
    if cursor.fetchone() is None:
        raise HTTPException(status_code=422, detail="Selecciona una categoría válida")


def product_values(product: MerchantProductInput) -> tuple:
    return (
        product.name,
        clean_optional(product.cut),
        product.category_id,
        product.image_url,
        product.unit,
        product.price,
        product.stock,
        product.active,
    )


@router.post("/products", status_code=201)
def create_merchant_product(
    product: MerchantProductInput,
    merchant: dict = Depends(get_current_merchant),
):
    require_catalog_editor(merchant)
    connection = None
    cursor = None
    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)
        validate_category(cursor, product.category_id)
        cursor.execute(
            """
            INSERT INTO productos (
                tienda_id, nombre, tipo_corte, categoria_id, imagen_url,
                unidad_medida, precio, stock, activo
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (merchant["store_id"], *product_values(product)),
        )
        product_id = cursor.lastrowid
        connection.commit()
        return {"id": product_id}
    except HTTPException:
        if connection is not None:
            connection.rollback()
        raise
    except (Error, RuntimeError) as error:
        if connection is not None:
            connection.rollback()
        logger.exception("Could not create merchant product")
        raise HTTPException(
            status_code=503,
            detail="No se pudo guardar el producto",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


@router.put("/products/{product_id}")
def update_merchant_product(
    product_id: int,
    product: MerchantProductInput,
    merchant: dict = Depends(get_current_merchant),
):
    require_catalog_editor(merchant)
    connection = None
    cursor = None
    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)
        validate_category(cursor, product.category_id)
        cursor.execute(
            """
            UPDATE productos
            SET nombre = %s, tipo_corte = %s, categoria_id = %s,
                imagen_url = %s, unidad_medida = %s, precio = %s,
                stock = %s, activo = %s
            WHERE id = %s AND tienda_id = %s
            """,
            (
                *product_values(product),
                product_id,
                merchant["store_id"],
            ),
        )
        if cursor.rowcount == 0:
            cursor.execute(
                "SELECT id FROM productos WHERE id = %s AND tienda_id = %s",
                (product_id, merchant["store_id"]),
            )
            if cursor.fetchone() is None:
                raise HTTPException(status_code=404, detail="Producto no encontrado")
        connection.commit()
        return {"updated": True}
    except HTTPException:
        if connection is not None:
            connection.rollback()
        raise
    except (Error, RuntimeError) as error:
        if connection is not None:
            connection.rollback()
        logger.exception("Could not update merchant product")
        raise HTTPException(
            status_code=503,
            detail="No se pudo actualizar el producto",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


@router.get("/orders", response_model=list[MerchantOrder])
def list_merchant_orders(
    order_date: date | None = Query(default=None, alias="date"),
    merchant: dict = Depends(get_current_merchant),
):
    require_completed_password_change(merchant)
    selected_date = order_date or datetime.now(BOGOTA_TIMEZONE).date()
    connection = None
    cursor = None
    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT id, numero_turno AS turn_number, fecha_turno AS turn_date,
                   cliente_nombre AS customer_name, notas_cliente AS notes,
                   motivo_cancelacion AS cancellation_reason,
                   estado AS status, estado_pago AS payment_status,
                   metodo_pago AS payment_method,
                   codigo_publico AS tracking_code,
                   comprobante_pago AS payment_proof_file,
                   COALESCE(total_final, subtotal_estimado) AS estimated_total,
                   fecha_creacion AS created_at
            FROM pedidos
            WHERE tienda_id = %s
              AND COALESCE(fecha_turno, DATE(fecha_creacion)) = %s
            ORDER BY fecha_creacion
            """,
            (merchant["store_id"], selected_date),
        )
        orders = cursor.fetchall()
        if not orders:
            return []

        order_ids = [order["id"] for order in orders]
        placeholders = ", ".join(["%s"] * len(order_ids))
        cursor.execute(
            f"""
            SELECT pedido_id AS order_id, nombre_producto AS name,
                   tipo_corte AS cut, categoria_nombre AS category,
                   cantidad_solicitada AS quantity, unidad_medida AS unit,
                   precio_unitario AS unit_price,
                   COALESCE(subtotal_final, subtotal_estimado) AS subtotal
            FROM detalle_pedido
            WHERE pedido_id IN ({placeholders})
            ORDER BY id
            """,
            tuple(order_ids),
        )
        items_by_order: dict[int, list[dict]] = {}
        for item in cursor.fetchall():
            items_by_order.setdefault(item["order_id"], []).append(
                {
                    key: item[key]
                    for key in (
                        "name",
                        "cut",
                        "category",
                        "quantity",
                        "unit",
                        "unit_price",
                        "subtotal",
                    )
                }
            )

        for order in orders:
            order["items"] = items_by_order.get(order["id"], [])
            proof_file = order.pop("payment_proof_file")
            tracking_code = order.pop("tracking_code")
            order["payment_proof_url"] = (
                f"/api/v1/stores/{merchant['store_slug']}/orders/{tracking_code}/payment-proof"
                if proof_file
                else None
            )
        return orders
    except (Error, RuntimeError) as error:
        logger.exception("Could not load merchant orders")
        raise HTTPException(
            status_code=503,
            detail="No se pudieron cargar los pedidos",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


@router.post("/orders/{order_id}/payment")
async def register_merchant_order_payment(
    order_id: int,
    payment_method: Literal["efectivo", "tarjeta", "transferencia"] = Form(...),
    image: UploadFile | None = File(default=None),
    merchant: dict = Depends(get_current_merchant),
):
    require_completed_password_change(merchant)
    normalized_image = None
    if image is not None:
        normalized_image = await read_payment_proof_upload(image)

    connection = None
    cursor = None
    saved_proof_path = None
    proof_filename = None
    try:
        connection = get_connection()
        connection.start_transaction()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT p.estado AS status, p.estado_pago AS payment_status,
                   p.codigo_publico AS tracking_code,
                   p.numero_turno AS turn_number,
                   p.cliente_correo AS customer_email
            FROM pedidos p
            WHERE p.id = %s AND p.tienda_id = %s
            FOR UPDATE
            """,
            (order_id, merchant["store_id"]),
        )
        order = cursor.fetchone()
        if order is None:
            raise HTTPException(status_code=404, detail="Pedido no encontrado")
        if order["status"] == "cancelado":
            raise HTTPException(
                status_code=409,
                detail="No se puede registrar el pago de un pedido cancelado",
            )
        if order["payment_status"] != "pendiente":
            raise HTTPException(
                status_code=409,
                detail="Este pedido ya tiene un pago registrado",
            )

        if normalized_image is not None:
            proof_filename, saved_proof_path = store_payment_proof(normalized_image)

        cursor.execute(
            """
            UPDATE pedidos
            SET estado_pago = 'pagado', metodo_pago = %s, comprobante_pago = %s
            WHERE id = %s AND tienda_id = %s
            """,
            (payment_method, proof_filename, order_id, merchant["store_id"]),
        )
        connection.commit()
        notification_warnings = notify_customer_order_update(
            store_slug=merchant.get("store_slug", ""),
            store_name=merchant.get("store_name", merchant.get("store_slug", "la tienda")),
            customer_email=order.get("customer_email"),
            turn_number=order.get("turn_number") or "",
            tracking_code=order["tracking_code"],
            status=order["status"],
            payment_status="pagado",
        )
        return {
            "payment_status": "pagado",
            "payment_method": payment_method,
            "payment_proof_url": (
                f"/api/v1/stores/{merchant['store_slug']}/orders/"
                f"{order['tracking_code']}/payment-proof"
                if proof_filename
                else None
            ),
            "notification_warnings": notification_warnings,
        }
    except HTTPException:
        if connection is not None:
            connection.rollback()
        remove_payment_proof_file(saved_proof_path)
        raise
    except OSError as error:
        if connection is not None:
            connection.rollback()
        remove_payment_proof_file(saved_proof_path)
        logger.exception("Could not save merchant order payment proof")
        raise HTTPException(
            status_code=503,
            detail="No se pudo guardar el soporte del pago",
        ) from error
    except (Error, RuntimeError) as error:
        if connection is not None:
            connection.rollback()
        remove_payment_proof_file(saved_proof_path)
        logger.exception("Could not register merchant order payment")
        raise HTTPException(
            status_code=503,
            detail="No se pudo registrar el pago",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


@router.post("/orders/{order_id}/payment-proof")
async def attach_merchant_order_payment_proof(
    order_id: int,
    image: UploadFile = File(...),
    merchant: dict = Depends(get_current_merchant),
):
    require_completed_password_change(merchant)
    normalized_image = await read_payment_proof_upload(image)
    connection = None
    cursor = None
    saved_proof_path = None
    try:
        connection = get_connection()
        connection.start_transaction()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT estado AS status, estado_pago AS payment_status,
                   codigo_publico AS tracking_code,
                   comprobante_pago AS payment_proof_file
            FROM pedidos
            WHERE id = %s AND tienda_id = %s
            FOR UPDATE
            """,
            (order_id, merchant["store_id"]),
        )
        order = cursor.fetchone()
        if order is None:
            raise HTTPException(status_code=404, detail="Pedido no encontrado")
        if order["status"] == "cancelado" or order["payment_status"] != "pagado":
            raise HTTPException(
                status_code=409,
                detail="Solo puedes adjuntar un soporte a un pedido con pago registrado",
            )

        old_proof_file = order["payment_proof_file"]
        proof_filename, saved_proof_path = store_payment_proof(normalized_image)
        cursor.execute(
            """
            UPDATE pedidos
            SET comprobante_pago = %s
            WHERE id = %s AND tienda_id = %s
            """,
            (proof_filename, order_id, merchant["store_id"]),
        )
        connection.commit()

        if old_proof_file and re.fullmatch(r"[a-f0-9]{32}\.webp", old_proof_file):
            remove_payment_proof_file(PAYMENT_PROOF_DIRECTORY / old_proof_file)
        return {
            "payment_proof_url": (
                f"/api/v1/stores/{merchant['store_slug']}/orders/"
                f"{order['tracking_code']}/payment-proof"
            ),
        }
    except HTTPException:
        if connection is not None:
            connection.rollback()
        remove_payment_proof_file(saved_proof_path)
        raise
    except OSError as error:
        if connection is not None:
            connection.rollback()
        remove_payment_proof_file(saved_proof_path)
        logger.exception("Could not save merchant order payment proof")
        raise HTTPException(
            status_code=503,
            detail="No se pudo guardar el soporte del pago",
        ) from error
    except (Error, RuntimeError) as error:
        if connection is not None:
            connection.rollback()
        remove_payment_proof_file(saved_proof_path)
        logger.exception("Could not attach merchant order payment proof")
        raise HTTPException(
            status_code=503,
            detail="No se pudo adjuntar el soporte del pago",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


@router.get("/orders/summary", response_model=MerchantOrderSummary)
def merchant_order_summary(
    order_date: date | None = Query(default=None, alias="date"),
    merchant: dict = Depends(get_current_merchant),
):
    require_completed_password_change(merchant)
    selected_date = order_date or datetime.now(BOGOTA_TIMEZONE).date()
    connection = None
    cursor = None
    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT COUNT(*) AS total,
                   SUM(estado = 'recibido') AS pending,
                   SUM(estado IN ('confirmado', 'preparando')) AS in_progress
            FROM pedidos
            WHERE tienda_id = %s
              AND COALESCE(fecha_turno, DATE(fecha_creacion)) = %s
            """,
            (merchant["store_id"], selected_date),
        )
        summary = cursor.fetchone()
        return {
            "date": selected_date,
            "total": summary["total"] or 0,
            "pending": summary["pending"] or 0,
            "in_progress": summary["in_progress"] or 0,
        }
    except (Error, RuntimeError) as error:
        logger.exception("Could not load merchant order summary")
        raise HTTPException(
            status_code=503,
            detail="No se pudo cargar el resumen de pedidos",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


@router.patch("/orders/{order_id}")
def update_merchant_order(
    order_id: int,
    update: MerchantOrderUpdate,
    merchant: dict = Depends(get_current_merchant),
):
    require_completed_password_change(merchant)
    connection = None
    cursor = None
    try:
        connection = get_connection()
        connection.start_transaction()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT p.id AS order_id, p.estado AS status,
                   p.estado_pago AS payment_status,
                   p.codigo_publico AS tracking_code,
                   p.numero_turno AS turn_number,
                   p.cliente_correo AS customer_email
            FROM pedidos p
            WHERE p.id = %s AND p.tienda_id = %s
            FOR UPDATE
            """,
            (order_id, merchant["store_id"]),
        )
        order = cursor.fetchone()
        if order is None:
            raise HTTPException(status_code=404, detail="Pedido no encontrado")

        status_changed = False
        if update.status is not None and update.status != order["status"]:
            if update.status == "entregado" and order["payment_status"] != "pagado":
                raise HTTPException(
                    status_code=409,
                    detail="Registra el pago antes de marcar el pedido como entregado",
                )
            if update.status == "cancelado" and order["payment_status"] == "pagado":
                raise HTTPException(
                    status_code=409,
                    detail="Un pedido pagado requiere gestionar primero el reembolso",
                )
            if update.status not in STATUS_TRANSITIONS[order["status"]]:
                raise HTTPException(
                    status_code=409,
                    detail="Ese cambio no está permitido para el estado actual",
                )
            if order["status"] == "recibido" and update.status == "confirmado":
                reserve_order_inventory(
                    cursor,
                    order_id,
                    merchant["store_id"],
                    merchant["id"],
                )
            if (
                update.status == "cancelado"
                and order["status"] in {"confirmado", "preparando"}
            ):
                release_order_inventory(
                    cursor,
                    order_id,
                    merchant["store_id"],
                    merchant["id"],
                )
            timestamp_column = STATUS_TIMESTAMPS.get(update.status)
            if timestamp_column:
                cursor.execute(
                    f"""
                    UPDATE pedidos
                    SET estado = %s, {timestamp_column} = CURRENT_TIMESTAMP()
                    WHERE id = %s AND tienda_id = %s
                    """,
                    (update.status, order_id, merchant["store_id"]),
                )
            else:
                cursor.execute(
                    "UPDATE pedidos SET estado = %s WHERE id = %s AND tienda_id = %s",
                    (update.status, order_id, merchant["store_id"]),
                )
            cursor.execute(
                """
                INSERT INTO historial_pedido (
                    pedido_id, administrador_id, estado_anterior,
                    estado_nuevo, comentario
                )
                VALUES (%s, %s, %s, %s, %s)
                """,
                (
                    order_id,
                    merchant["id"],
                    order["status"],
                    update.status,
                    "Cambio desde el panel de carnicería",
                ),
            )
            order["status"] = update.status
            status_changed = True

        should_notify_customer = status_changed or update.mark_paid
        if update.mark_paid:
            if order["status"] == "cancelado":
                raise HTTPException(
                    status_code=409,
                    detail="No se puede registrar el pago de un pedido cancelado",
                )
            if order["payment_status"] != "pendiente":
                raise HTTPException(
                    status_code=409,
                    detail="Este pedido ya tiene un pago registrado",
                )
            cursor.execute(
                """
                UPDATE pedidos
                SET estado_pago = 'pagado', metodo_pago = %s
                WHERE id = %s AND tienda_id = %s
                """,
                (update.payment_method, order_id, merchant["store_id"]),
            )
            order["payment_status"] = "pagado"

        connection.commit()
        if should_notify_customer:
            order["notification_warnings"] = notify_customer_order_update(
                store_slug=merchant.get("store_slug", ""),
                store_name=merchant.get("store_name", merchant.get("store_slug", "la tienda")),
                customer_email=order.get("customer_email"),
                turn_number=order.get("turn_number") or "",
                tracking_code=order.get("tracking_code", ""),
                status=order["status"],
                payment_status=order["payment_status"],
            )
        return order
    except HTTPException:
        if connection is not None:
            connection.rollback()
        raise
    except (Error, RuntimeError) as error:
        if connection is not None:
            connection.rollback()
        logger.exception("Could not update merchant order")
        raise HTTPException(
            status_code=503,
            detail="No se pudo actualizar el pedido",
        ) from error
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()
