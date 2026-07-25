import express from "express";
import cors from "cors";

import { testConnection } from "./config/db.js";

import usuariosRoutes from "./routes/usuarios.routes.js";
import herramientasRoutes from "./routes/herramientas.routes.js";
import asignacionesRoutes from "./routes/asignaciones.routes.js";
import zonasRoutes from "./routes/zona.routes.js";
import reportesRoutes from "./routes/reportes.routes.js";
import authRoutes from "./routes/auth.routes.js";
import adquisicionesRoutes from "./routes/adquisiciones.routes.js";
import catalogosRoutes from "./routes/catalogos.routes.js";

const app = express();
app.use(cors({
  exposedHeaders: ["Content-Disposition"]
}));
app.use(express.json());

// Rutas
app.use("/usuarios", usuariosRoutes);
app.use("/herramientas", herramientasRoutes);
app.use("/asignaciones", asignacionesRoutes);
app.use("/zonas", zonasRoutes);
app.use("/auth", authRoutes);
app.use("/reportes", reportesRoutes);
app.use("/adquisiciones", adquisicionesRoutes);
app.use("/catalogos", catalogosRoutes);

const PORT = 3000;
app.listen(PORT, async () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
  await testConnection();
});
