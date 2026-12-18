-- Aplicar exclusivamente a la base aislada del piloto.
BEGIN;

CREATE TABLE IF NOT EXISTS facturacion_piloto (
    id uuid PRIMARY KEY,
    venta_id uuid NOT NULL UNIQUE REFERENCES ventas(id),
    sede_id uuid NOT NULL REFERENCES sedes(id),
    creado_por uuid NOT NULL REFERENCES users(id),
    emisor_ruc varchar(11) NOT NULL,
    emisor_nombre varchar(200) NOT NULL,
    tipo varchar(10) NOT NULL CHECK (tipo IN ('FACTURA', 'BOLETA')),
    referencia varchar(50) NOT NULL,
    monto numeric(12, 2) NOT NULL,
    datos text NOT NULL,
    escenario varchar(30) NOT NULL CHECK (escenario IN ('ACEPTACION', 'OBSERVACION', 'RECHAZO', 'RESPUESTA_PERDIDA')),
    estado varchar(30) NOT NULL CHECK (estado IN ('INCIERTO', 'ACEPTADO', 'CON_OBSERVACION', 'RECHAZADO')),
    mensaje text NOT NULL,
    creado_en timestamptz NOT NULL DEFAULT now(),
    actualizado_en timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_facturacion_piloto_sede_fecha
    ON facturacion_piloto (sede_id, creado_en DESC);

COMMIT;
