CREATE TABLE IF NOT EXISTS ia_documento (
 id uuid PRIMARY KEY, titulo varchar(160) NOT NULL, version integer NOT NULL CHECK(version>0),
 sede_id uuid REFERENCES sedes(id), trabajadores boolean NOT NULL DEFAULT false,
 desde date NOT NULL, hasta date, autor uuid NOT NULL REFERENCES users(id),
 aprobado_por uuid REFERENCES users(id), aprobado_en timestamptz, retirado boolean NOT NULL DEFAULT false,
 UNIQUE(titulo, version), CHECK(hasta IS NULL OR hasta>=desde)
);
CREATE TABLE IF NOT EXISTS ia_fragmento (
 id uuid PRIMARY KEY, documento uuid NOT NULL REFERENCES ia_documento(id), pagina integer NOT NULL,
 seccion varchar(120) NOT NULL, contenido text NOT NULL,
 indice tsvector GENERATED ALWAYS AS (to_tsvector('spanish',seccion || ' ' || contenido)) STORED
);
CREATE INDEX IF NOT EXISTS ia_fragmento_texto ON ia_fragmento USING gin(indice);
CREATE INDEX IF NOT EXISTS ia_fragmento_documento ON ia_fragmento(documento);
ALTER TABLE ia_documento ADD COLUMN IF NOT EXISTS retirado_por uuid REFERENCES users(id),
 ADD COLUMN IF NOT EXISTS retirado_en timestamptz;
