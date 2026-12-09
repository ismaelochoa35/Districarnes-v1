SET @payment_proof_column_exists = (
    SELECT COUNT(*)
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'pedidos'
      AND column_name = 'comprobante_pago'
);

SET @payment_proof_ddl = IF(
    @payment_proof_column_exists = 0,
    'ALTER TABLE pedidos ADD COLUMN comprobante_pago VARCHAR(64) DEFAULT NULL AFTER metodo_pago',
    'SELECT 1'
);
PREPARE add_payment_proof_column FROM @payment_proof_ddl;
EXECUTE add_payment_proof_column;
DEALLOCATE PREPARE add_payment_proof_column;
