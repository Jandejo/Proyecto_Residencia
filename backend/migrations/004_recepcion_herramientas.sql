ALTER TABLE asignacion_herramientas
  ADD COLUMN IF NOT EXISTS cantidad_recibida INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS incidencia TEXT;
