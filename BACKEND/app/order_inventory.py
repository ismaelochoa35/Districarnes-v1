from fastapi import HTTPException


def release_order_inventory(
    cursor,
    order_id: int,
    store_id: int,
    administrator_id: int | None,
) -> None:
    cursor.execute(
        """
        SELECT id
        FROM movimientos_inventario
        WHERE pedido_id = %s AND tipo = 'reserva'
        LIMIT 1
        FOR UPDATE
        """,
        (order_id,),
    )
    if cursor.fetchone() is None:
        return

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
    product_ids = sorted({
        item["product_id"] for item in items if item["product_id"] is not None
    })
    if not items or len(product_ids) != len({item["product_id"] for item in items}):
        raise HTTPException(
            status_code=409,
            detail="No se pudo devolver el inventario de este pedido",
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
            detail="No se pudo devolver el inventario de este pedido",
        )

    for item in items:
        product = products[item["product_id"]]
        stock_before = product["stock"]
        stock_after = stock_before + item["quantity"]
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
                detail=f"No se pudo devolver el inventario de {item['product_name']}",
            )
        cursor.execute(
            """
            INSERT INTO movimientos_inventario (
                tienda_id, producto_id, pedido_id, administrador_id,
                tipo, cantidad, stock_anterior, stock_nuevo, nota
            )
            VALUES (%s, %s, %s, %s, 'liberacion', %s, %s, %s, %s)
            """,
            (
                store_id,
                item["product_id"],
                order_id,
                administrator_id,
                item["quantity"],
                stock_before,
                stock_after,
                "Liberación por cancelación del pedido",
            ),
        )
        product["stock"] = stock_after
