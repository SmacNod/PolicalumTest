-- Sin relleno retrospectivo. Las equivalencias desconocidas conservan NULL.
ALTER TABLE detalle_compra ADD COLUMN IF NOT EXISTS factor_historico numeric(5,4),
    ADD COLUMN IF NOT EXISTS presentacion_historica varchar(50);
ALTER TABLE detalle_venta ADD COLUMN IF NOT EXISTS factor_historico numeric(5,4),
    ADD COLUMN IF NOT EXISTS presentacion_historica varchar(50);
ALTER TABLE kardex_movimientos ADD COLUMN IF NOT EXISTS factor_historico numeric(5,4),
    ADD COLUMN IF NOT EXISTS presentacion_historica varchar(50);
ALTER TABLE kardex_movimientos ADD COLUMN IF NOT EXISTS detalle_origen_id uuid,
    ADD COLUMN IF NOT EXISTS fraccion_historica_id uuid, ADD COLUMN IF NOT EXISTS cantidad_comercial numeric(12,4);
