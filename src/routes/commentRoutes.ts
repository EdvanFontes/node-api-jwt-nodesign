
import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware";
import {
  createComment,
  listPostComments,
} from "../controllers/commentController";

const router = Router();

// Criar comentário.
router.post("/:postId", authMiddleware, createComment);

// Listar comentários.
router.get("/:postId", authMiddleware, listPostComments);

export default router;
