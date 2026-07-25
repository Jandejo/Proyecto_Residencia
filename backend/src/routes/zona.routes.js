import express from "express";

import {
  getZonas,
  createZona,
  updateZona,
  deleteZona
} from "../controllers/zona.controller.js";

const router = express.Router();


router.get("/", getZonas);

router.post("/", createZona);

router.put("/:id", updateZona);

router.delete("/:id", deleteZona);


export default router;