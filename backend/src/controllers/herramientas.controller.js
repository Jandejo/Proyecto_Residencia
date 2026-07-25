import { pool } from "../config/db.js";

export const getHerramientas = async (req, res) => {
  try {
    const { usuario_id } = req.query;
    let ordenarAlfabetico = true;

    if (usuario_id) {
      const preferencias = await pool.query(
        `SELECT COALESCE(herramientas_orden_alfabetico, true) AS herramientas_orden_alfabetico
         FROM usuarios
         WHERE id=$1`,
        [usuario_id]
      );

      if (preferencias.rowCount > 0) {
        ordenarAlfabetico = preferencias.rows[0].herramientas_orden_alfabetico;
      }
    }

    const orderBy = ordenarAlfabetico
      ? "ORDER BY LOWER(nombre) ASC, id ASC"
      : "ORDER BY id ASC";

    const result = await pool.query(`
      WITH herramientas_estado AS (
        SELECT
          h.*,
          EXISTS (
            SELECT 1
            FROM asignacion_herramientas ah
            WHERE ah.herramienta_id = h.id
              AND NULLIF(TRIM(COALESCE(ah.incidencia, '')), '') IS NOT NULL
          ) AS con_incidencia
        FROM herramientas h
      )
      SELECT 
        id,
        nombre,
        cantidad_total,
        cantidad_disponible,
        marca,
        unidad,
        categoria,
        tipo,
        ubicacion,
        imagen_url,
        descripcion,
        (cantidad_total - cantidad_disponible) AS prestadas,
        con_incidencia,
        CASE
          WHEN con_incidencia THEN 'incidencia'
          WHEN cantidad_disponible = 0 THEN 'agotado'
          WHEN cantidad_disponible < cantidad_total THEN 'prestado'
          ELSE 'disponible'
        END AS estado
      FROM herramientas_estado
      ${orderBy}
    `);

    res.json(result.rows);

  } catch (error) {
    console.error("Error getHerramientas:", error);
    res.status(500).json({ error: "Error al obtener herramientas" });
  }
};

export const createHerramienta = async (req, res) => {
  try {

    const {
      nombre,
      cantidad_total,
      descripcion,
      marca,
      unidad,
      categoria,
      tipo,
      ubicacion,
      imagen_url,
      justificacion,
      comprobante_url
    } = req.body;

    if (!nombre || cantidad_total == null) {
      return res.status(400).json({
        error: "Nombre y cantidad_total son obligatorios"
      });
    }

    const cantidadTotalInicial = Number(cantidad_total);

    if (!Number.isInteger(cantidadTotalInicial) || cantidadTotalInicial < 0) {
      return res.status(400).json({
        error: "La cantidad total debe ser un numero entero no negativo"
      });
    }

    if (
      cantidadTotalInicial > 0 &&
      (!String(justificacion || "").trim() || !String(comprobante_url || "").trim())
    ) {
      return res.status(400).json({
        error: "Toda alta manual con inventario requiere justificacion y comprobante"
      });
    }

    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const result = await client.query(
      `INSERT INTO herramientas 
      (nombre, cantidad_total, cantidad_disponible, descripcion, marca, unidad, categoria, tipo, ubicacion, imagen_url)
      VALUES ($1,$2,$2,$3,$4,$5,$6,$7,$8,$9)
      RETURNING *`,
      [
        nombre,
        cantidadTotalInicial,
        descripcion || "",
        marca || "",
        unidad || "pieza",
        String(categoria || "").trim(),
        String(tipo || "").trim(),
        String(ubicacion || "").trim(),
        imagen_url || null
      ]
      );

      if (cantidadTotalInicial > 0) {
        await client.query(
          `INSERT INTO inventario_ajustes
           (herramienta_id, cantidad_total_anterior, cantidad_total_nueva,
            cantidad_disponible_anterior, cantidad_disponible_nueva,
            tipo, comprobante_url, justificacion)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [
            result.rows[0].id,
            0,
            cantidadTotalInicial,
            0,
            cantidadTotalInicial,
            "alta_manual",
            String(comprobante_url || "").trim(),
            String(justificacion || "").trim()
          ]
        );
      }

      await client.query("COMMIT");

      res.status(201).json(result.rows[0]);

    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

  } catch (error) {
    console.error("Error createHerramienta:", error);
    res.status(500).json({ error: "Error al crear herramienta" });
  }
};

export const updateHerramienta = async (req, res) => {
  const client = await pool.connect();

  try {

    const { id } = req.params;
    const {
      nombre,
      cantidad_total,
      descripcion,
      marca,
      unidad,
      categoria,
      tipo,
      ubicacion,
      imagen_url,
      justificacion,
      comprobante_url
    } = req.body;

    await client.query("BEGIN");

    const actual = await client.query(
      `SELECT id, cantidad_total, cantidad_disponible
       FROM herramientas
       WHERE id=$1
       FOR UPDATE`,
      [id]
    );

    if (actual.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        error: "Herramienta no encontrada"
      });
    }

    const herramientaActual = actual.rows[0];
    const cantidadTotalActual = Number(herramientaActual.cantidad_total);
    const cantidadDisponibleActual = Number(herramientaActual.cantidad_disponible);
    const cantidadTotalNueva =
      cantidad_total == null || cantidad_total === ""
        ? cantidadTotalActual
        : Number(cantidad_total);

    if (!Number.isInteger(cantidadTotalNueva) || cantidadTotalNueva < 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        error: "La cantidad total debe ser un numero entero valido"
      });
    }

    const cantidadPrestada = cantidadTotalActual - cantidadDisponibleActual;
    const cambiaInventario = cantidadTotalNueva !== cantidadTotalActual;
    const esReduccion = cantidadTotalNueva < cantidadTotalActual;
    const esIncremento = cantidadTotalNueva > cantidadTotalActual;

    if (cambiaInventario && !String(justificacion || "").trim()) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        error: "Debes documentar una justificacion para modificar el inventario"
      });
    }

    if (esReduccion && !String(comprobante_url || "").trim()) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        error: "Toda disminucion de inventario requiere factura o comprobante"
      });
    }

    if (cantidadTotalNueva < cantidadPrestada) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        error: `No puedes dejar el total por debajo de ${cantidadPrestada} herramientas prestadas`
      });
    }

    const cantidadDisponibleNueva = cambiaInventario
      ? cantidadTotalNueva - cantidadPrestada
      : cantidadDisponibleActual;

    const result = await client.query(
      `UPDATE herramientas
       SET nombre=$1,
           cantidad_total=$2,
           cantidad_disponible=$3,
           descripcion=$4,
           marca=$5,
           unidad=$6,
           categoria=$7,
           tipo=$8,
           ubicacion=$9,
           imagen_url=$10
       WHERE id=$11
       RETURNING *`,
      [
        nombre,
        cantidadTotalNueva,
        cantidadDisponibleNueva,
        descripcion || "",
        marca || "",
        unidad || "pieza",
        String(categoria || "").trim(),
        String(tipo || "").trim(),
        String(ubicacion || "").trim(),
        imagen_url || null,
        id
      ]
    );

    if (cambiaInventario) {
      await client.query(
        `INSERT INTO inventario_ajustes
         (herramienta_id, cantidad_total_anterior, cantidad_total_nueva,
          cantidad_disponible_anterior, cantidad_disponible_nueva,
          tipo, comprobante_url, justificacion)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [
          id,
          cantidadTotalActual,
          cantidadTotalNueva,
          cantidadDisponibleActual,
          cantidadDisponibleNueva,
          esReduccion
            ? "reduccion_manual"
            : esIncremento
              ? "incremento_manual"
              : "ajuste_manual",
          String(comprobante_url || "").trim() || null,
          justificacion.trim()
        ]
      );
    }

    await client.query("COMMIT");
    res.json(result.rows[0]);

  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Error updateHerramienta:", error);
    res.status(500).json({ error: "Error al actualizar herramienta" });
  } finally {
    client.release();
  }
};

export const deleteHerramienta = async (req, res) => {
  try {

    const { id } = req.params;

    const herramienta = await pool.query(
      "SELECT cantidad_total FROM herramientas WHERE id=$1",
      [id]
    );

    if (herramienta.rowCount === 0) {
      return res.status(404).json({
        error: "Herramienta no encontrada"
      });
    }

    if (Number(herramienta.rows[0].cantidad_total) > 0) {
      return res.status(400).json({
        error: "No puedes eliminar una herramienta con inventario registrado. Ajusta el total con comprobante antes de eliminarla."
      });
    }

    const result = await pool.query(
      "DELETE FROM herramientas WHERE id=$1 RETURNING *",
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        error: "Herramienta no encontrada"
      });
    }

    res.json({
      message: "Herramienta eliminada"
    });

  } catch (error) {
    console.error("Error deleteHerramienta:", error);
    res.status(500).json({ error: "Error al eliminar herramienta" });
  }
};
