import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { pool } from "../src/config/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const run = async () => {
  const dir = path.join(__dirname, "../migrations");
  const files = fs.readdirSync(dir).sort();

  for (const file of files) {
    const sql = fs.readFileSync(path.join(dir, file), "utf8");
    console.log("Ejecutando:", file);
    await pool.query(sql);
  }

  console.log("Migraciones ejecutadas correctamente");
  process.exit();
};

run();
