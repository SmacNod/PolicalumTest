ALTER TABLE stock ADD COLUMN IF NOT EXISTS control_piezas boolean;
CREATE TABLE IF NOT EXISTS pieza_formato (
 stock_id uuid PRIMARY KEY REFERENCES stock(id), largo numeric(14,4) NOT NULL CHECK(largo>0),
 ancho numeric(14,4) NOT NULL CHECK(ancho>0), unidad varchar(5) NOT NULL
);
CREATE TABLE IF NOT EXISTS pieza (
 id uuid PRIMARY KEY, stock_id uuid NOT NULL REFERENCES pieza_formato(stock_id), padre uuid REFERENCES pieza(id),
 largo numeric(14,4) NOT NULL CHECK(largo>0), ancho numeric(14,4) NOT NULL CHECK(ancho>0),
 factor numeric(5,4) NOT NULL CHECK(factor>0 AND factor<=1), estado varchar(20) NOT NULL,
 detalle uuid, referencia uuid
);
CREATE INDEX IF NOT EXISTS piezas_ubicacion ON pieza(stock_id,estado,factor);
CREATE TABLE IF NOT EXISTS pieza_evento (
 id uuid PRIMARY KEY, pieza_id uuid NOT NULL REFERENCES pieza(id), operacion uuid NOT NULL,
 movimiento uuid REFERENCES kardex_movimientos(id), autor uuid NOT NULL REFERENCES users(id),
 tipo varchar(30) NOT NULL, fecha timestamptz NOT NULL DEFAULT now(), UNIQUE(pieza_id,operacion)
);
