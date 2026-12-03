USE districarnes;

SET @constraint_exists = (
    SELECT COUNT(*)
    FROM information_schema.table_constraints
    WHERE constraint_schema = DATABASE()
      AND table_name = 'productos'
      AND constraint_name = 'chk_productos_precio_nonnegative'
);
SET @constraint_ddl = IF(
    @constraint_exists = 0,
    'ALTER TABLE productos ADD CONSTRAINT chk_productos_precio_nonnegative CHECK (precio >= 0)',
    'SELECT 1'
);
PREPARE add_check FROM @constraint_ddl;
EXECUTE add_check;
DEALLOCATE PREPARE add_check;

SET @constraint_exists = (
    SELECT COUNT(*)
    FROM information_schema.table_constraints
    WHERE constraint_schema = DATABASE()
      AND table_name = 'productos'
      AND constraint_name = 'chk_productos_stock_nonnegative'
);
SET @constraint_ddl = IF(
    @constraint_exists = 0,
    'ALTER TABLE productos ADD CONSTRAINT chk_productos_stock_nonnegative CHECK (stock >= 0)',
    'SELECT 1'
);
PREPARE add_check FROM @constraint_ddl;
EXECUTE add_check;
DEALLOCATE PREPARE add_check;

SET @constraint_exists = (
    SELECT COUNT(*)
    FROM information_schema.table_constraints
    WHERE constraint_schema = DATABASE()
      AND table_name = 'ventas'
      AND constraint_name = 'chk_ventas_monto_recibido_nonnegative'
);
SET @constraint_ddl = IF(
    @constraint_exists = 0,
    'ALTER TABLE ventas ADD CONSTRAINT chk_ventas_monto_recibido_nonnegative CHECK (monto_recibido >= 0)',
    'SELECT 1'
);
PREPARE add_check FROM @constraint_ddl;
EXECUTE add_check;
DEALLOCATE PREPARE add_check;

SET @constraint_exists = (
    SELECT COUNT(*)
    FROM information_schema.table_constraints
    WHERE constraint_schema = DATABASE()
      AND table_name = 'ventas'
      AND constraint_name = 'chk_ventas_cambio_nonnegative'
);
SET @constraint_ddl = IF(
    @constraint_exists = 0,
    'ALTER TABLE ventas ADD CONSTRAINT chk_ventas_cambio_nonnegative CHECK (cambio >= 0)',
    'SELECT 1'
);
PREPARE add_check FROM @constraint_ddl;
EXECUTE add_check;
DEALLOCATE PREPARE add_check;

SET @constraint_exists = (
    SELECT COUNT(*)
    FROM information_schema.table_constraints
    WHERE constraint_schema = DATABASE()
      AND table_name = 'ventas'
      AND constraint_name = 'chk_ventas_total_nonnegative'
);
SET @constraint_ddl = IF(
    @constraint_exists = 0,
    'ALTER TABLE ventas ADD CONSTRAINT chk_ventas_total_nonnegative CHECK (total >= 0)',
    'SELECT 1'
);
PREPARE add_check FROM @constraint_ddl;
EXECUTE add_check;
DEALLOCATE PREPARE add_check;

SET @constraint_exists = (
    SELECT COUNT(*)
    FROM information_schema.table_constraints
    WHERE constraint_schema = DATABASE()
      AND table_name = 'detalle_venta'
      AND constraint_name = 'chk_detalle_venta_cantidad_positive'
);
SET @constraint_ddl = IF(
    @constraint_exists = 0,
    'ALTER TABLE detalle_venta ADD CONSTRAINT chk_detalle_venta_cantidad_positive CHECK (cantidad > 0)',
    'SELECT 1'
);
PREPARE add_check FROM @constraint_ddl;
EXECUTE add_check;
DEALLOCATE PREPARE add_check;

SET @constraint_exists = (
    SELECT COUNT(*)
    FROM information_schema.table_constraints
    WHERE constraint_schema = DATABASE()
      AND table_name = 'detalle_venta'
      AND constraint_name = 'chk_detalle_venta_precio_nonnegative'
);
SET @constraint_ddl = IF(
    @constraint_exists = 0,
    'ALTER TABLE detalle_venta ADD CONSTRAINT chk_detalle_venta_precio_nonnegative CHECK (precio_unitario >= 0)',
    'SELECT 1'
);
PREPARE add_check FROM @constraint_ddl;
EXECUTE add_check;
DEALLOCATE PREPARE add_check;

SET @constraint_exists = (
    SELECT COUNT(*)
    FROM information_schema.table_constraints
    WHERE constraint_schema = DATABASE()
      AND table_name = 'movimientos'
      AND constraint_name = 'chk_movimientos_monto_nonnegative'
);
SET @constraint_ddl = IF(
    @constraint_exists = 0,
    'ALTER TABLE movimientos ADD CONSTRAINT chk_movimientos_monto_nonnegative CHECK (monto >= 0)',
    'SELECT 1'
);
PREPARE add_check FROM @constraint_ddl;
EXECUTE add_check;
DEALLOCATE PREPARE add_check;
