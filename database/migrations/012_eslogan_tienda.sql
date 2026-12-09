SET @store_slogan_column_exists = (
    SELECT COUNT(*)
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'tiendas'
      AND column_name = 'eslogan'
);

SET @store_slogan_ddl = IF(
    @store_slogan_column_exists = 0,
    'ALTER TABLE tiendas ADD COLUMN eslogan VARCHAR(160) DEFAULT NULL AFTER slug',
    'SELECT 1'
);
PREPARE add_store_slogan_column FROM @store_slogan_ddl;
EXECUTE add_store_slogan_column;
DEALLOCATE PREPARE add_store_slogan_column;
