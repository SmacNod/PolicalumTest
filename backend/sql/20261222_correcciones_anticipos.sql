-- Aplicar después de 20261221_anticipos_fiscales.sql.
BEGIN;

ALTER TABLE documentos_fiscales ADD COLUMN IF NOT EXISTS documento_origen_id uuid REFERENCES documentos_fiscales(id);
ALTER TABLE documentos_fiscales DROP CONSTRAINT IF EXISTS chk_nota_origen_venta;
ALTER TABLE documentos_fiscales ADD CONSTRAINT chk_nota_origen_venta CHECK (
    documento_origen_id IS NULL OR (tipo = 'NOTA_CREDITO' AND venta_id IS NOT NULL AND pago_anticipo_id IS NULL)
);

DROP INDEX IF EXISTS uk_nota_fiscal_devolucion;
DROP INDEX IF EXISTS uk_nota_fiscal_anulacion;
CREATE UNIQUE INDEX IF NOT EXISTS uk_nota_fiscal_devolucion
    ON documentos_fiscales (ambiente, devolucion_id) WHERE devolucion_id IS NOT NULL AND documento_origen_id IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uk_nota_fiscal_anulacion
    ON documentos_fiscales (ambiente, venta_id)
    WHERE tipo = 'NOTA_CREDITO' AND devolucion_id IS NULL AND documento_origen_id IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uk_nota_anticipo_devolucion_origen
    ON documentos_fiscales (ambiente, devolucion_id, documento_origen_id)
    WHERE devolucion_id IS NOT NULL AND documento_origen_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uk_nota_anticipo_anulacion_origen
    ON documentos_fiscales (ambiente, venta_id, documento_origen_id)
    WHERE tipo = 'NOTA_CREDITO' AND devolucion_id IS NULL AND documento_origen_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_notas_fiscales_origen ON documentos_fiscales (documento_origen_id);

COMMIT;
