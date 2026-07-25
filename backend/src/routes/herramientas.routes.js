import { Router } from "express";
import {
  getHerramientas,
  createHerramienta,
  updateHerramienta,
  deleteHerramienta
} from "../controllers/herramientas.controller.js";

const router = Router();

router.get("/", getHerramientas);
router.post("/", createHerramienta);
router.put("/:id", updateHerramienta);
router.delete("/:id", deleteHerramienta);

export default router;
