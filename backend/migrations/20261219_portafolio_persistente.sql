CREATE TABLE IF NOT EXISTS proyectos_portafolio (
    id UUID PRIMARY KEY,
    titulo VARCHAR(160) NOT NULL,
    descripcion VARCHAR(800) NOT NULL,
    imagen_url VARCHAR(500),
    video_url VARCHAR(500),
    hls_url VARCHAR(500),
    dash_url VARCHAR(500),
    orden INTEGER NOT NULL DEFAULT 0,
    publicado BOOLEAN NOT NULL DEFAULT FALSE,
    cliente VARCHAR(160),
    lugar VARCHAR(80),
    anio VARCHAR(4),
    servicio VARCHAR(60),
    referencia VARCHAR(160),
    etiquetas_json TEXT,
    imagenes_json TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_proyectos_portafolio_publicado_orden
    ON proyectos_portafolio(publicado, orden, titulo);

ALTER TABLE proyectos_portafolio ADD COLUMN IF NOT EXISTS imagen_url VARCHAR(500);
ALTER TABLE proyectos_portafolio ADD COLUMN IF NOT EXISTS video_url VARCHAR(500);
ALTER TABLE proyectos_portafolio ADD COLUMN IF NOT EXISTS hls_url VARCHAR(500);
ALTER TABLE proyectos_portafolio ADD COLUMN IF NOT EXISTS dash_url VARCHAR(500);
ALTER TABLE proyectos_portafolio ADD COLUMN IF NOT EXISTS cliente VARCHAR(160);
ALTER TABLE proyectos_portafolio ADD COLUMN IF NOT EXISTS lugar VARCHAR(80);
ALTER TABLE proyectos_portafolio ADD COLUMN IF NOT EXISTS anio VARCHAR(4);
ALTER TABLE proyectos_portafolio ADD COLUMN IF NOT EXISTS servicio VARCHAR(60);
ALTER TABLE proyectos_portafolio ADD COLUMN IF NOT EXISTS referencia VARCHAR(160);
ALTER TABLE proyectos_portafolio ADD COLUMN IF NOT EXISTS etiquetas_json TEXT;
ALTER TABLE proyectos_portafolio ADD COLUMN IF NOT EXISTS imagenes_json TEXT;
ALTER TABLE proyectos_portafolio ADD COLUMN IF NOT EXISTS created_at TIMESTAMP;

UPDATE proyectos_portafolio
SET created_at = CURRENT_TIMESTAMP
WHERE created_at IS NULL;
