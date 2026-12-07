
import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware";

import {
  addFriend,
  removeFriend,
  listMyFriends,
  listUserFriends,
} from "../controllers/friendController";

const router = Router();

// Adiciona alguém à lista de amigos.
router.post("/", authMiddleware, addFriend);

// Remove alguém da própria lista.
router.delete("/:id", authMiddleware, removeFriend);

// Lista os próprios amigos.
router.get("/", authMiddleware, listMyFriends);

// Consulta os amigos de outro usuário.
router.get("/:id", authMiddleware, listUserFriends);

export default router;
