import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';
dotenv.config();

export const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'CFE_Inventario',
  password: process.env.DB_PASSWORD || '1234', // poner la contraseña del usuario de la base de datos
  port: Number(process.env.DB_PORT) || 5432
});

export const testConnection = async () => {
  try {
    const client = await pool.connect();
    console.log('Conexión a PostgreSQL exitosa');
    client.release();
  } catch (err) {
    console.error('Error de conexión a PostgreSQL:', err.message);
  }
};
