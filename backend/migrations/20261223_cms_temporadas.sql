CREATE TABLE IF NOT EXISTS cms_temporadas_revisiones (
    id BIGSERIAL PRIMARY KEY,
    tipo VARCHAR(20) NOT NULL,
    clave VARCHAR(40),
    contenido TEXT NOT NULL,
    autor VARCHAR(150) NOT NULL,
    creado TIMESTAMPTZ NOT NULL
);
ALTER TABLE cms_temporadas_revisiones ADD COLUMN IF NOT EXISTS clave VARCHAR(40);
CREATE UNIQUE INDEX IF NOT EXISTS uk_cms_temporadas_clave ON cms_temporadas_revisiones(clave);
CREATE INDEX IF NOT EXISTS idx_cms_temporadas_tipo_version
    ON cms_temporadas_revisiones(tipo, id DESC);
