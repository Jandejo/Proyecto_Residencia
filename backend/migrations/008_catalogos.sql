CREATE TABLE IF NOT EXISTS catalogo_categorias (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  nombre_normalizado VARCHAR(120) UNIQUE NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS catalogo_tipos (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  nombre_normalizado VARCHAR(120) UNIQUE NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS catalogo_marcas (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  nombre_normalizado VARCHAR(120) UNIQUE NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS catalogo_ubicaciones (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  nombre_normalizado VARCHAR(170) UNIQUE NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE herramientas
  ADD COLUMN IF NOT EXISTS categoria_id INT REFERENCES catalogo_categorias(id),
  ADD COLUMN IF NOT EXISTS tipo_id INT REFERENCES catalogo_tipos(id),
  ADD COLUMN IF NOT EXISTS marca_id INT REFERENCES catalogo_marcas(id),
  ADD COLUMN IF NOT EXISTS ubicacion_id INT REFERENCES catalogo_ubicaciones(id);

ALTER TABLE adquisicion_herramientas
  ADD COLUMN IF NOT EXISTS categoria_id INT REFERENCES catalogo_categorias(id),
  ADD COLUMN IF NOT EXISTS tipo_id INT REFERENCES catalogo_tipos(id),
  ADD COLUMN IF NOT EXISTS marca_id INT REFERENCES catalogo_marcas(id),
  ADD COLUMN IF NOT EXISTS ubicacion_id INT REFERENCES catalogo_ubicaciones(id),
  ADD COLUMN IF NOT EXISTS categoria VARCHAR(100),
  ADD COLUMN IF NOT EXISTS tipo VARCHAR(100),
  ADD COLUMN IF NOT EXISTS ubicacion VARCHAR(150);

INSERT INTO catalogo_categorias (nombre, nombre_normalizado)
SELECT DISTINCT TRIM(categoria), LOWER(REGEXP_REPLACE(TRIM(categoria), '\s+', ' ', 'g'))
FROM herramientas
WHERE NULLIF(TRIM(COALESCE(categoria, '')), '') IS NOT NULL
ON CONFLICT (nombre_normalizado) DO NOTHING;

INSERT INTO catalogo_tipos (nombre, nombre_normalizado)
SELECT DISTINCT TRIM(tipo), LOWER(REGEXP_REPLACE(TRIM(tipo), '\s+', ' ', 'g'))
FROM herramientas
WHERE NULLIF(TRIM(COALESCE(tipo, '')), '') IS NOT NULL
ON CONFLICT (nombre_normalizado) DO NOTHING;

INSERT INTO catalogo_marcas (nombre, nombre_normalizado)
SELECT DISTINCT TRIM(marca), LOWER(REGEXP_REPLACE(TRIM(marca), '\s+', ' ', 'g'))
FROM herramientas
WHERE NULLIF(TRIM(COALESCE(marca, '')), '') IS NOT NULL
ON CONFLICT (nombre_normalizado) DO NOTHING;

INSERT INTO catalogo_ubicaciones (nombre, nombre_normalizado)
SELECT DISTINCT TRIM(ubicacion), LOWER(REGEXP_REPLACE(TRIM(ubicacion), '\s+', ' ', 'g'))
FROM herramientas
WHERE NULLIF(TRIM(COALESCE(ubicacion, '')), '') IS NOT NULL
ON CONFLICT (nombre_normalizado) DO NOTHING;

UPDATE herramientas h
SET categoria_id = c.id
FROM catalogo_categorias c
WHERE h.categoria_id IS NULL
  AND LOWER(REGEXP_REPLACE(TRIM(COALESCE(h.categoria, '')), '\s+', ' ', 'g')) = c.nombre_normalizado;

UPDATE herramientas h
SET tipo_id = c.id
FROM catalogo_tipos c
WHERE h.tipo_id IS NULL
  AND LOWER(REGEXP_REPLACE(TRIM(COALESCE(h.tipo, '')), '\s+', ' ', 'g')) = c.nombre_normalizado;

UPDATE herramientas h
SET marca_id = c.id
FROM catalogo_marcas c
WHERE h.marca_id IS NULL
  AND LOWER(REGEXP_REPLACE(TRIM(COALESCE(h.marca, '')), '\s+', ' ', 'g')) = c.nombre_normalizado;

UPDATE herramientas h
SET ubicacion_id = c.id
FROM catalogo_ubicaciones c
WHERE h.ubicacion_id IS NULL
  AND LOWER(REGEXP_REPLACE(TRIM(COALESCE(h.ubicacion, '')), '\s+', ' ', 'g')) = c.nombre_normalizado;

INSERT INTO catalogo_categorias (nombre, nombre_normalizado)
VALUES
  ('Seguridad', 'seguridad'),
  ('Herramienta electrica', 'herramienta electrica'),
  ('Medicion', 'medicion')
ON CONFLICT (nombre_normalizado) DO NOTHING;

INSERT INTO catalogo_tipos (nombre, nombre_normalizado)
VALUES
  ('Taladro', 'taladro'),
  ('Proteccion personal', 'proteccion personal'),
  ('Instrumento de medicion', 'instrumento de medicion')
ON CONFLICT (nombre_normalizado) DO NOTHING;

INSERT INTO catalogo_marcas (nombre, nombre_normalizado)
VALUES
  ('Bosch', 'bosch'),
  ('Truper', 'truper'),
  ('CFE', 'cfe')
ON CONFLICT (nombre_normalizado) DO NOTHING;

INSERT INTO catalogo_ubicaciones (nombre, nombre_normalizado)
VALUES
  ('Almacen Central', 'almacen central'),
  ('Bodega La Huerta', 'bodega la huerta'),
  ('Camioneta 1', 'camioneta 1')
ON CONFLICT (nombre_normalizado) DO NOTHING;
