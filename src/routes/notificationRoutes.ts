import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware";
import {
  getUnreadCount,
  listNotifications
} from "../controllers/notificationController";

const router = Router();

// Consulta a quantidade de notificações não lidas.
router.get("/unread-count", authMiddleware, getUnreadCount);

// Lista as notificações e marca todas como lidas.
router.get("/", authMiddleware, listNotifications);

export default router;