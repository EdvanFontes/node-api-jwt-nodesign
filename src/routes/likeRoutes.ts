
import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware";
import {
  likePost,
  unlikePost,
  listPostLikes,
  listMyLikedPosts,
} from "../controllers/likeController";

const router = Router();

// Curtir uma publicação.
router.post("/:postId", authMiddleware, likePost);

// Remover a própria curtida.
router.delete("/:postId", authMiddleware, unlikePost);

// Listar publicações curtidas pelo usuário autenticado.
router.get("/me", authMiddleware, listMyLikedPosts);

// Listar curtidas de uma publicação.
router.get("/:postId", authMiddleware, listPostLikes);

export default router;
