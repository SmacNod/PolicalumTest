BEGIN;
ALTER TABLE documentos_fiscales DROP CONSTRAINT IF EXISTS documentos_fiscales_tipo_check;
ALTER TABLE documentos_fiscales ADD CONSTRAINT documentos_fiscales_tipo_check
    CHECK (tipo IN ('FACTURA','BOLETA','NOTA_CREDITO','GUIA_REMISION','BAJA_BOLETA','BAJA_FACTURA'));
CREATE UNIQUE INDEX IF NOT EXISTS uk_baja_fiscal_factura ON documentos_fiscales (ambiente, venta_id) WHERE tipo = 'BAJA_FACTURA';
COMMIT;
