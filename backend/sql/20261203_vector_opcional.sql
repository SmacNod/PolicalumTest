-- Aplicar solo donde pgvector esté instalado.
CREATE EXTENSION IF NOT EXISTS vector;
ALTER TABLE ia_fragmento ADD COLUMN IF NOT EXISTS embedding vector,
 ADD COLUMN IF NOT EXISTS modelo varchar(100);
