ALTER TABLE herramientas
  ADD COLUMN IF NOT EXISTS marca VARCHAR(100) DEFAULT '',
  ADD COLUMN IF NOT EXISTS unidad VARCHAR(50) DEFAULT 'pieza',
  ADD COLUMN IF NOT EXISTS categoria VARCHAR(100) DEFAULT '',
  ADD COLUMN IF NOT EXISTS tipo VARCHAR(100) DEFAULT '',
  ADD COLUMN IF NOT EXISTS ubicacion VARCHAR(150) DEFAULT '',
  ADD COLUMN IF NOT EXISTS imagen_url TEXT;

CREATE TABLE IF NOT EXISTS adquisiciones (
  id SERIAL PRIMARY KEY,
  numero_factura VARCHAR(100) NOT NULL,
  proveedor VARCHAR(150) NOT NULL,
  fecha_compra DATE NOT NULL,
  total_factura NUMERIC(12, 2) DEFAULT 0,
  imagen_factura TEXT,
  observaciones TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS adquisicion_herramientas (
  id SERIAL PRIMARY KEY,
  adquisicion_id INT REFERENCES adquisiciones(id) ON DELETE CASCADE,
  herramienta_id INT REFERENCES herramientas(id),
  nombre VARCHAR(100) NOT NULL,
  marca VARCHAR(100),
  unidad VARCHAR(50),
  cantidad INT NOT NULL CHECK (cantidad > 0),
  precio_unitario NUMERIC(12, 2) DEFAULT 0,
  imagen_url TEXT,
  descripcion TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inventario_ajustes (
  id SERIAL PRIMARY KEY,
  herramienta_id INT REFERENCES herramientas(id),
  cantidad_total_anterior INT NOT NULL,
  cantidad_total_nueva INT NOT NULL,
  cantidad_disponible_anterior INT NOT NULL,
  cantidad_disponible_nueva INT NOT NULL,
  tipo VARCHAR(40) NOT NULL DEFAULT 'ajuste_manual',
  comprobante_url TEXT,
  justificacion TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
