UPDATE pedidos
SET estado = 'preparando'
WHERE estado = 'listo';

ALTER TABLE pedidos
  MODIFY COLUMN estado
    ENUM('recibido', 'confirmado', 'preparando', 'entregado', 'cancelado')
    NOT NULL DEFAULT 'recibido';
