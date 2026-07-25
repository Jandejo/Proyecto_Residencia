import { Router } from "express";
import {
  getUsuarios,
  createUsuario,
  updateUsuario,
  updatePreferenciasUsuario,
  deleteUsuario
} from "../controllers/users.controller.js";
import { verifyToken } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/", verifyToken, getUsuarios);
router.post("/", verifyToken, createUsuario);
router.put("/:id", verifyToken, updateUsuario);
router.patch("/:id/preferencias", verifyToken, updatePreferenciasUsuario);
router.delete("/:id", verifyToken, deleteUsuario);

export default router;
