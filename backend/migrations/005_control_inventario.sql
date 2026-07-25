ALTER TABLE inventario_ajustes
  ADD COLUMN IF NOT EXISTS tipo VARCHAR(40) NOT NULL DEFAULT 'ajuste_manual',
  ADD COLUMN IF NOT EXISTS comprobante_url TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'herramientas_cantidad_total_no_negativa'
  ) THEN
    ALTER TABLE herramientas
      ADD CONSTRAINT herramientas_cantidad_total_no_negativa
      CHECK (cantidad_total >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'herramientas_cantidad_disponible_no_negativa'
  ) THEN
    ALTER TABLE herramientas
      ADD CONSTRAINT herramientas_cantidad_disponible_no_negativa
      CHECK (cantidad_disponible >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'herramientas_disponible_no_mayor_total'
  ) THEN
    ALTER TABLE herramientas
      ADD CONSTRAINT herramientas_disponible_no_mayor_total
      CHECK (cantidad_disponible <= cantidad_total);
  END IF;
END
$$;
