ALTER TABLE pagos_pedido_web ADD COLUMN IF NOT EXISTS confirmado_at TIMESTAMP;
ALTER TABLE detalle_venta ADD COLUMN IF NOT EXISTS detalle_pedido_web_id UUID;
CREATE UNIQUE INDEX IF NOT EXISTS idx_detalle_venta_pedido_web ON detalle_venta(detalle_pedido_web_id);
