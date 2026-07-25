import { pool } from "../config/db.js";


export const getZonas = async (req, res) => {

  try {

    const { rows } = await pool.query(
      "SELECT id, nombre FROM zonas ORDER BY nombre"
    );

    res.json(rows);

  } catch (error) {

    console.error("Error getZonas:", error);

    res.status(500).json({
      error: "Error al obtener zonas"
    });

  }

};


export const createZona = async (req, res) => {

  try {

    const { nombre } = req.body;

    if (!nombre) {
      return res.status(400).json({
        error: "El nombre de la zona es obligatorio"
      });
    }

    const { rows } = await pool.query(
      `INSERT INTO zonas (nombre)
       VALUES ($1)
       RETURNING *`,
      [nombre]
    );

    res.status(201).json(rows[0]);

  } catch (error) {

    if (error.code === "23505") {
      return res.status(400).json({
        error: "La zona ya existe"
      });
    }

    console.error("Error createZona:", error);

    res.status(500).json({
      error: "Error al crear zona"
    });

  }

};


export const updateZona = async (req, res) => {

  try {

    const { id } = req.params;
    const { nombre } = req.body;

    if (!nombre) {
      return res.status(400).json({
        error: "El nombre es obligatorio"
      });
    }

    await pool.query(
      `UPDATE zonas
       SET nombre=$1
       WHERE id=$2`,
      [nombre, id]
    );

    res.json({
      message: "Zona actualizada"
    });

  } catch (error) {

    console.error("Error updateZona:", error);

    res.status(500).json({
      error: "Error al actualizar zona"
    });

  }

};


export const deleteZona = async (req, res) => {

  try {

    const { id } = req.params;

    const { rows } = await pool.query(
      "SELECT id FROM usuarios WHERE zona_id=$1 LIMIT 1",
      [id]
    );

    if (rows.length > 0) {
      return res.status(400).json({
        error: "No se puede eliminar la zona porque está en uso"
      });
    }

    await pool.query(
      "DELETE FROM zonas WHERE id=$1",
      [id]
    );

    res.json({
      message: "Zona eliminada"
    });

  } catch (error) {

    console.error("Error deleteZona:", error);

    res.status(500).json({
      error: "Error al eliminar zona"
    });

  }

};