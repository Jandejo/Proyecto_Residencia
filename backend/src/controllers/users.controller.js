import { pool } from "../config/db.js";

export const getUsuarios = async (req, res) => {
  try {
    const { rol } = req.query;
    const { id, rol: userRol, zona_id } = req.user;

    let query = `
      SELECT 
        u.id,
        u.nombre,
        u.email,
        u.rol,
        u.puesto,
        u.herramientas_orden_alfabetico,
        u.zona_id,
        z.nombre AS zona,
        u.jefe_id,
        j.nombre AS jefe
      FROM usuarios u
      LEFT JOIN usuarios j ON u.jefe_id = j.id
      LEFT JOIN zonas z ON u.zona_id = z.id
    `;

    let conditions = [];
    let params = [];

    if (rol) {
      params.push(rol);
      conditions.push(`u.rol = $${params.length}`);
    }

    if (userRol === "jefe") {
      params.push(id);
      conditions.push(`u.jefe_id = $${params.length}`);

      params.push(zona_id);
      conditions.push(`u.zona_id = $${params.length}`);
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(" AND ")}`;
    }

    query += " ORDER BY u.nombre";

    const { rows } = await pool.query(query, params);

    res.json(rows);

  } catch (error) {
    console.error("Error getUsuarios:", error);
    res.status(500).json({
      error: "Error al obtener usuarios"
    });
  }
};

export const createUsuario = async (req, res) => {
  try {
    const { nombre, email, rol, password, puesto, zona_id, jefe_id } = req.body;

    if (!nombre || !rol) {
      return res.status(400).json({
        error: "Campos incompletos"
      });
    }

    if (rol === "admin") {
      return res.status(403).json({
        error: "No se pueden crear administradores"
      });
    }

    if (rol === "jefe" && (!email || !password || !puesto || !zona_id)) {
      return res.status(400).json({
        error: "El jefe requiere email, contraseña, puesto y zona"
      });
    }

    if (rol === "trabajador" && (!puesto || !zona_id || !jefe_id)) {
      return res.status(400).json({
        error: "El trabajador requiere puesto, zona y jefe"
      });
    }

    if (rol === "trabajador") {
      const jefe = await pool.query(
        `SELECT id, zona_id 
         FROM usuarios 
         WHERE id = $1 AND rol = 'jefe'`,
        [jefe_id]
      );

      if (jefe.rows.length === 0) {
        return res.status(400).json({
          error: "Jefe no válido"
        });
      }

      if (jefe.rows[0].zona_id !== zona_id) {
        return res.status(400).json({
          error: "El trabajador debe pertenecer a la misma zona del jefe"
        });
      }
    }

    const query = `
      INSERT INTO usuarios 
      (nombre, email, rol, password, puesto, zona_id, jefe_id)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      RETURNING id, nombre, rol, puesto, zona_id, jefe_id
    `;

    const { rows } = await pool.query(query, [
      nombre,
      email || null,
      rol,
      password || null,
      puesto || null,
      zona_id || null,
      jefe_id || null
    ]);

    res.status(201).json(rows[0]);

  } catch (error) {
    if (error.code === "23505") {
      return res.status(400).json({
        error: "El correo ya está registrado"
      });
    }

    console.error("Error createUsuario:", error);

    res.status(500).json({
      error: "Error al crear usuario"
    });
  }
};

export const updateUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, email, rol, puesto, zona_id, jefe_id } = req.body;

    if (!nombre || !rol) {
      return res.status(400).json({
        error: "Campos incompletos"
      });
    }

    if (rol === "admin") {
      return res.status(403).json({
        error: "No se puede asignar rol admin"
      });
    }

    if (rol === "trabajador" && (!puesto || !zona_id || !jefe_id)) {
      return res.status(400).json({
        error: "El trabajador requiere puesto, zona y jefe"
      });
    }

    if (rol === "trabajador") {
      const jefe = await pool.query(
        `SELECT id, zona_id 
         FROM usuarios 
         WHERE id = $1 AND rol = 'jefe'`,
        [jefe_id]
      );

      if (jefe.rows.length === 0) {
        return res.status(400).json({
          error: "Jefe no válido"
        });
      }

      if (jefe.rows[0].zona_id !== zona_id) {
        return res.status(400).json({
          error: "La zona del trabajador debe coincidir con la del jefe"
        });
      }
    }

    await pool.query(
      `UPDATE usuarios 
       SET nombre=$1,
           email=$2,
           rol=$3,
           puesto=$4,
           zona_id=$5,
           jefe_id=$6
       WHERE id=$7`,
      [
        nombre,
        email || null,
        rol,
        puesto || null,
        zona_id || null,
        jefe_id || null,
        id
      ]
    );

    res.json({
      message: "Usuario actualizado"
    });

  } catch (error) {
    console.error("Error updateUsuario:", error);

    res.status(500).json({
      error: "Error al actualizar usuario"
    });
  }
};

export const deleteUsuario = async (req, res) => {
  try {
    const { id } = req.params;

    const { rows } = await pool.query(
      "SELECT rol FROM usuarios WHERE id=$1",
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        error: "Usuario no encontrado"
      });
    }

    if (rows[0].rol === "admin") {
      return res.status(403).json({
        error: "No se puede eliminar el administrador"
      });
    }

    await pool.query(
      "DELETE FROM usuarios WHERE id=$1",
      [id]
    );

    res.json({
      message: "Usuario eliminado"
    });

  } catch (error) {
    console.error("Error deleteUsuario:", error);

    res.status(500).json({
      error: "Error al eliminar usuario"
    });
  }
};

export const updatePreferenciasUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    const { herramientas_orden_alfabetico } = req.body;

    if (req.user.rol !== "admin") {
      return res.status(403).json({
        error: "Solo administradores pueden modificar preferencias"
      });
    }

    if (typeof herramientas_orden_alfabetico !== "boolean") {
      return res.status(400).json({
        error: "herramientas_orden_alfabetico debe ser booleano"
      });
    }

    const result = await pool.query(
      `UPDATE usuarios
       SET herramientas_orden_alfabetico=$1
       WHERE id=$2
         AND rol='jefe'
       RETURNING id, nombre, rol, herramientas_orden_alfabetico`,
      [herramientas_orden_alfabetico, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        error: "Jefe no encontrado o usuario sin acceso al sistema"
      });
    }

    res.json(result.rows[0]);

  } catch (error) {
    console.error("Error updatePreferenciasUsuario:", error);

    res.status(500).json({
      error: "Error al actualizar preferencias"
    });
  }
};
