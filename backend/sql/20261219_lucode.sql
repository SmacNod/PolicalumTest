-- Aplicar después de 20261218_documentos_fiscales.sql.
BEGIN;

ALTER TABLE documentos_fiscales ADD COLUMN IF NOT EXISTS ambiente varchar(15) NOT NULL DEFAULT 'LEGADO';
ALTER TABLE documentos_fiscales ADD COLUMN IF NOT EXISTS anexo varchar(4);
ALTER TABLE documentos_fiscales ADD COLUMN IF NOT EXISTS hash_fiscal text;
ALTER TABLE documentos_fiscales ADD COLUMN IF NOT EXISTS devolucion_id uuid REFERENCES devoluciones(id);
ALTER TABLE documentos_fiscales ADD COLUMN IF NOT EXISTS despacho_id uuid REFERENCES ordenes_despacho(id);
ALTER TABLE documentos_fiscales ALTER COLUMN tipo TYPE varchar(20);
ALTER TABLE documentos_fiscales DROP CONSTRAINT IF EXISTS documentos_fiscales_tipo_check;
ALTER TABLE documentos_fiscales ADD CONSTRAINT documentos_fiscales_tipo_check
    CHECK (tipo IN ('FACTURA','BOLETA','NOTA_CREDITO','GUIA_REMISION'));
ALTER TABLE documentos_fiscales DROP CONSTRAINT IF EXISTS documentos_fiscales_venta_id_key;
ALTER TABLE documentos_fiscales DROP CONSTRAINT IF EXISTS uk_documento_fiscal_numero;
ALTER TABLE documentos_fiscales DROP CONSTRAINT IF EXISTS uk_documento_fiscal_externo;
CREATE UNIQUE INDEX IF NOT EXISTS uk_documento_fiscal_ambiente_venta
    ON documentos_fiscales (ambiente, venta_id) WHERE tipo IN ('FACTURA','BOLETA');
CREATE UNIQUE INDEX IF NOT EXISTS uk_nota_fiscal_devolucion
    ON documentos_fiscales (ambiente, devolucion_id) WHERE devolucion_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uk_nota_fiscal_anulacion
    ON documentos_fiscales (ambiente, venta_id) WHERE tipo = 'NOTA_CREDITO' AND devolucion_id IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uk_guia_fiscal_despacho
    ON documentos_fiscales (ambiente, despacho_id) WHERE despacho_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uk_documento_fiscal_ambiente_numero
    ON documentos_fiscales (ambiente, emisor_ruc, tipo, serie, correlativo);
CREATE UNIQUE INDEX IF NOT EXISTS uk_documento_fiscal_ambiente_externo
    ON documentos_fiscales (ambiente, proveedor, emisor_ruc, id_externo);
CREATE INDEX IF NOT EXISTS idx_documentos_fiscales_ambiente_sede
    ON documentos_fiscales (ambiente, sede_id, creado_en DESC);

CREATE TABLE IF NOT EXISTS correlativos_fiscales (
    ambiente varchar(15) NOT NULL,
    emisor_ruc varchar(11) NOT NULL,
    tipo varchar(20) NOT NULL,
    serie varchar(4) NOT NULL,
    sede_id uuid NOT NULL REFERENCES sedes(id),
    ultimo_correlativo bigint NOT NULL CHECK (ultimo_correlativo BETWEEN 0 AND 99999999),
    PRIMARY KEY (ambiente, emisor_ruc, tipo, serie)
);

COMMIT;
