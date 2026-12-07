
import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware";
import { postPhotoUpload } from "../middlewares/uploadMiddleware";
import {
  createPost,
  listPosts,
} from "../controllers/postController";

const router = Router();

// Criar publicação.
router.post("/", authMiddleware, postPhotoUpload, createPost);

// Listar publicações.
router.get("/", authMiddleware, listPosts);

export default router;
