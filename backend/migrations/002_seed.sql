-- ===============================
-- INSERTAR ZONAS
-- ===============================

INSERT INTO zonas (nombre)
VALUES
('Manzanillo'),
('La Huerta'),
('Salagua'),
('Cihuatlán');


-- ===============================
-- INSERTAR USUARIOS (ADMIN Y JEFE)
-- ===============================

INSERT INTO usuarios (nombre, email, password, rol, puesto, zona_id)
VALUES
(
'Administrador',
'admin@cfe.com',
'1234',
'admin',
'Administrador del sistema',
NULL
),
(
'Jefe CFE',
'jefe@cfe.com',
'1234',
'jefe',
'Supervisor de cuadrilla',
(SELECT id FROM zonas WHERE nombre = 'La Huerta')
);


-- ===============================
-- INSERTAR NUEVO JEFE (EDY)
-- ===============================

INSERT INTO usuarios (nombre, email, password, rol, puesto, zona_id)
VALUES
(
'Edy Santillán Guerrero',
'edy@cfe.com',
'1234',
'jefe',
'Supervisor de cuadrilla',
(SELECT id FROM zonas WHERE nombre = 'La Huerta')
);


-- ===============================
-- INSERTAR TRABAJADORES DE EDY
-- ===============================

INSERT INTO usuarios (nombre, rol, puesto, zona_id, jefe_id)
VALUES
(
'Nicolás Athanasopoulos',
'trabajador',
'Liniero',
(SELECT id FROM zonas WHERE nombre = 'La Huerta'),
(SELECT id FROM usuarios WHERE email = 'edy@cfe.com')
),
(
'Alvaro Guzmán',
'trabajador',
'Ayudante',
(SELECT id FROM zonas WHERE nombre = 'La Huerta'),
(SELECT id FROM usuarios WHERE email = 'edy@cfe.com')
),
(
'Ubaldo',
'trabajador',
'Ayudante',
(SELECT id FROM zonas WHERE nombre = 'La Huerta'),
(SELECT id FROM usuarios WHERE email = 'edy@cfe.com')
);

-- ===============================
-- INSERTAR TRABAJADORES
-- TODOS EN LA MISMA ZONA DEL JEFE
-- ===============================

INSERT INTO usuarios (nombre, rol, puesto, zona_id, jefe_id)
VALUES
(
'Juan Mata',
'trabajador',
'Liniero',
(SELECT id FROM zonas WHERE nombre = 'La Huerta'),
(SELECT id FROM usuarios WHERE email = 'jefe@cfe.com')
),
(
'Luis Gómez',
'trabajador',
'Ayudante',
(SELECT id FROM zonas WHERE nombre = 'La Huerta'),
(SELECT id FROM usuarios WHERE email = 'jefe@cfe.com')
);


-- ===============================
-- INSERTAR HERRAMIENTAS
-- ===============================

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
('CFE', 'cfe')
ON CONFLICT (nombre_normalizado) DO NOTHING;

INSERT INTO catalogo_ubicaciones (nombre, nombre_normalizado)
VALUES
('Almacen Central', 'almacen central')
ON CONFLICT (nombre_normalizado) DO NOTHING;

INSERT INTO herramientas (nombre, cantidad_total, cantidad_disponible, descripcion)
VALUES
('Taladro', 10, 10, 'Taladro eléctrico industrial'),
('Casco', 30, 30, 'Casco de seguridad'),
('Guantes', 50, 50, 'Guantes aislantes'),
('Multímetro', 5, 5, 'Multímetro digital profesional');

UPDATE herramientas
SET categoria_id = (SELECT id FROM catalogo_categorias WHERE nombre_normalizado = 'herramienta electrica'),
    tipo_id = (SELECT id FROM catalogo_tipos WHERE nombre_normalizado = 'taladro'),
    marca_id = (SELECT id FROM catalogo_marcas WHERE nombre_normalizado = 'cfe'),
    ubicacion_id = (SELECT id FROM catalogo_ubicaciones WHERE nombre_normalizado = 'almacen central'),
    categoria = 'Herramienta electrica',
    tipo = 'Taladro',
    marca = 'CFE',
    ubicacion = 'Almacen Central'
WHERE nombre = 'Taladro';

UPDATE herramientas
SET categoria_id = (SELECT id FROM catalogo_categorias WHERE nombre_normalizado = 'seguridad'),
    tipo_id = (SELECT id FROM catalogo_tipos WHERE nombre_normalizado = 'proteccion personal'),
    marca_id = (SELECT id FROM catalogo_marcas WHERE nombre_normalizado = 'cfe'),
    ubicacion_id = (SELECT id FROM catalogo_ubicaciones WHERE nombre_normalizado = 'almacen central'),
    categoria = 'Seguridad',
    tipo = 'Proteccion personal',
    marca = 'CFE',
    ubicacion = 'Almacen Central'
WHERE nombre IN ('Casco', 'Guantes');

UPDATE herramientas
SET categoria_id = (SELECT id FROM catalogo_categorias WHERE nombre_normalizado = 'medicion'),
    tipo_id = (SELECT id FROM catalogo_tipos WHERE nombre_normalizado = 'instrumento de medicion'),
    marca_id = (SELECT id FROM catalogo_marcas WHERE nombre_normalizado = 'cfe'),
    ubicacion_id = (SELECT id FROM catalogo_ubicaciones WHERE nombre_normalizado = 'almacen central'),
    categoria = 'Medicion',
    tipo = 'Instrumento de medicion',
    marca = 'CFE',
    ubicacion = 'Almacen Central'
WHERE nombre LIKE 'Mult%metro';

-- ===============================
-- CONSULTA PARA VER TRABAJADORES Y SU JEFE
-- ===============================

SELECT 
  t.id,
  t.nombre AS trabajador,
  t.puesto,
  z.nombre AS zona,
  j.nombre AS jefe
FROM usuarios t
LEFT JOIN usuarios j ON t.jefe_id = j.id
LEFT JOIN zonas z ON t.zona_id = z.id
WHERE t.rol = 'trabajador';


-- ===============================
-- CONSULTA PARA VER HERRAMIENTAS
-- ===============================

SELECT 
  nombre,
  cantidad_total,
  cantidad_disponible,
  (cantidad_total - cantidad_disponible) AS prestadas,
  CASE
    WHEN cantidad_disponible = 0 THEN 'agotado'
    WHEN cantidad_disponible < cantidad_total THEN 'prestado'
    ELSE 'disponible'
  END AS estado
FROM herramientas;


-- ===============================
-- CONSULTA PARA VER USUARIOS
-- ===============================

SELECT 
  u.id,
  u.nombre,
  u.email,
  u.rol,
  u.puesto,
  CASE
    WHEN u.rol = 'admin' THEN 'TODAS LAS ZONAS'
    ELSE z.nombre
  END AS zona,
  j.nombre AS jefe
FROM usuarios u
LEFT JOIN zonas z ON u.zona_id = z.id
LEFT JOIN usuarios j ON u.jefe_id = j.id
ORDER BY u.nombre;
