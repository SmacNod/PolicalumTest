CREATE TABLE IF NOT EXISTS cms_publicaciones (
    id UUID PRIMARY KEY,
    version BIGINT NOT NULL,
    estado VARCHAR(20) NOT NULL,
    payload TEXT NOT NULL,
    autor VARCHAR(150),
    created_at TIMESTAMP NOT NULL,
    published_at TIMESTAMP,
    revierte_a UUID
);

CREATE UNIQUE INDEX IF NOT EXISTS uk_cms_publicaciones_version
    ON cms_publicaciones(version);

CREATE TABLE IF NOT EXISTS cms_outbox (
    id BIGSERIAL PRIMARY KEY,
    tipo VARCHAR(40) NOT NULL,
    created_at TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cms_outbox_created_at
    ON cms_outbox(created_at);

CREATE TABLE IF NOT EXISTS suscripciones_push_publicas (
    id UUID PRIMARY KEY,
    endpoint VARCHAR(1000) NOT NULL UNIQUE,
    p256dh VARCHAR(300) NOT NULL,
    auth VARCHAR(300) NOT NULL,
    created_at TIMESTAMP NOT NULL,
    activa BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS cuentas_cliente (
    id UUID PRIMARY KEY,
    cliente_id UUID NOT NULL UNIQUE REFERENCES clientes(id),
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(200) NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS sesiones_cliente (
    id UUID PRIMARY KEY,
    cuenta_id UUID NOT NULL REFERENCES cuentas_cliente(id),
    token_hash CHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    revocado BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS pedidos_web (
    id UUID PRIMARY KEY,
    numero VARCHAR(40) NOT NULL UNIQUE,
    cliente_id UUID NOT NULL REFERENCES clientes(id),
    sede_id UUID NOT NULL REFERENCES sedes(id),
    estado_pedido VARCHAR(30) NOT NULL,
    estado_pago VARCHAR(30) NOT NULL,
    estado_inventario VARCHAR(30) NOT NULL,
    estado_despacho VARCHAR(30) NOT NULL,
    estado_comprobante VARCHAR(30) NOT NULL,
    subtotal NUMERIC(12,2) NOT NULL,
    igv NUMERIC(12,2) NOT NULL,
    despacho NUMERIC(12,2) NOT NULL,
    total NUMERIC(12,2) NOT NULL,
    modalidad_entrega VARCHAR(20) NOT NULL,
    direccion_entrega VARCHAR(255),
    distrito VARCHAR(80),
    observaciones TEXT,
    reserva_expira TIMESTAMP,
    created_at TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS detalles_pedido_web (
    id UUID PRIMARY KEY,
    pedido_id UUID NOT NULL REFERENCES pedidos_web(id),
    producto_id UUID NOT NULL,
    fraccion_id UUID,
    producto_nombre VARCHAR(255) NOT NULL,
    fraccion_nombre VARCHAR(100),
    unidad VARCHAR(20) NOT NULL,
    cantidad NUMERIC(12,4) NOT NULL,
    cantidad_stock NUMERIC(12,4) NOT NULL,
    precio_unitario NUMERIC(12,2) NOT NULL,
    subtotal NUMERIC(12,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS reservas_pedido (
    id UUID PRIMARY KEY,
    pedido_id UUID NOT NULL REFERENCES pedidos_web(id),
    stock_id UUID NOT NULL REFERENCES stock(id),
    detalle_id UUID NOT NULL REFERENCES detalles_pedido_web(id),
    cantidad NUMERIC(12,4) NOT NULL,
    estado VARCHAR(20) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reservas_pedido_stock
    ON reservas_pedido(stock_id, estado, expires_at);

CREATE TABLE IF NOT EXISTS pagos_pedido_web (
    id UUID PRIMARY KEY,
    pedido_id UUID NOT NULL REFERENCES pedidos_web(id),
    proveedor VARCHAR(20) NOT NULL,
    transaction_id VARCHAR(40) NOT NULL UNIQUE,
    referencia_proveedor VARCHAR(100),
    monto NUMERIC(12,2) NOT NULL,
    estado VARCHAR(30) NOT NULL,
    payload_raw TEXT,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
);

ALTER TABLE pagos_pedido_web ADD COLUMN IF NOT EXISTS monto_liquidado NUMERIC(12,2);
ALTER TABLE pagos_pedido_web ADD COLUMN IF NOT EXISTS comision NUMERIC(12,2);
ALTER TABLE pagos_pedido_web ADD COLUMN IF NOT EXISTS estado_conciliacion VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE';
ALTER TABLE pagos_pedido_web ADD COLUMN IF NOT EXISTS liquidado_at TIMESTAMP;
ALTER TABLE pagos_pedido_web ADD COLUMN IF NOT EXISTS referencia_liquidacion VARCHAR(100);

CREATE TABLE IF NOT EXISTS producto_cobertura (
    id UUID PRIMARY KEY,
    producto_id UUID NOT NULL UNIQUE REFERENCES productos(id),
    largo_mm INTEGER NOT NULL,
    ancho_mm INTEGER NOT NULL,
    traslape_mm INTEGER NOT NULL,
    merma_porcentaje NUMERIC(5,2) NOT NULL,
    orientaciones VARCHAR(80),
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS eventos_negocio (
    id UUID PRIMARY KEY,
    tipo VARCHAR(80) NOT NULL,
    referencia_id UUID NOT NULL,
    referencia VARCHAR(40),
    version INTEGER NOT NULL,
    sede_id UUID,
    ambito VARCHAR(40) NOT NULL,
    payload TEXT NOT NULL,
    estado VARCHAR(20) NOT NULL,
    intentos INTEGER NOT NULL DEFAULT 0,
    ultimo_error TEXT,
    created_at TIMESTAMP NOT NULL,
    processed_at TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS uk_evento_negocio_version
    ON eventos_negocio(tipo, referencia_id, version);
CREATE INDEX IF NOT EXISTS idx_eventos_negocio_pendientes
    ON eventos_negocio(estado, created_at);

CREATE TABLE IF NOT EXISTS mensajes_whatsapp (
    id UUID PRIMARY KEY,
    evento_id UUID REFERENCES eventos_negocio(id),
    telefono VARCHAR(30) NOT NULL,
    plantilla VARCHAR(80) NOT NULL,
    estado VARCHAR(20) NOT NULL,
    provider_id VARCHAR(150),
    ultimo_error TEXT,
    intentos INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS recuperaciones_cliente (
    id UUID PRIMARY KEY,
    cuenta_id UUID NOT NULL REFERENCES cuentas_cliente(id),
    token_hash CHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    usado BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL
);

ALTER TABLE cms_ajustes ADD COLUMN IF NOT EXISTS hero_imagen VARCHAR(500);
ALTER TABLE cms_ajustes ADD COLUMN IF NOT EXISTS hero_cta_principal VARCHAR(40);
ALTER TABLE cms_ajustes ADD COLUMN IF NOT EXISTS hero_ruta_principal VARCHAR(100);
ALTER TABLE cms_ajustes ADD COLUMN IF NOT EXISTS hero_cta_secundaria VARCHAR(40);
ALTER TABLE cms_ajustes ADD COLUMN IF NOT EXISTS hero_ruta_secundaria VARCHAR(100);
ALTER TABLE cms_ajustes ADD COLUMN IF NOT EXISTS navegacion_json TEXT;
ALTER TABLE cms_ajustes ADD COLUMN IF NOT EXISTS footer_json TEXT;
ALTER TABLE cms_ajustes ADD COLUMN IF NOT EXISTS seo_titulo VARCHAR(160);
ALTER TABLE cms_ajustes ADD COLUMN IF NOT EXISTS seo_descripcion VARCHAR(320);
ALTER TABLE cms_ajustes ADD COLUMN IF NOT EXISTS seo_imagen VARCHAR(500);
