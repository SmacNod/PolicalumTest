BEGIN;

ALTER TABLE preformas_venta ADD COLUMN IF NOT EXISTS total_adelantado numeric(12,2) NOT NULL DEFAULT 0;
ALTER TABLE preformas_venta ADD COLUMN IF NOT EXISTS tipo_comprobante_adelanto varchar(20);
ALTER TABLE pagos_venta ALTER COLUMN venta_id DROP NOT NULL;
ALTER TABLE pagos_venta ADD COLUMN IF NOT EXISTS preforma_id uuid REFERENCES preformas_venta(id);
ALTER TABLE pagos_venta ADD COLUMN IF NOT EXISTS turno_cobro_id uuid REFERENCES turnos_caja(id);
ALTER TABLE pagos_venta ADD COLUMN IF NOT EXISTS operacion_id uuid;
CREATE UNIQUE INDEX IF NOT EXISTS uq_pagos_venta_operacion ON pagos_venta(operacion_id);
CREATE INDEX IF NOT EXISTS idx_pagos_venta_preforma ON pagos_venta(preforma_id);
CREATE INDEX IF NOT EXISTS idx_pagos_venta_turno_cobro ON pagos_venta(turno_cobro_id);

COMMIT;
