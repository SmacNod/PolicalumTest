BEGIN;
ALTER TABLE documentos_fiscales DROP CONSTRAINT IF EXISTS documentos_fiscales_tipo_check;
ALTER TABLE documentos_fiscales ADD CONSTRAINT documentos_fiscales_tipo_check
    CHECK (tipo IN ('FACTURA','BOLETA','NOTA_CREDITO','NOTA_DEBITO','GUIA_REMISION','BAJA_BOLETA','BAJA_FACTURA'));
ALTER TABLE documentos_fiscales DROP CONSTRAINT IF EXISTS chk_nota_origen_venta;
ALTER TABLE documentos_fiscales ADD CONSTRAINT chk_nota_origen_venta CHECK (
    documento_origen_id IS NULL OR (tipo IN ('NOTA_CREDITO','NOTA_DEBITO') AND venta_id IS NOT NULL AND pago_anticipo_id IS NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS uk_nota_debito_cargo ON documentos_fiscales (ambiente, venta_id) WHERE tipo = 'NOTA_DEBITO';
COMMIT;
