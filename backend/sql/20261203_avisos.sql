ALTER TABLE notificaciones ADD COLUMN IF NOT EXISTS sede_id uuid;
CREATE TABLE IF NOT EXISTS lecturas_aviso (
 id uuid PRIMARY KEY, aviso_id uuid NOT NULL REFERENCES notificaciones(id) ON DELETE CASCADE,
 usuario_id uuid NOT NULL REFERENCES users(id), leida_at timestamp NOT NULL, archivada boolean NOT NULL,
 UNIQUE(aviso_id,usuario_id)
);
