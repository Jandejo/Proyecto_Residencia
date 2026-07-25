import { pool } from "../config/db.js";

const limpiarTexto = (valor) => String(valor || "").trim();

const toNumber = (valor) => {
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : 0;
};

export const getAdquisiciones = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        a.id,
        a.numero_factura,
        a.proveedor,
        a.fecha_compra,
        a.total_factura,
        a.imagen_factura,
        a.observaciones,
        a.created_at,
        COALESCE(
          JSON_AGG(
            JSON_BUILD_OBJECT(
              'id', ah.id,
              'herramienta_id', ah.herramienta_id,
              'nombre', ah.nombre,
              'marca', ah.marca,
              'unidad', ah.unidad,
              'cantidad', ah.cantidad,
              'precio_unitario', ah.precio_unitario,
              'imagen_url', ah.imagen_url,
              'descripcion', ah.descripcion
            )
            ORDER BY ah.id
          ) FILTER (WHERE ah.id IS NOT NULL),
          '[]'
        ) AS herramientas
      FROM adquisiciones a
      LEFT JOIN adquisicion_herramientas ah ON ah.adquisicion_id = a.id
      GROUP BY a.id
      ORDER BY a.fecha_compra DESC, a.id DESC
    `);

    res.json(result.rows);

  } catch (error) {
    console.error("Error getAdquisiciones:", error);
    res.status(500).json({ error: "Error al obtener adquisiciones" });
  }
};

export const createAdquisicion = async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      numero_factura,
      proveedor,
      fecha_compra,
      total_factura,
      imagen_factura,
      observaciones,
      herramientas
    } = req.body;

    if (!limpiarTexto(numero_factura) || !limpiarTexto(proveedor) || !fecha_compra) {
      return res.status(400).json({
        error: "Factura, proveedor y fecha de compra son obligatorios"
      });
    }

    if (!Array.isArray(herramientas) || herramientas.length === 0) {
      return res.status(400).json({
        error: "Agrega al menos una herramienta a la adquisicion"
      });
    }

    await client.query("BEGIN");

    const adquisicionRes = await client.query(
      `INSERT INTO adquisiciones
       (numero_factura, proveedor, fecha_compra, total_factura, imagen_factura, observaciones)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING *`,
      [
        limpiarTexto(numero_factura),
        limpiarTexto(proveedor),
        fecha_compra,
        toNumber(total_factura),
        limpiarTexto(imagen_factura) || null,
        limpiarTexto(observaciones) || null
      ]
    );

    const adquisicion = adquisicionRes.rows[0];
    const herramientasRegistradas = [];
    let totalCalculado = 0;

    for (const item of herramientas) {
      const cantidad = Number(item.cantidad);
      const precioUnitario = toNumber(item.precio_unitario);
      const nombre = limpiarTexto(item.nombre);
      const marca = limpiarTexto(item.marca);
      const unidad = limpiarTexto(item.unidad) || "pieza";
      const imagenUrl = limpiarTexto(item.imagen_url);
      const descripcion = limpiarTexto(item.descripcion);
      const herramientaId = item.herramienta_id ? Number(item.herramienta_id) : null;

      if (!Number.isInteger(cantidad) || cantidad <= 0) {
        throw new Error("Cada herramienta debe tener una cantidad entera mayor a cero");
      }

      if (!herramientaId && !nombre) {
        throw new Error("Indica el nombre de cada herramienta nueva");
      }

      let herramientaActual;

      if (herramientaId) {
        const herramientaRes = await client.query(
          `SELECT *
           FROM herramientas
           WHERE id=$1
           FOR UPDATE`,
          [herramientaId]
        );

        if (herramientaRes.rowCount === 0) {
          throw new Error(`Herramienta ID ${herramientaId} no encontrada`);
        }

        herramientaActual = herramientaRes.rows[0];
      } else {
        const herramientaRes = await client.query(
          `SELECT *
           FROM herramientas
           WHERE LOWER(nombre)=LOWER($1)
             AND LOWER(COALESCE(marca, ''))=LOWER($2)
             AND LOWER(COALESCE(unidad, ''))=LOWER($3)
           ORDER BY id ASC
           LIMIT 1
           FOR UPDATE`,
          [nombre, marca, unidad]
        );

        herramientaActual = herramientaRes.rows[0];
      }

      let herramientaFinal;

      if (herramientaActual) {
        const updateRes = await client.query(
          `UPDATE herramientas
           SET cantidad_total = cantidad_total + $1,
               cantidad_disponible = cantidad_disponible + $1,
               marca = COALESCE(NULLIF($2, ''), marca),
               unidad = COALESCE(NULLIF($3, ''), unidad),
               imagen_url = COALESCE(NULLIF($4, ''), imagen_url),
               descripcion = COALESCE(NULLIF($5, ''), descripcion)
           WHERE id=$6
           RETURNING *`,
          [
            cantidad,
            marca,
            unidad,
            imagenUrl,
            descripcion,
            herramientaActual.id
          ]
        );

        herramientaFinal = updateRes.rows[0];
      } else {
        const insertRes = await client.query(
          `INSERT INTO herramientas
           (nombre, cantidad_total, cantidad_disponible, descripcion, marca, unidad, imagen_url)
           VALUES ($1,$2,$2,$3,$4,$5,$6)
           RETURNING *`,
          [
            nombre,
            cantidad,
            descripcion || "",
            marca,
            unidad,
            imagenUrl || null
          ]
        );

        herramientaFinal = insertRes.rows[0];
      }

      const detalleRes = await client.query(
        `INSERT INTO adquisicion_herramientas
         (adquisicion_id, herramienta_id, nombre, marca, unidad, cantidad,
          precio_unitario, imagen_url, descripcion)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         RETURNING *`,
        [
          adquisicion.id,
          herramientaFinal.id,
          herramientaFinal.nombre,
          herramientaFinal.marca || marca,
          herramientaFinal.unidad || unidad,
          cantidad,
          precioUnitario,
          imagenUrl || herramientaFinal.imagen_url || null,
          descripcion || herramientaFinal.descripcion || ""
        ]
      );

      totalCalculado += cantidad * precioUnitario;
      herramientasRegistradas.push(detalleRes.rows[0]);
    }

    const totalFinal = toNumber(total_factura) > 0
      ? toNumber(total_factura)
      : totalCalculado;

    const adquisicionActualizada = await client.query(
      `UPDATE adquisiciones
       SET total_factura=$1
       WHERE id=$2
       RETURNING *`,
      [totalFinal, adquisicion.id]
    );

    await client.query("COMMIT");

    res.status(201).json({
      ...adquisicionActualizada.rows[0],
      herramientas: herramientasRegistradas
    });

  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Error createAdquisicion:", error);
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
};
