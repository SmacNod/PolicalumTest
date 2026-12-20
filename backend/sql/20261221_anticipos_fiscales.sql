-- Aplicar después de 20261220_adelantos_preforma.sql.
BEGIN;

ALTER TABLE documentos_fiscales ALTER COLUMN venta_id DROP NOT NULL;
ALTER TABLE documentos_fiscales ADD COLUMN IF NOT EXISTS pago_anticipo_id uuid REFERENCES pagos_venta(id);
ALTER TABLE documentos_fiscales DROP CONSTRAINT IF EXISTS chk_documento_fiscal_origen;
ALTER TABLE documentos_fiscales ADD CONSTRAINT chk_documento_fiscal_origen
    CHECK ((venta_id IS NOT NULL AND pago_anticipo_id IS NULL)
        OR (venta_id IS NULL AND pago_anticipo_id IS NOT NULL
            AND tipo IN ('FACTURA','BOLETA','NOTA_CREDITO')));

CREATE UNIQUE INDEX IF NOT EXISTS uk_documento_fiscal_anticipo
    ON documentos_fiscales (ambiente, pago_anticipo_id) WHERE tipo IN ('FACTURA','BOLETA') AND pago_anticipo_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uk_nota_fiscal_anticipo
    ON documentos_fiscales (ambiente, pago_anticipo_id) WHERE tipo = 'NOTA_CREDITO' AND pago_anticipo_id IS NOT NULL;

COMMIT;
