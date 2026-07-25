import { Router } from "express";
import {
  getAdquisiciones,
  createAdquisicion
} from "../controllers/adquisiciones.controller.js";

const router = Router();

router.get("/", getAdquisiciones);
router.post("/", createAdquisicion);

export default router;
