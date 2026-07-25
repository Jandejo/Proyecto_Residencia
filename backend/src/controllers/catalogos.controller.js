import { pool } from "../config/db.js";

const catalogos = {
  categorias: {
    tabla: "catalogo_categorias",
    etiqueta: "Categoria"
  },
  tipos: {
    tabla: "catalogo_tipos",
    etiqueta: "Tipo"
  },
  marcas: {
    tabla: "catalogo_marcas",
    etiqueta: "Marca"
  },
  ubicaciones: {
    tabla: "catalogo_ubicaciones",
    etiqueta: "Ubicacion"
  }
};

export const normalizarCatalogo = (valor = "") =>
  String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

const obtenerDefinicion = (tipo) => catalogos[tipo];

const validarAdmin = (req, res) => {
  if (req.user?.rol !== "admin") {
    res.status(403).json({
      error: "Solo administradores pueden modificar catalogos"
    });
    return false;
  }

  return true;
};

export const getCatalogos = async (req, res) => {
  try {
    const includeInactive = String(req.query.includeInactive || "") === "true";
    const resultado = {};

    for (const [tipo, def] of Object.entries(catalogos)) {
      const where = includeInactive ? "" : "WHERE activo = true";
      const { rows } = await pool.query(
        `SELECT id, nombre, nombre_normalizado, activo
         FROM ${def.tabla}
         ${where}
         ORDER BY LOWER(nombre), id`
      );

      resultado[tipo] = rows;
    }

    res.json(resultado);

  } catch (error) {
    console.error("Error getCatalogos:", error);
    res.status(500).json({ error: "Error al obtener catalogos" });
  }
};

export const createCatalogo = async (req, res) => {
  try {
    if (!validarAdmin(req, res)) return;

    const def = obtenerDefinicion(req.params.tipo);

    if (!def) {
      return res.status(404).json({ error: "Catalogo no encontrado" });
    }

    const nombre = String(req.body.nombre || "").trim().replace(/\s+/g, " ");
    const nombreNormalizado = normalizarCatalogo(nombre);

    if (!nombreNormalizado) {
      return res.status(400).json({ error: "Nombre obligatorio" });
    }

    const result = await pool.query(
      `INSERT INTO ${def.tabla} (nombre, nombre_normalizado, activo)
       VALUES ($1,$2,true)
       ON CONFLICT (nombre_normalizado)
       DO UPDATE SET activo = true
       RETURNING id, nombre, nombre_normalizado, activo`,
      [nombre, nombreNormalizado]
    );

    res.status(201).json(result.rows[0]);

  } catch (error) {
    console.error("Error createCatalogo:", error);
    res.status(500).json({ error: "Error al crear catalogo" });
  }
};

export const updateCatalogo = async (req, res) => {
  try {
    if (!validarAdmin(req, res)) return;

    const def = obtenerDefinicion(req.params.tipo);

    if (!def) {
      return res.status(404).json({ error: "Catalogo no encontrado" });
    }

    const id = Number(req.params.id);
    const nombre = String(req.body.nombre || "").trim().replace(/\s+/g, " ");
    const nombreNormalizado = normalizarCatalogo(nombre);
    const activo =
      typeof req.body.activo === "boolean"
        ? req.body.activo
        : true;

    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: "ID invalido" });
    }

    if (!nombreNormalizado) {
      return res.status(400).json({ error: "Nombre obligatorio" });
    }

    const result = await pool.query(
      `UPDATE ${def.tabla}
       SET nombre=$1,
           nombre_normalizado=$2,
           activo=$3
       WHERE id=$4
       RETURNING id, nombre, nombre_normalizado, activo`,
      [nombre, nombreNormalizado, activo, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: `${def.etiqueta} no encontrada` });
    }

    res.json(result.rows[0]);

  } catch (error) {
    if (error.code === "23505") {
      return res.status(400).json({
        error: "Ya existe un registro equivalente en este catalogo"
      });
    }

    console.error("Error updateCatalogo:", error);
    res.status(500).json({ error: "Error al actualizar catalogo" });
  }
};

export const deleteCatalogo = async (req, res) => {
  try {
    if (!validarAdmin(req, res)) return;

    const def = obtenerDefinicion(req.params.tipo);

    if (!def) {
      return res.status(404).json({ error: "Catalogo no encontrado" });
    }

    const id = Number(req.params.id);

    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: "ID invalido" });
    }

    const result = await pool.query(
      `UPDATE ${def.tabla}
       SET activo=false
       WHERE id=$1
       RETURNING id, nombre, nombre_normalizado, activo`,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: `${def.etiqueta} no encontrada` });
    }

    res.json(result.rows[0]);

  } catch (error) {
    console.error("Error deleteCatalogo:", error);
    res.status(500).json({ error: "Error al desactivar catalogo" });
  }
};
