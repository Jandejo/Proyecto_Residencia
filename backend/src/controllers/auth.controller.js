import jwt from "jsonwebtoken";
import { pool } from "../config/db.js";

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const result = await pool.query(
      `SELECT id, nombre, rol, password, zona_id, herramientas_orden_alfabetico
       FROM usuarios 
       WHERE LOWER(email) = LOWER($1)`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        msg: "Usuario no encontrado"
      });
    }

    const user = result.rows[0];

    if (user.password !== password) {
      return res.status(401).json({
        msg: "Contraseña incorrecta"
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        rol: user.rol,
        zona_id: user.zona_id
      },
      process.env.JWT_SECRET || "cfe_secret",
      {
        expiresIn: "8h"
      }
    );

    res.json({
      id: user.id,
      nombre: user.nombre,
      rol: user.rol,
      zona_id: user.zona_id,
      herramientas_orden_alfabetico: user.herramientas_orden_alfabetico,
      token
    });

  } catch (error) {
    console.error("Error login:", error);

    res.status(500).json({
      msg: "Error en login"
    });
  }
};
