
import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware";
import { postPhotoUpload } from "../middlewares/uploadMiddleware";
import {
  createPost,
  listPosts,
  getPostById,
} from "../controllers/postController";

const router = Router();

// Criar publicação.
router.post("/", authMiddleware, postPhotoUpload, createPost);

// Listar publicações.
router.get("/", authMiddleware, listPosts);

// Buscar uma publicação específica.
router.get("/:id", authMiddleware, getPostById);

export default router;
