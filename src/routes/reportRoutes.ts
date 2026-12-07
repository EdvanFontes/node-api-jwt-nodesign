import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware";
import { adminMiddleware } from "../middlewares/adminMiddleware";
import {
  createReport,
  listReports
} from "../controllers/reportController";

const router = Router();

// Envia uma denúncia.
router.post("/", authMiddleware, createReport);

// Lista denúncias (somente administradores).
router.get("/", authMiddleware, adminMiddleware, listReports);

export default router;