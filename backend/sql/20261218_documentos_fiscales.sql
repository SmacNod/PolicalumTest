-- Registro fiscal independiente. Aplicar antes de habilitar un proveedor real.
BEGIN;

CREATE TABLE IF NOT EXISTS documentos_fiscales (
    id uuid PRIMARY KEY,
    venta_id uuid NOT NULL UNIQUE REFERENCES ventas(id),
    sede_id uuid NOT NULL REFERENCES sedes(id),
    creado_por uuid NOT NULL REFERENCES users(id),
    emisor_ruc varchar(11) NOT NULL,
    tipo varchar(10) NOT NULL CHECK (tipo IN ('FACTURA', 'BOLETA')),
    proveedor text NOT NULL,
    id_externo text,
    serie text,
    correlativo text,
    fecha_emision date,
    monto numeric(12, 2) NOT NULL,
    datos jsonb NOT NULL,
    estado varchar(30) NOT NULL CHECK (estado IN ('INCIERTO', 'ACEPTADO', 'CON_OBSERVACION', 'RECHAZADO')),
    codigo_resultado text,
    mensaje text NOT NULL,
    creado_en timestamptz NOT NULL DEFAULT now(),
    actualizado_en timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT uk_documento_fiscal_numero UNIQUE (emisor_ruc, tipo, serie, correlativo),
    CONSTRAINT uk_documento_fiscal_externo UNIQUE (proveedor, emisor_ruc, id_externo)
);

CREATE INDEX IF NOT EXISTS idx_documentos_fiscales_sede_fecha
    ON documentos_fiscales (sede_id, creado_en DESC);

CREATE TABLE IF NOT EXISTS evidencias_fiscales (
    documento_id uuid NOT NULL REFERENCES documentos_fiscales(id),
    formato varchar(3) NOT NULL CHECK (formato IN ('pdf', 'xml', 'cdr')),
    nombre text NOT NULL,
    tipo_contenido text NOT NULL,
    contenido bytea NOT NULL,
    creado_en timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (documento_id, formato)
);

COMMIT;
