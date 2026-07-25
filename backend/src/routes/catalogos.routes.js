import { Router } from "express";
import {
  createCatalogo,
  deleteCatalogo,
  getCatalogos,
  updateCatalogo
} from "../controllers/catalogos.controller.js";
import { verifyToken } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/", verifyToken, getCatalogos);
router.post("/:tipo", verifyToken, createCatalogo);
router.put("/:tipo/:id", verifyToken, updateCatalogo);
router.delete("/:tipo/:id", verifyToken, deleteCatalogo);

export default router;
