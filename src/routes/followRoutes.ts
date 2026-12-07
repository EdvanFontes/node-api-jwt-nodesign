
import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware";

import {
  followUser,
  unfollowUser,
  listMyFollowers,
  listMyFollowing,
  listUserFollowers,
  listUserFollowing,
} from "../controllers/followController";

const router = Router();

// Segue outro usuário.
router.post("/:id", authMiddleware, followUser);

// Deixa de seguir outro usuário.
router.delete("/:id", authMiddleware, unfollowUser);

// Lista os próprios seguidores.
router.get("/followers", authMiddleware, listMyFollowers);

// Lista quem o usuário autenticado segue.
router.get("/following", authMiddleware, listMyFollowing);

// Consulta os seguidores de outro usuário.
router.get("/:id/followers", authMiddleware, listUserFollowers);

// Consulta quem outro usuário segue.
router.get("/:id/following", authMiddleware, listUserFollowing);

export default router;
