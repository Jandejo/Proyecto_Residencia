import { pool } from "../config/db.js";

export const getTodasAsignaciones = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        a.id,
        u.nombre AS trabajador,
        j.nombre AS jefe,
        z.nombre AS zona,
        a.fecha,
        a.estado,
        a.nota,
        a.reporte_pdf,
        a.folio,
        a.anio,
        ARRAY_AGG(h.nombre || ' x' || ah.cantidad ORDER BY h.nombre) AS herramientas,
        JSON_AGG(
          JSON_BUILD_OBJECT(
            'detalle_id', ah.id,
            'herramienta_id', h.id,
            'nombre', h.nombre,
            'cantidad', ah.cantidad,
            'cantidad_recibida', ah.cantidad_recibida,
            'incidencia', ah.incidencia
          )
          ORDER BY h.nombre
        ) AS herramientas_detalle
      FROM asignaciones a
      JOIN usuarios u ON u.id = a.trabajador_id
      LEFT JOIN usuarios j ON j.id = a.jefe_id
      LEFT JOIN zonas z ON z.id = u.zona_id
      JOIN asignacion_herramientas ah ON ah.asignacion_id = a.id
      JOIN herramientas h ON h.id = ah.herramienta_id
      GROUP BY a.id, u.nombre, j.nombre, z.nombre, a.fecha, a.estado, a.nota, a.reporte_pdf, a.folio, a.anio
      ORDER BY a.id DESC
    `);

    res.json(result.rows);

  } catch (error) {
    console.error("Error getTodasAsignaciones:", error);
    res.status(500).json({ error: "Error al obtener asignaciones" });
  }
};

export const getAsignaciones = async (req, res) => {
  try {
    const { jefeId } = req.params;

    const result = await pool.query(`
      SELECT 
        a.id,
        u.nombre AS trabajador,
        a.fecha,
        a.estado,
        a.nota,
        a.reporte_pdf,
        ARRAY_AGG(h.nombre || ' x' || ah.cantidad ORDER BY h.nombre) AS herramientas,
        JSON_AGG(
          JSON_BUILD_OBJECT(
            'detalle_id', ah.id,
            'herramienta_id', h.id,
            'nombre', h.nombre,
            'cantidad', ah.cantidad,
            'cantidad_recibida', ah.cantidad_recibida,
            'incidencia', ah.incidencia
          )
          ORDER BY h.nombre
        ) AS herramientas_detalle
      FROM asignaciones a
      JOIN usuarios u ON u.id = a.trabajador_id
      JOIN asignacion_herramientas ah ON ah.asignacion_id = a.id
      JOIN herramientas h ON h.id = ah.herramienta_id
      WHERE a.jefe_id = $1
      GROUP BY a.id, u.nombre, a.fecha, a.estado, a.nota, a.reporte_pdf
      ORDER BY a.id DESC
    `, [jefeId]);

    res.json(result.rows);

  } catch (error) {
    console.error("Error getAsignaciones:", error);
    res.status(500).json({ error: "Error al obtener asignaciones" });
  }
};

export const createAsignacion = async (req, res) => {
  const client = await pool.connect();

  try {
    const { trabajador_id, herramientas, jefe_id } = req.body;

    if (!trabajador_id || !herramientas?.length) {
      return res.status(400).json({
        error: "Trabajador y herramientas son obligatorios"
      });
    }

    await client.query("BEGIN ISOLATION LEVEL SERIALIZABLE");

    const year = new Date().getFullYear();

    console.log("SERVER NOW LOCAL:", new Date().toString());
    console.log("SERVER NOW UTC:", new Date().toISOString());
    console.log("TIMESTAMP RAW:", Date.now());

    const folioRes = await client.query(
      `SELECT ultimo_folio 
      FROM folios_reportes 
      WHERE anio = $1 
      FOR UPDATE`,
      [year]
    );

    let folio;

    if (folioRes.rowCount === 0) {
      folio = 1;

      await client.query(
        `INSERT INTO folios_reportes (anio, ultimo_folio)
        VALUES ($1, $2)`,
        [year, folio]
      );
    } else {
      folio = folioRes.rows[0].ultimo_folio + 1;

      await client.query(
        `UPDATE folios_reportes
        SET ultimo_folio = $1
        WHERE anio = $2`,
        [folio, year]
      );
    }

    const asignacionRes = await client.query(
      `INSERT INTO asignaciones (trabajador_id, jefe_id, estado, folio, anio)
      VALUES ($1, $2, 'activo', $3, $4)
      RETURNING id`,
      [trabajador_id, jefe_id || null, folio, year]
    );

    const asignacionId = asignacionRes.rows[0].id;

    for (const h of herramientas) {
      const tool = await client.query(
        `SELECT cantidad_disponible
         FROM herramientas
         WHERE id=$1
         FOR UPDATE`,
        [h.herramienta_id]
      );

      if (tool.rowCount === 0) {
        throw new Error(`Herramienta ${h.herramienta_id} no encontrada`);
      }

      const stock = tool.rows[0].cantidad_disponible;

      if (stock < h.cantidad) {
        throw new Error(`Stock insuficiente para herramienta ID ${h.herramienta_id}`);
      }

      await client.query(
        `INSERT INTO asignacion_herramientas
         (asignacion_id, herramienta_id, cantidad)
         VALUES ($1,$2,$3)`,
        [asignacionId, h.herramienta_id, h.cantidad]
      );

      await client.query(
        `UPDATE herramientas
         SET cantidad_disponible = cantidad_disponible - $1
         WHERE id=$2`,
        [h.cantidad, h.herramienta_id]
      );
    }

    await client.query("COMMIT");

    res.status(201).json({
      message: "Préstamo autorizado correctamente",
      asignacionId
    });

  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Error createAsignacion:", error);
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
};

export const cerrarAsignacion = async (req, res) => {
  const client = await pool.connect();

  try {
    const { id } = req.params;
    const { nota, herramientas_recibidas } = req.body;

    await client.query("BEGIN ISOLATION LEVEL SERIALIZABLE");

    const asignacion = await client.query(
      `SELECT estado
       FROM asignaciones
       WHERE id=$1
       FOR UPDATE`,
      [id]
    );

    if (asignacion.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        error: "Asignación no encontrada"
      });
    }

    if (asignacion.rows[0].estado === "cerrado") {
      throw new Error("Esta asignación ya fue cerrada");
    }

    const herramientas = await client.query(
      `SELECT id, herramienta_id, cantidad
       FROM asignacion_herramientas
       WHERE asignacion_id=$1`,
      [id]
    );

    if (herramientas.rowCount === 0) {
      throw new Error("Asignación sin herramientas");
    }

    const recibidasPorDetalle = new Map();

    if (Array.isArray(herramientas_recibidas)) {
      for (const item of herramientas_recibidas) {
        if (typeof item === "object" && item !== null) {
          recibidasPorDetalle.set(
            Number(item.detalle_id),
            Number(item.cantidad_recibida)
          );
        } else {
          const detalleId = Number(item);
          const detalle = herramientas.rows.find((h) => Number(h.id) === detalleId);

          if (detalle) {
            recibidasPorDetalle.set(detalleId, Number(detalle.cantidad));
          }
        }
      }
    } else {
      herramientas.rows.forEach((h) => {
        recibidasPorDetalle.set(Number(h.id), Number(h.cantidad));
      });
    }

    const hayIncidencia = herramientas.rows.some(
      (h) => {
        const detalleId = Number(h.id);
        const cantidadRecibida = recibidasPorDetalle.has(detalleId)
          ? Number(recibidasPorDetalle.get(detalleId))
          : 0;

        return cantidadRecibida < Number(h.cantidad);
      }
    );

    if (hayIncidencia && !String(nota || "").trim()) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        error: "Describe la incidencia antes de cerrar la recepción"
      });
    }

    for (const h of herramientas.rows) {
      const detalleId = Number(h.id);
      const cantidadPrestada = Number(h.cantidad);
      const cantidadRecibida = recibidasPorDetalle.has(detalleId)
        ? Number(recibidasPorDetalle.get(detalleId))
        : 0;
      const fueRecibidaCompleta = cantidadRecibida === cantidadPrestada;

      if (
        !Number.isInteger(cantidadRecibida) ||
        cantidadRecibida < 0 ||
        cantidadRecibida > cantidadPrestada
      ) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          error: `Cantidad recibida invalida para la herramienta ID ${h.herramienta_id}`
        });
      }

      await client.query(
        `SELECT id FROM herramientas
         WHERE id=$1
         FOR UPDATE`,
        [h.herramienta_id]
      );

      if (cantidadRecibida > 0) {
        await client.query(
          `UPDATE herramientas
           SET cantidad_disponible = cantidad_disponible + $1
           WHERE id=$2`,
          [cantidadRecibida, h.herramienta_id]
        );
      }

      await client.query(
        `UPDATE asignacion_herramientas
         SET cantidad_recibida=$1,
             incidencia=$2
         WHERE id=$3`,
        [
          cantidadRecibida,
          fueRecibidaCompleta ? null : String(nota || "").trim(),
          h.id
        ]
      );
    }

    await client.query(
      `UPDATE asignaciones
       SET estado='cerrado',
           nota=$2
       WHERE id=$1`,
      [id, String(nota || "").trim() || null]
    );

    await client.query("COMMIT");

    res.json({
      message: "Préstamo cerrado correctamente"
    });

  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Error cerrarAsignacion:", error);
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
};
