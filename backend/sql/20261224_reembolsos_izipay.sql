BEGIN;
CREATE TABLE IF NOT EXISTS reembolsos_izipay (
    id UUID PRIMARY KEY,
    pago_id UUID NOT NULL REFERENCES pagos_pedido_web(id),
    monto NUMERIC(12,2) NOT NULL CHECK (monto > 0),
    motivo VARCHAR(500) NOT NULL,
    estado VARCHAR(20) NOT NULL CHECK (estado IN ('INCIERTO','REGISTRADO','AUTORIZADO','RECHAZADO')),
    transaction_id VARCHAR(40) NOT NULL UNIQUE,
    refund_id VARCHAR(100) UNIQUE,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS uk_reembolso_izipay_activo ON reembolsos_izipay(pago_id) WHERE estado <> 'RECHAZADO';
COMMIT;
