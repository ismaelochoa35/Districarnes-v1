SET @store_banner_column_exists = (
    SELECT COUNT(*)
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'tiendas'
      AND column_name = 'banner_url'
);

SET @store_banner_ddl = IF(
    @store_banner_column_exists = 0,
    'ALTER TABLE tiendas ADD COLUMN banner_url VARCHAR(500) DEFAULT NULL AFTER logo_url',
    'SELECT 1'
);
PREPARE add_store_banner_column FROM @store_banner_ddl;
EXECUTE add_store_banner_column;
DEALLOCATE PREPARE add_store_banner_column;
