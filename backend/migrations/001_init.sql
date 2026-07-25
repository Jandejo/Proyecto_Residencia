DROP TABLE IF EXISTS adquisicion_herramientas CASCADE;
DROP TABLE IF EXISTS adquisiciones CASCADE;
DROP TABLE IF EXISTS inventario_ajustes CASCADE;
DROP TABLE IF EXISTS asignacion_herramientas CASCADE;
DROP TABLE IF EXISTS asignaciones CASCADE;
DROP TABLE IF EXISTS herramientas CASCADE;
DROP TABLE IF EXISTS catalogo_categorias CASCADE;
DROP TABLE IF EXISTS catalogo_tipos CASCADE;
DROP TABLE IF EXISTS catalogo_marcas CASCADE;
DROP TABLE IF EXISTS catalogo_ubicaciones CASCADE;
DROP TABLE IF EXISTS usuarios CASCADE;
DROP TABLE IF EXISTS zonas CASCADE;
DROP TABLE IF EXISTS plantillas CASCADE;
DROP TABLE IF EXISTS folios_reportes CASCADE;

CREATE TABLE zonas (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(100) UNIQUE NOT NULL
);

CREATE TABLE usuarios (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE,
  password VARCHAR(255),
  rol VARCHAR(20) NOT NULL CHECK (rol IN ('admin','jefe','trabajador')),
  puesto VARCHAR(100),
  herramientas_orden_alfabetico BOOLEAN NOT NULL DEFAULT TRUE,
  zona_id INT REFERENCES zonas(id),
  jefe_id INT,
  CONSTRAINT fk_jefe
    FOREIGN KEY (jefe_id)
    REFERENCES usuarios(id)
    ON DELETE SET NULL
);

CREATE TABLE catalogo_categorias (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  nombre_normalizado VARCHAR(120) UNIQUE NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE catalogo_tipos (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  nombre_normalizado VARCHAR(120) UNIQUE NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE catalogo_marcas (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  nombre_normalizado VARCHAR(120) UNIQUE NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE catalogo_ubicaciones (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  nombre_normalizado VARCHAR(170) UNIQUE NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE herramientas (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  cantidad_total INT NOT NULL,
  cantidad_disponible INT NOT NULL,
  descripcion TEXT,
  categoria_id INT REFERENCES catalogo_categorias(id),
  tipo_id INT REFERENCES catalogo_tipos(id),
  marca_id INT REFERENCES catalogo_marcas(id),
  ubicacion_id INT REFERENCES catalogo_ubicaciones(id),
  marca VARCHAR(100) DEFAULT '',
  unidad VARCHAR(50) DEFAULT 'pieza',
  categoria VARCHAR(100) DEFAULT '',
  tipo VARCHAR(100) DEFAULT '',
  ubicacion VARCHAR(150) DEFAULT '',
  imagen_url TEXT,
  CONSTRAINT herramientas_cantidad_total_no_negativa CHECK (cantidad_total >= 0),
  CONSTRAINT herramientas_cantidad_disponible_no_negativa CHECK (cantidad_disponible >= 0),
  CONSTRAINT herramientas_disponible_no_mayor_total CHECK (cantidad_disponible <= cantidad_total)
);

CREATE TABLE asignaciones (
  id SERIAL PRIMARY KEY,
  trabajador_id INT REFERENCES usuarios(id),
  jefe_id INT REFERENCES usuarios(id),
  fecha TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  estado VARCHAR(30) DEFAULT 'activo',
  reporte_pdf TEXT,
  nota TEXT,
  folio INT,
  anio INT
);

CREATE TABLE asignacion_herramientas (
  id SERIAL PRIMARY KEY,
  asignacion_id INT REFERENCES asignaciones(id) ON DELETE CASCADE,
  herramienta_id INT REFERENCES herramientas(id),
  cantidad INT NOT NULL DEFAULT 1,
  cantidad_recibida INT NOT NULL DEFAULT 0,
  incidencia TEXT
);

CREATE TABLE plantillas (
  id SERIAL PRIMARY KEY,
  ruta TEXT NOT NULL
);

CREATE TABLE folios_reportes (
  anio INT PRIMARY KEY,
  ultimo_folio INT NOT NULL
);
