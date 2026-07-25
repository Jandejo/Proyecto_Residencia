import { Router } from "express";
import {
  getTodasAsignaciones,
  getAsignaciones,
  createAsignacion,
  cerrarAsignacion
} from "../controllers/asignaciones.controller.js";

const router = Router();

router.get("/", getTodasAsignaciones);
router.get("/:jefeId", getAsignaciones);
router.post("/", createAsignacion);
router.put("/:id/cerrar", cerrarAsignacion);

export default router;
