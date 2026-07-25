import { Router } from "express";
import multer from "multer";

import {
  subirPlantilla,
  generarReporte,
  listarReportes
} from "../controllers/reportes.controller.js";

const router = Router();

const upload = multer({ dest: "uploads/" });

router.post("/plantilla", upload.single("file"), subirPlantilla);
router.post("/generar", generarReporte);
router.get("/", listarReportes);

router.get("/descargar/:nombre", (req, res) => {
  const { nombre } = req.params;
  res.download(`uploads/${nombre}`);
});

export default router;