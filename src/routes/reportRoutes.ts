import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware";
import { adminMiddleware } from "../middlewares/adminMiddleware";
import {
  createReport,
  listReports,
  getReportById
} from "../controllers/reportController";

const router = Router();

// Envia uma denúncia.
router.post("/", authMiddleware, createReport);

// Lista denúncias (somente administradores).
router.get("/", authMiddleware, adminMiddleware, listReports);

// Busca uma denúncia específica (somente administradores).
router.get("/:id", authMiddleware, adminMiddleware, getReportById);

export default router;